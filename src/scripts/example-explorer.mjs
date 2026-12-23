// Generates the public site's example Product Explorers from the authored model in examples/shop.
//
// Two pages come out of it: the shop as authored, and the same shop after its refund window goes
// from 30 to 14 days while its code and tests stay as they were. Both carry recorded test results
// and citation coverage, because those are what the second page is there to show.
//
// The public build never reads ProductShape's own product model: the only inputs are the example
// directory and a ProductShape CLI. The CLI is the workspace build (src/packages/cli/dist/bin.js)
// unless PRODUCTSHAPE_CLI names another one. Generation runs in a copy of the example inside the
// checkout, so the Explorer's revision stamp is the commit of the checkout that produced it and
// the authored example is never written to.
import { spawnSync } from 'node:child_process';
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

export const exampleExplorerRoute = 'en/explore/';
export const exampleProductName = 'Example shop';
export const changedExampleExplorerRoute = 'en/explore/after-change/';
export const changedExampleProductName = 'Changed example shop';

/** The product decision the second page shows. The code, the tests and the spec are not touched. */
const ruleChange = [
  ['business-rules/br-refund-001.md', 'within 30 days', 'within 14 days'],
  ['business-rules/br-refund-001.md', 'through March 31', 'through March 15'],
  ['behaviours/sb-refund-001.md', 'on March 31', 'on March 15'],
  ['behaviours/sb-refund-002.md', 'on April 1', 'on March 16'],
];

export function exampleCliPath(root) {
  return process.env.PRODUCTSHAPE_CLI
    ? resolve(root, process.env.PRODUCTSHAPE_CLI)
    : join(root, 'src', 'packages', 'cli', 'dist', 'bin.js');
}

/** Builds the workspace CLI when no explicit CLI was named, so a clean checkout can generate. */
export function buildWorkspaceCli(root) {
  if (process.env.PRODUCTSHAPE_CLI) return;
  const execPath = process.env.npm_execpath;
  const viaNode = execPath && /\.c?js$/u.test(execPath);
  const command = viaNode ? process.execPath : execPath || 'pnpm';
  const result = spawnSync(
    command,
    [...(viaNode ? [execPath] : []), '--filter', '@prodshape/cli', 'run', 'build'],
    {
      cwd: root,
      encoding: 'utf8',
      stdio: 'inherit',
      shell: process.platform === 'win32' && !viaNode,
    },
  );
  if (result.status !== 0) {
    throw new Error('Could not build the workspace ProductShape CLI for the example Explorer.');
  }
}

function run(args, cwd) {
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
  return { ...result, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

export async function applyRuleChange(example) {
  for (const [file, before, after] of ruleChange) {
    const path = join(example, 'docs', 'product', 'model', file);
    const text = await readFile(path, 'utf8');
    if (!text.includes(before)) {
      throw new Error(`The example rule change no longer applies: "${before}" is not in ${file}.`);
    }
    await writeFile(path, text.replace(before, after));
  }
}

/** Copies the example to an ignored directory of the checkout, where git and `yaml` resolve. */
export async function copyExample(root) {
  await mkdir(join(root, 'dist'), { recursive: true });
  const copy = await mkdtemp(join(root, 'dist', 'example-shop-'));
  await cp(join(root, 'examples', 'shop'), copy, {
    recursive: true,
    filter: (source) => !/[\\/](?:evidence|generated|cache)$/u.test(source),
  });
  return copy;
}

export async function generateExampleExplorer({
  root,
  destination,
  productUrl,
  productName = exampleProductName,
  changed = false,
}) {
  const cli = exampleCliPath(root);
  try {
    await access(cli);
  } catch {
    throw new Error(
      `The example Explorer needs a built ProductShape CLI at ${cli}. Run \`pnpm --filter @prodshape/cli run build\` or set PRODUCTSHAPE_CLI.`,
    );
  }
  const example = await copyExample(root);
  try {
    if (changed) await applyRuleChange(example);
    const args = [cli, '--spec-version', '0.5.0', 'graph', '--format', 'html'];
    args.push('--product-name', productName);
    if (productUrl) args.push('--product-url', productUrl);
    args.push('--citations', '--code', 'src', '--tests', 'tests');
    // Recorded results name a revision, so there are none to show outside a git checkout. The
    // validator refuses such a page when the publication names its source revision.
    if (spawnSync('git', ['rev-parse', 'HEAD'], { cwd: example }).status === 0) {
      const recorded = run([join('tests', 'record-evidence.mjs')], example);
      if (recorded.status !== 0) {
        throw new Error(`Recording the example test results failed:\n${recorded.output}`);
      }
      args.push('--evidence-from-config');
    } else {
      console.warn('Not a git checkout: the example Explorer has no recorded test results.');
    }
    const result = run(args, example);
    if (result.status !== 0) {
      throw new Error(
        `Generating the example Explorer from examples/shop failed:\n${result.output}`,
      );
    }
    const html = await readFile(join(example, '.product', 'generated', 'explorer.html'));
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, html);
  } finally {
    await rm(example, { recursive: true, force: true });
  }
}
