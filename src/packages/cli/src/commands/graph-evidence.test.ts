import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCli } from '../program.js';

// FR-EXPLORER-RECORDED-RESULTS (CHG-EXPLORER-RECORDED-RESULTS, phase 1 of #344), over the same
// fixture the coverage command is tested on, so both surfaces are checked against one input.
const fixture = fileURLToPath(
  new URL('../../../../../tests/fixtures/evidence-coverage/repo', import.meta.url),
);

interface Run {
  code: number;
  out: string[];
  err: string[];
}

let work: string;

async function run(argv: string[]): Promise<Run> {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runCli(argv, { cwd: work, out: (l) => out.push(l), err: (l) => err.push(l) });
  return { code, out, err };
}

const explorerPath = () => join(work, '.product/generated/explorer.html');

async function explorer(...extra: string[]): Promise<{ result: Run; html: string }> {
  const result = await run(['--spec-version', '0.5.0', 'graph', '--format', 'html', ...extra]);
  return { result, html: await readFile(explorerPath(), 'utf8') };
}

async function coverageJson(...extra: string[]) {
  const result = await run([
    '--spec-version',
    '0.5.0',
    'evidence',
    'coverage',
    '--format',
    'json',
    ...extra,
  ]);
  return JSON.parse(result.out.join('\n'));
}

interface EmbeddedEntry {
  label: string;
  state: string;
  current: { passed: number; failed: number; inconclusive: number };
  stale: number;
  tests: { id: string; outcome: string }[];
}
interface Embedded {
  entries: Record<string, EmbeddedEntry[]>;
  counts: Record<string, { entries: number; states: Record<string, number> }>;
  evidenceRevisions: string[];
}

const embedded = (html: string): Embedded =>
  JSON.parse(new JSDOM(html).window.document.getElementById('explorer-evidence')!.textContent!);

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'prodshape-explorer-evidence-'));
  await cp(fixture, work, { recursive: true });
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

describe('graph --format html with evidence: generation', () => {
  it('without evidence the page carries no evidence data and no recorded-results surface', async () => {
    const { result, html } = await explorer();
    expect(result.code).toBe(0);
    expect(html).not.toContain('explorer-evidence');
    expect(html).not.toContain('class="evmark"');
    expect(html).not.toContain('id="h-recorded"');
    expect(html).not.toContain('ProductExplorerEvidence = {');
  });

  it('embeds the same entry states the evidence coverage command reports', async () => {
    const { result, html } = await explorer('--evidence', 'evidence/run-a.json');
    expect(result.code).toBe(0);
    expect(result.out.join('\n')).toContain('with recorded test results from 1 evidence document');
    const data = embedded(html);
    const doc = await coverageJson('--evidence', 'evidence/run-a.json');
    const fromCommand: Record<string, string[]> = {};
    for (const e of doc.entries as { artifact: string; state: string }[])
      (fromCommand[e.artifact] ??= []).push(e.state);
    const fromPage = Object.fromEntries(
      Object.entries(data.entries).map(([id, list]) => [id, list.map((e) => e.state)]),
    );
    expect(fromPage).toEqual(fromCommand);
  });

  it('counts a bounded context exactly as evidence coverage --scope does, and a Use Case as its roll-up', async () => {
    const { html } = await explorer('--evidence', 'evidence/run-a.json');
    const data = embedded(html);
    const scoped = await coverageJson(
      '--evidence',
      'evidence/run-a.json',
      '--scope',
      'BC-SHORTENING',
    );
    expect(data.counts['BC-SHORTENING']).toEqual(scoped.summary.active);
    const whole = await coverageJson('--evidence', 'evidence/run-a.json');
    const useCase = (whole.useCases as { artifact: string; rollUp: unknown }[]).find(
      (u) => u.artifact === 'UC-SHORTEN',
    )!;
    expect(data.counts['UC-SHORTEN']).toEqual(useCase.rollUp);
  });

  it('reads the configured evidence with --evidence-from-config', async () => {
    const named = (await explorer('--evidence', 'evidence/run-a.json')).html;
    const configured = (await explorer('--evidence-from-config')).html;
    expect(configured).toBe(named);
  });

  it('is byte-identical for identical model and evidence', async () => {
    const first = (await explorer('--evidence', 'evidence/run-a.json')).html;
    const second = (await explorer('--evidence', 'evidence/run-a.json')).html;
    expect(second).toBe(first);
  });

  it('refuses evidence below PDaC 0.5.0 before reading it', async () => {
    const result = await run(['graph', '--format', 'html', '--evidence', 'does-not-exist.json']);
    expect(result.code).toBe(2);
    expect(result.err.join('\n')).toContain('Coverage views are defined by PDaC 0.5.0');
  });

  it('refuses evidence for any format but html, and both evidence options together', async () => {
    const json = await run([
      '--spec-version',
      '0.5.0',
      'graph',
      '--format',
      'json',
      '--evidence',
      'x',
    ]);
    expect(json.code).toBe(2);
    expect(json.err.join('\n')).toContain('apply only to --format html');
    const both = await run([
      '--spec-version',
      '0.5.0',
      'graph',
      '--format',
      'html',
      '--evidence',
      'evidence/run-a.json',
      '--evidence-from-config',
    ]);
    expect(both.code).toBe(2);
  });
});

describe('graph --format html with evidence: the page', () => {
  let dom: JSDOM;
  let doc: Document;

  const navigate = (hash: string): void => {
    dom.window.location.hash = hash;
    dom.window.dispatchEvent(new dom.window.HashChangeEvent('hashchange'));
  };
  const section = () => doc.querySelector('#detail .recorded');

  beforeEach(async () => {
    const { html } = await explorer('--evidence', 'evidence/run-a.json');
    dom = new JSDOM(html, {
      url: 'https://explorer.invalid/explorer.html',
      runScripts: 'dangerously',
    });
    doc = dom.window.document;
  });

  it('names the evidence revision in the header and on the Overview, with totals by state', () => {
    expect(doc.querySelector('.evmark')!.textContent).toBe('evidence aaaaaaa');
    const block = doc.getElementById('h-recorded')!.parentElement!;
    expect(block.textContent).toContain('It is not proof');
    const totals = [...doc.querySelectorAll('.evtotals div')].map((d) => d.textContent);
    expect(totals).toEqual([
      'Verification entries8',
      'Passing4',
      'Failing1',
      'Outdated1',
      'No evidence2',
    ]);
    // Each total opens the Catalog filter for that state.
    expect(doc.querySelector('.evtotals a[href="#/artifacts?r=failing"]')).not.toBeNull();
  });

  it('shows each verification entry of a requirement with its state, counts and tests', () => {
    navigate('#/artifacts/FR-SHORTEN');
    const sec = section()!;
    expect(sec.querySelector('h4')!.textContent).toBe('Recorded test results');
    const entries = [...sec.querySelectorAll('li.evrow')];
    expect(entries.length).toBeGreaterThan(0);
    for (const li of entries)
      expect(li.querySelector('.estate')!.textContent).toMatch(
        /^(Passing|Failing|Outdated|No evidence)$/,
      );
    expect(sec.querySelector('ul.tests li')).not.toBeNull();
    // Kept apart from the relationships, which follow it.
    expect(sec.nextElementSibling!.classList.contains('rels')).toBe(true);
  });

  it('shows a Use Case and a bounded context as counts with no state of their own', () => {
    for (const id of ['UC-SHORTEN', 'BC-SHORTENING']) {
      navigate(`#/artifacts/${id}`);
      const sec = section()!;
      expect(sec.textContent).toContain('Counts only; this artifact has no state of its own.');
      expect(sec.querySelector('li.evrow')).toBeNull();
      expect(sec.querySelector('.evbar')).not.toBeNull();
    }
  });

  it('lists, from a bounded context, the requirements and behaviours it selects with their counts', () => {
    navigate('#/artifacts/BC-SHORTENING');
    const rows = [...section()!.querySelectorAll('ul.inctx li')].map((li) => li.textContent);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some((r) => r!.startsWith('FR-SHORTEN · '))).toBe(true);
    expect(section()!.querySelector('ul.inctx a[href="#/artifacts/FR-SHORTEN"]')).not.toBeNull();
  });

  it('shows no section on an artifact without entries or counts', () => {
    navigate('#/artifacts/ACT-VISITOR');
    expect(doc.querySelector('#detail .rels')).not.toBeNull();
    expect(section()).toBeNull();
  });

  it('narrows the Catalog by entry state, combined with the context filter, from the address', () => {
    navigate('#/artifacts?r=failing');
    expect(doc.getElementById('list-chips')!.textContent).toContain(
      'Recorded results: Failing entries',
    );
    const links = () =>
      [...doc.querySelectorAll('#artifact-list a[href^="#/artifacts/"]')].map((a) =>
        a.getAttribute('href')!.replace(/\?.*$/, ''),
      );
    expect(links()).toEqual(['#/artifacts/FR-SHORTEN']);
    navigate('#/artifacts?c=BC-NONE&r=failing');
    expect(links()).toEqual([]);
  });

  it('ignores an unknown recorded-results state in the address', () => {
    navigate('#/artifacts?r=bogus');
    expect(doc.getElementById('list-chips')!.textContent).toBe('');
  });

  it('uses none of the forbidden labels outside the statement', () => {
    const texts: string[] = [doc.getElementById('h-recorded')!.parentElement!.textContent!];
    for (const id of [
      'FR-SHORTEN',
      'QR-RESOLVE',
      'SB-REDIRECT-CHAIN',
      'UC-SHORTEN',
      'BC-SHORTENING',
    ]) {
      navigate(`#/artifacts/${id}`);
      if (section()) texts.push(section()!.textContent!);
    }
    for (const text of texts)
      expect(text.replace(/It is not proof[^.]*\./g, '')).not.toMatch(
        /\bimplemented\b|\bcomplete\b|\bdone\b|\bproof\b|not started/i,
      );
  });
});
