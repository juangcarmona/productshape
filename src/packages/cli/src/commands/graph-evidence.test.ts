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
    expect(html).not.toContain('class="covctl"');
    expect(html).not.toContain('class="mapbar ovsum"');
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
      'Stale1',
      'No evidence2',
    ]);
    // Each total opens the Catalog filter for that state.
    expect(doc.querySelector('.evtotals a[href="#/artifacts?r=failing"]')).not.toBeNull();
  });

  it('leads from the header mark and the summary line to the Overview section, from any view', async () => {
    navigate('#/artifacts/FR-SHORTEN');
    for (const selector of ['.evmark', '.ovsum .sumname']) {
      doc.querySelector<HTMLElement>(selector)!.click();
      // The page follows the address, and jsdom reports its change in a later task.
      await new Promise((done) => setTimeout(done, 20));
      expect(dom.window.location.hash, selector).toBe('#/');
      expect(doc.getElementById('view-overview')!.hidden, selector).toBe(false);
      expect(doc.activeElement!.id, selector).toBe('h-recorded');
    }
  });

  it('shows each verification entry of a requirement with its state, counts and tests', () => {
    navigate('#/artifacts/FR-SHORTEN');
    const sec = section()!;
    expect(sec.querySelector('h4')!.textContent).toBe('Recorded test results');
    const entries = [...sec.querySelectorAll('li.evrow')];
    expect(entries.length).toBeGreaterThan(0);
    for (const li of entries)
      expect(li.querySelector('.estate')!.textContent).toMatch(
        /^(Passing|Failing|Stale|No evidence)$/,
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

// FR-EXPLORER-RECORDED-RESULTS and FR-EXPLORER-PROJECTIONS (CHG-EXPLORER-COVERAGE-MAPS, phase 2 of
// #344): the coverage overlay on the Focus and Columns maps.
describe('graph --format html with evidence: the coverage overlay', () => {
  let dom: JSDOM;
  let doc: Document;
  let data: Embedded & { inContext: Record<string, [string, Record<string, number>][]> };
  const URGENCY = ['failing', 'outdated', 'no-evidence', 'passing'];

  const navigate = (hash: string): void => {
    dom.window.location.hash = hash;
    dom.window.dispatchEvent(new dom.window.HashChangeEvent('hashchange'));
  };
  const toggle = (view: string) =>
    doc.querySelector(`#view-${view} [data-coverage-toggle]`) as HTMLButtonElement;
  /** The counts by state the page holds for an artifact, or null when it has no entries in scope. */
  const countsOf = (id: string): Record<string, number> | null => {
    if (data.entries[id]?.length) {
      const c: Record<string, number> = { passing: 0, failing: 0, outdated: 0, 'no-evidence': 0 };
      for (const e of data.entries[id]) c[e.state]! += 1;
      return c;
    }
    if (data.counts[id]) return data.counts[id].states;
    return null;
  };
  const boxes = (map: string) => [...doc.querySelectorAll(`#map-${map} .fbox[data-id]`)];
  const place = (map: string) =>
    boxes(map).map((b) => [
      b.getAttribute('data-id'),
      (b as HTMLElement).style.cssText,
      b.textContent,
    ]);

  beforeEach(async () => {
    const { html } = await explorer('--evidence', 'evidence/run-a.json');
    data = JSON.parse(
      new JSDOM(html).window.document.getElementById('explorer-evidence')!.textContent!,
    );
    dom = new JSDOM(html, {
      url: 'https://explorer.invalid/explorer.html',
      runScripts: 'dangerously',
    });
    doc = dom.window.document;
  });

  it('offers a Coverage control on every map, off by default, with a legend', () => {
    const controls = [...doc.querySelectorAll('[data-coverage-toggle]')];
    expect(controls.map((c) => c.closest('section')!.id)).toEqual([
      'view-overview',
      'view-focus',
      'view-columns',
    ]);
    for (const c of controls) {
      expect(c.textContent).toBe('Coverage');
      expect(c.getAttribute('aria-pressed')).toBe('false');
      expect(c.getAttribute('title')).toContain('recorded test results');
      const legend = c.closest('.mapbar')!.querySelector('.covlegend')!.textContent;
      expect(legend).toBe('FailingStaleNo evidencePassing');
    }
    expect(doc.documentElement.getAttribute('data-coverage')).not.toBe('on');
  });

  it('marks each artifact with entries in scope with one bar divided between the states of its entries', () => {
    navigate('#/focus/UC-SHORTEN');
    const placed = boxes('focus');
    expect(placed.length).toBeGreaterThan(1);
    let marked = 0;
    for (const box of placed) {
      const id = box.getAttribute('data-id')!;
      const marks = box.querySelectorAll('.cov');
      const counts = countsOf(id);
      if (!counts) {
        expect(marks.length, id).toBe(0);
        continue;
      }
      marked += 1;
      expect(marks.length, id).toBe(1);
      // One part per state present, the most urgent first, each as wide as its number of entries.
      const parts = [...marks[0]!.children] as HTMLElement[];
      expect(
        parts.map((p) => [p.className, p.style.flexGrow]),
        id,
      ).toEqual(URGENCY.filter((s) => counts[s]! > 0).map((s) => [`ev-${s}`, String(counts[s])]));
      expect(marks[0]!.textContent, id).toBe('');
      // Every state's count, as text for pointing and for assistive technology.
      const text = marks[0]!.getAttribute('title')!;
      for (const s of URGENCY) if (counts[s]) expect(text, id).toContain(String(counts[s]));
    }
    expect(marked).toBeGreaterThan(1);
    expect(doc.querySelector('#map-focus .fbox.centre .cov')).not.toBeNull();
  });

  it('keeps the address as the owner of the choice, and moves nothing when it is turned on or off', () => {
    navigate('#/columns');
    const before = place('columns');
    toggle('columns').click();
    expect(dom.window.location.hash).toBe('#/columns?o=c');
    expect(doc.documentElement.getAttribute('data-coverage')).toBe('on');
    expect(toggle('columns').getAttribute('aria-pressed')).toBe('true');
    expect(toggle('focus').getAttribute('aria-pressed')).toBe('true');
    expect(place('columns')).toEqual(before);
    toggle('columns').click();
    expect(dom.window.location.hash).toBe('#/columns');
    expect(doc.documentElement.getAttribute('data-coverage')).toBe('off');
    expect(place('columns')).toEqual(before);
  });

  it('opens an address that carries the overlay with it on, described to assistive technology', () => {
    navigate('#/focus/UC-SHORTEN?o=c');
    expect(doc.documentElement.getAttribute('data-coverage')).toBe('on');
    const box = doc.querySelector('#map-focus .fbox[data-id="FR-SHORTEN"]')!;
    const described = doc.getElementById(box.getAttribute('aria-describedby')!)!;
    expect(described.textContent).toMatch(/^Coverage: /);
    navigate('#/focus/UC-SHORTEN');
    expect(box.hasAttribute('aria-describedby')).toBe(false);
  });

  it('gives the legend a line of its own that holds a hint while the overlay is off', () => {
    for (const view of ['focus', 'columns']) {
      const row = doc.querySelector(`#view-${view} .covrow`)!;
      expect(row.querySelector('.covhint')!.textContent).toBe('Turn on Coverage to mark the map.');
      expect(row.querySelector('.evlegend')).not.toBeNull();
    }
    const css = [...doc.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    expect(css).toMatch(/\.covrow \{[^}]*flex: 1 0 100%/);
    expect(css).toMatch(/\.covlegend > span \{ white-space: nowrap; \}/);
  });

  it('opens the Overview with one line of counts, each a way into its list, and no other', () => {
    const line = doc.querySelector('#view-overview .ovsum')!;
    const map = doc.querySelector('#view-overview .mapbox')!;
    expect(line.nextElementSibling).toBe(map);
    const counts = [...line.querySelectorAll('a.evkey')];
    expect(counts.map((a) => a.textContent)).toEqual([
      '1 failing',
      '1 stale',
      '2 no evidence',
      '4 passing',
    ]);
    expect(counts.map((a) => a.getAttribute('href'))).toEqual(
      URGENCY.map((s) => `#/artifacts?r=${s}`),
    );
    expect(line.querySelector('.sumname')!.getAttribute('title')).toContain('It is not proof');
    expect(line.textContent).not.toMatch(/%/);
  });

  it('marks the Overview chips as the Columns boxes, from a switch on its own line', () => {
    const marks = (map: string) =>
      Object.fromEntries(
        [...doc.querySelectorAll(`#map-${map} [data-id]`)]
          .filter((n) => n.querySelector('.cov'))
          .map((n) => [n.getAttribute('data-id')!, n.querySelector('.cov')!.getAttribute('title')]),
      );
    navigate('#/');
    doc.querySelector<HTMLElement>('#view-overview .ovsum [data-coverage-toggle]')!.click();
    expect(doc.documentElement.getAttribute('data-coverage')).toBe('on');
    const overview = marks('overview');
    expect(Object.keys(overview).length).toBeGreaterThan(0);
    navigate('#/columns?o=c');
    expect(marks('columns')).toEqual(overview);
    // The chip still reads as its identifier alone.
    const chip = doc.querySelector('#map-overview [data-id="UC-SHORTEN"]')!;
    expect(chip.firstChild!.textContent).toBe('SHORTEN');
  });

  it('uses the same solid mark for every state and none of the forbidden labels', () => {
    navigate('#/focus/UC-SHORTEN?o=c');
    const css = [...doc.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    expect(css).not.toMatch(/\.cov[^{]*\{[^}]*(border-radius:\s*50%|inset)/);
    const text = [...doc.querySelectorAll('.cov[title], [data-coverage-toggle], .covlegend')]
      .map((e) => (e.getAttribute('title') ?? '') + e.textContent)
      .join(' ');
    expect(text.replace(/Recorded test results are not proof[^.]*\./g, '')).not.toMatch(
      /\bimplemented\b|\bcomplete\b|\bdone\b|\bproof\b|not started/i,
    );
  });
});

describe('graph --format html without evidence: no coverage overlay', () => {
  it('ignores an address that asks for the overlay', async () => {
    const { html } = await explorer();
    const dom = new JSDOM(html, {
      url: 'https://explorer.invalid/explorer.html#/columns?o=c',
      runScripts: 'dangerously',
    });
    expect(dom.window.document.documentElement.getAttribute('data-coverage')).toBeNull();
    expect(dom.window.document.querySelector('.cov')).toBeNull();
  });
});
