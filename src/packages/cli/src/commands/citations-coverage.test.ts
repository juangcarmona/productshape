import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { contentDigest } from '@prodshape/core';
import { runCli } from '../program.js';

const fixture = fileURLToPath(
  new URL('../../../../../tests/fixtures/evidence-coverage/repo', import.meta.url),
);
let work: string;

async function run(...argv: string[]) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runCli(argv, { cwd: work, out: (l) => out.push(l), err: (l) => err.push(l) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}
const json = async (...extra: string[]) =>
  JSON.parse((await run('citations', 'coverage', '--format', 'json', ...extra)).out);
const page = () => readFile(join(work, '.product/generated/explorer.html'), 'utf8');

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'prodshape-citations-coverage-'));
  await cp(fixture, work, { recursive: true });
  const target = await readFile(
    join(work, 'product/model/requirements/functional/fr-shorten.md'),
    'utf8',
  );
  const line = `<!-- pdac:cite id="FR-SHORTEN" digest="${contentDigest(target)}" -->\n`;
  await mkdir(join(work, 'openspec'), { recursive: true });
  await writeFile(join(work, 'openspec/spec.md'), line);
  // A citation inside the product definition says nothing about delivery.
  await mkdir(join(work, 'product/changes/active/chg-x'), { recursive: true });
  await writeFile(
    join(work, 'product/changes/active/chg-x/notes.md'),
    line.replace('FR-SHORTEN', 'FR-EXPIRY'),
  );
  await mkdir(join(work, 'src'));
  await writeFile(join(work, 'src/a.ts'), '// FR-EXPIRY\n');
});
afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const stateOf = (doc: { artifacts: { id: string; state: string }[] }, id: string) =>
  doc.artifacts.find((a) => a.id === id)?.state;

describe('citations coverage', () => {
  it('separates cited, mentioned and uncited artifacts, deterministically', async () => {
    const before = await json();
    expect(stateOf(before, 'FR-SHORTEN')).toBe('documents');
    expect(stateOf(before, 'FR-EXPIRY')).toBe('uncited');
    const after = await json('--code', 'src');
    expect(stateOf(after, 'FR-EXPIRY')).toBe('mentioned');
    expect(await json('--code', './src/')).toEqual(after);
  });

  it('refuses a path that does not exist, an unknown kind and an unknown format', async () => {
    expect((await run('citations', 'coverage', '--code', 'nope')).code).toBe(2);
    expect((await run('citations', 'coverage', '--kind', 'nope')).code).toBe(2);
    expect((await run('citations', 'coverage', '--format', 'html')).code).toBe(2);
  });
});

describe('graph --format html --citations', () => {
  it('carries no citation data without the option', async () => {
    expect((await run('graph', '--format', 'html')).code).toBe(0);
    const html = await page();
    expect(html).not.toContain('explorer-citations');
    expect(html).not.toContain('id="h-citations"');
  });

  it('needs html, and refuses paths without --citations', async () => {
    expect((await run('graph', '--citations')).code).toBe(2);
    expect((await run('graph', '--format', 'html', '--code', 'src')).code).toBe(2);
  });

  it('embeds the states the command reports, filters the Catalog and explains them in the Reader', async () => {
    const result = await run('graph', '--format', 'html', '--citations', '--code', 'src');
    expect(result.code).toBe(0);
    expect(result.out).toContain('with citation coverage');
    const html = await page();
    const doc = await json('--code', 'src');

    const open = (hash: string) =>
      new JSDOM(html, { runScripts: 'dangerously', url: `https://example.test/${hash}` }).window
        .document;
    const list = open('#/artifacts?u=uncited');
    // The line above the Overview map counts every covered status, and leads to this same list.
    const uncited = doc.artifacts.filter((a: { state: string }) => a.state === 'uncited').length;
    const count = list.querySelector('.ovsum a[href="#/artifacts?u=uncited"]')!;
    expect(count.textContent).toBe(`${uncited} not cited`);
    const embedded = JSON.parse(list.getElementById('explorer-citations')!.textContent!);
    expect(
      Object.entries(embedded.artifacts as Record<string, { state: string }>).map(([id, a]) => ({
        id,
        state: a.state,
      })),
    ).toEqual(doc.artifacts.map(({ id, state }: { id: string; state: string }) => ({ id, state })));
    const listed = [...list.querySelectorAll('#artifact-list .aid')].map((n) => n.textContent);
    expect(listed.sort()).toEqual(
      doc.artifacts
        .filter((a: { state: string }) => a.state === 'uncited')
        .map((a: { id: string }) => a.id)
        .sort(),
    );
    expect(list.getElementById('list-chips')!.textContent).toContain('Citations: Not cited');

    list.querySelector<HTMLElement>('[data-clear="all"]')!.click();
    expect(list.getElementById('list-chips')!.hidden).toBe(true);

    const reader = open('#/artifacts/FR-EXPIRY').querySelector('.citedby')!.textContent;
    expect(reader).toContain('Mentioned in code or tests');
    expect(reader).toContain('src/a.ts');
  });

  it('marks each covered artifact on the Columns map, one overlay at a time', async () => {
    await run(
      ...['--spec-version', '0.5.0', 'graph', '--format', 'html', '--citations', '--code', 'src'],
      ...['--evidence', 'evidence/run-a.json', '--evidence-status', 'active,draft'],
    );
    const { window } = new JSDOM(await page(), {
      runScripts: 'dangerously',
      url: 'https://example.test/#/columns?o=u',
    });
    const doc = window.document;
    const pressed = (name: string) =>
      doc.querySelector(`#view-columns [data-${name}-toggle]`)!.getAttribute('aria-pressed');
    const box = doc.querySelector('#view-columns .fbox[data-id="FR-EXPIRY"]')!;
    const described = () => doc.getElementById(box.getAttribute('aria-describedby') ?? '');

    expect([pressed('citations'), pressed('coverage')]).toEqual(['true', 'false']);
    expect(box.querySelectorAll('.cit.ci-mentioned')).toHaveLength(1);
    expect(described()!.textContent).toBe('Citations: Mentioned in code or tests');
    expect(doc.querySelector('#view-columns .fbox[data-id="ACT-VISITOR"] .cit')).toBeNull();

    doc.querySelector<HTMLElement>('#view-columns [data-coverage-toggle]')!.click();
    expect(window.location.hash).toBe('#/columns?o=c');
    expect([pressed('citations'), pressed('coverage')]).toEqual(['false', 'true']);
    expect(described()!.textContent).toContain('Coverage:');

    doc.querySelector<HTMLElement>('#view-columns [data-coverage-toggle]')!.click();
    expect(window.location.hash).toBe('#/columns');
    expect(described()).toBeNull();
  });

  it('shows recorded results for draft artifacts only when asked', async () => {
    const generate = async (...extra: string[]) => {
      const args = ['--spec-version', '0.5.0', 'graph', '--format', 'html', ...extra];
      return (await run(...args)).code;
    };
    const statuses = async () =>
      /"statuses":(\[[^\]]*\])/.exec((await page()).split('id="explorer-evidence"')[1]!)![1];
    expect(await generate('--evidence-status', 'draft')).toBe(2);
    expect(await generate('--evidence', 'evidence/run-a.json')).toBe(0);
    expect(await statuses()).toBe('["active"]');
    const both = ['--evidence', 'evidence/run-a.json', '--evidence-status'];
    expect(await generate(...both, 'nope')).toBe(2);
    expect(await generate(...both, 'active,draft')).toBe(0);
    expect(await statuses()).toBe('["active","draft"]');
  });
});
