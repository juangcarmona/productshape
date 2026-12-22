// Runs the tests and writes their results as a PDaC verification evidence document.
//
//   node tests/record-evidence.mjs [--allow-dirty]
//
// A result cites the artifact named at the start of the test title, at the digest pinned in the
// sidecar next to the test file. When the artifact changes, the result shows as outdated until
// someone reviews the test and updates the pin.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { run } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'evidence', 'verification-evidence.json');
const files = ['orders', 'refunds'].map((name) => join(root, 'tests', `${name}.test.mjs`));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

if (git('status', '--porcelain', '--', '.') && !process.argv.includes('--allow-dirty')) {
  console.error('Uncommitted changes: the results would name a revision they were not run on.');
  console.error('Commit them, or pass --allow-dirty for a local look.');
  process.exit(2);
}

const pins = new Map(
  files.map((file) => {
    const { citations } = parse(readFileSync(file.replace(/\.mjs$/, '.citations.yml'), 'utf8'));
    return [file, new Map(citations.map((citation) => [citation.id, citation]))];
  }),
);

const results = [];
const problems = [];
function record(outcome, { name, file, skip, todo }) {
  if (skip !== undefined || todo !== undefined) return;
  const citation = pins.get(file)?.get(name.split(':')[0]);
  if (!citation?.digest) problems.push(`No pinned citation for the test "${name}"`);
  else {
    const testId = `${relative(root, file).replaceAll('\\', '/')} > ${name}`;
    results.push({ 'test-id': testId, level: 'domain', outcome, citations: [citation] });
  }
}

for await (const { type, data } of run({ files, concurrency: false })) {
  if (type === 'test:pass') record('passed', data);
  if (type === 'test:fail') {
    record('failed', data);
    console.error(`Failed: ${data.name}\n${data.details.error}`);
  }
}
if (results.length === 0) problems.push('No test results were recorded');
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(2);
}

const revision = git('rev-parse', 'HEAD');
results.sort((a, b) => (a['test-id'] < b['test-id'] ? -1 : 1));
const evidence = {
  format: 'pdac-verification-evidence/v1alpha1',
  provider: 'node:test',
  'run-id': `shop-${revision.slice(0, 7)}`,
  revision,
  results,
};
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, `${JSON.stringify(evidence, null, 2)}\n`);
const failed = results.filter((result) => result.outcome === 'failed').length;
console.log(`Recorded ${results.length} results, ${failed} failed, at ${revision.slice(0, 7)}.`);
process.exitCode = failed > 0 ? 1 : 0;
