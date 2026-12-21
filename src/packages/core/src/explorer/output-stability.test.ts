import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { computeEvidenceCoverage } from '../evidence-coverage.js';
import { buildExplorerHtml } from '../explorer.js';
import { compileGraph } from '../graph.js';
import { openRepository, validateBaseline } from '../repository.js';
import { artifact } from '../test-support.js';
import { loadEvidence } from '../verification-evidence.js';

/*
 * Output stability pins (openspec change modularize-explorer-generator).
 *
 * The Product Explorer must be byte-identical for identical inputs (FR-EXPLORER-PAGE,
 * QR-DETERMINISM). These pins record the sha256 of the generated page for fixed inputs, and of the
 * stylesheet and client script on their own, so a refactor that moves code cannot change a byte
 * unnoticed. The inputs are fixtures and examples, not this repository's model, so a product change
 * does not move them. Editing examples/shop or the evidence-coverage fixture does, on purpose.
 *
 * When a change alters the page on purpose, refresh the pins and review the JSON diff:
 *   UPDATE_EXPLORER_PINS=1 pnpm vitest run src/packages/core/src/explorer/output-stability.test.ts
 */

const repoRoot = fileURLToPath(new URL('../../../../../', import.meta.url));
const pinsFile = fileURLToPath(new URL('./output-stability.json', import.meta.url));
const update = process.env['UPDATE_EXPLORER_PINS'] === '1';
// Rewriting the pins always passes, so it is refused where the pins are meant to be checked.
if (update && process.env['CI']) throw new Error('UPDATE_EXPLORER_PINS is refused when CI is set');

const sha = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

function between(html: string, open: string, close: string): string {
  const start = html.indexOf(open);
  if (start < 0) throw new Error(`missing ${open}`);
  const end = html.indexOf(close, start + open.length);
  if (end < 0) throw new Error(`missing ${close}`);
  return html.slice(start + open.length, end);
}

const minimal = [
  artifact('ACT-A', 'actor', { 'actor-kind': 'human' }, { body: '## Purpose\n\nA person.' }),
  artifact(
    'UC-A',
    'use-case',
    { 'primary-actor': 'ACT-A', status: 'draft' },
    { body: '## Goal\n\nDo the thing with **emphasis**.', status: 'draft' },
  ),
  artifact('FR-A', 'functional-requirement', { 'derived-from': ['UC-A'] }),
  artifact('CON-A', 'constraint', {}, { body: '## Constraint\n\nA boundary.' }),
];

async function repositoryArtifacts(dir: string, spec?: '0.5.0') {
  const repo = await openRepository(join(repoRoot, dir), undefined, spec);
  const baseline = await validateBaseline(repo);
  return { repo, artifacts: baseline.artifacts };
}

async function pages(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const options = {
    productName: 'Pinned',
    productUrl: 'https://example.invalid/',
    productVersion: '0.0.0-pin',
  };

  out['minimal'] = buildExplorerHtml(compileGraph(minimal), minimal, 'abc123', options);
  out['minimal-no-revision'] = buildExplorerHtml(compileGraph(minimal), minimal, undefined);

  const shop = await repositoryArtifacts('examples/shop');
  out['example-shop'] = buildExplorerHtml(
    compileGraph(shop.artifacts),
    shop.artifacts,
    'pinned-revision',
    options,
  );

  const fixture = await repositoryArtifacts('tests/fixtures/evidence-coverage/repo', '0.5.0');
  const graph = compileGraph(fixture.artifacts);
  out['coverage-fixture'] = buildExplorerHtml(graph, fixture.artifacts, 'pinned-revision', options);
  const evaluation = await loadEvidence(
    join(fixture.repo.root, 'evidence/run-a.json'),
    'evidence/run-a.json',
    fixture.artifacts,
    'pinned-revision',
  );
  const evidence = computeEvidenceCoverage({
    artifacts: fixture.artifacts,
    documents: [{ file: 'evidence/run-a.json', evaluation }],
    statuses: ['active'],
    modelRevision: 'pinned-revision',
  });
  out['coverage-fixture-with-evidence'] = buildExplorerHtml(
    graph,
    fixture.artifacts,
    'pinned-revision',
    {
      ...options,
      evidence,
    },
  );
  return out;
}

describe('Product Explorer output stability (pins)', () => {
  it('generates the pinned bytes for every fixed input, and the pinned stylesheet and client script', async () => {
    const built = await pages();
    const actual: Record<string, string> = {};
    for (const [name, html] of Object.entries(built)) actual[`page:${name}`] = sha(html);
    const reference = built['minimal']!;
    actual['part:stylesheet'] = sha(between(reference, '<style>\n', '\n</style>'));
    actual['part:client-script'] = sha(between(reference, '</script>\n<script>\n', '\n</script>'));

    if (update) {
      await writeFile(pinsFile, `${JSON.stringify(actual, null, 2)}\n`, 'utf8');
      return;
    }
    const pinned = JSON.parse(await readFile(pinsFile, 'utf8')) as Record<string, string>;
    // Parts first: when a page moves, they say which part moved.
    expect({ stylesheet: actual['part:stylesheet'], script: actual['part:client-script'] }).toEqual(
      {
        stylesheet: pinned['part:stylesheet'],
        script: pinned['part:client-script'],
      },
    );
    expect(actual).toEqual(pinned);
  });
});
