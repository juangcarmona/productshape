import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCli } from '../program.js';

const fixture = fileURLToPath(
  new URL('../../../../../tests/fixtures/evidence-coverage/repo', import.meta.url),
);

interface Run {
  code: number;
  out: string[];
  err: string[];
}

let work: string;

async function run(argv: string[], cwd = work): Promise<Run> {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runCli(argv, { cwd, out: (l) => out.push(l), err: (l) => err.push(l) });
  return { code, out, err };
}

const coverage = (...extra: string[]) =>
  run(['--spec-version', '0.5.0', 'evidence', 'coverage', ...extra]);

async function json(...extra: string[]) {
  const result = await coverage('--format', 'json', ...extra);
  return { ...result, doc: JSON.parse(result.out.join('\n')) };
}

interface Entry {
  artifact: string;
  position: number;
  state: string;
  current: { passed: number; failed: number; inconclusive: number };
  stale: number;
}

const entry = (doc: { entries: Entry[] }, id: string, position: number) =>
  doc.entries.find((e) => e.artifact === id && e.position === position)!;

async function snapshotTree(dir: string): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  const walk = async (path: string) => {
    for (const name of await readdir(path)) {
      const full = join(path, name);
      if ((await stat(full)).isDirectory()) await walk(full);
      else files[full.slice(dir.length)] = (await readFile(full)).toString('base64');
    }
  };
  await walk(dir);
  return files;
}

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'prodshape-coverage-'));
  await cp(fixture, work, { recursive: true });
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

describe('evidence coverage: the six RFC 0183 cases, over the fixture', () => {
  it('1. an anchored entry is supported by an anchored result, and its unsupported sibling is not', async () => {
    const { doc } = await json();
    expect(entry(doc, 'QR-RESOLVE', 1).state).toBe('no-evidence');
    expect(entry(doc, 'FR-SHORTEN', 1)).toMatchObject({ state: 'passing', current: { passed: 1 } });
  });

  it('2. an inline entry without an id is supported by an unanchored result', async () => {
    const { doc } = await json();
    expect(entry(doc, 'FR-SHORTEN', 3)).toMatchObject({ state: 'passing', current: { passed: 1 } });
    expect(entry(doc, 'FR-SHORTEN', 3).state).not.toBe(entry(doc, 'FR-SHORTEN', 2).state);
  });

  it('3. an unanchored result on a requirement with only anchored entries is reported at requirement level', async () => {
    const { doc } = await json();
    expect(entry(doc, 'QR-RESOLVE', 1).state).toBe('no-evidence');
    expect(entry(doc, 'QR-RESOLVE', 2).state).toBe('no-evidence');
    expect(doc.requirementLevelResults).toEqual([
      expect.objectContaining({
        artifact: 'QR-RESOLVE',
        testId: 'resolve.restart',
        outcome: 'passed',
      }),
    ]);
  });

  it('4. a scenario-ref entry is supported by a Structured Behaviour result, not by a requirement result', async () => {
    const { doc } = await json();
    expect(entry(doc, 'FR-SHORTEN', 4)).toMatchObject({ form: 'scenario-ref', state: 'passing' });
    // The requirement-level citation in the same document did not reach it.
    const crossed = doc.entries.filter(
      (e: Entry & { results: { testId: string }[] }) =>
        e.artifact === 'FR-SHORTEN' && e.results.some((r) => r.testId === 'resolve.restart'),
    );
    expect(crossed).toEqual([]);
  });

  it('5. a current passed and a current failed result on one entry are both reported', async () => {
    const { doc } = await json();
    expect(entry(doc, 'FR-SHORTEN', 2)).toMatchObject({
      state: 'failing',
      current: { passed: 1, failed: 1, inconclusive: 0 },
    });
  });

  it('6. a stale passed result is counted as stale, not as current', async () => {
    const { doc } = await json();
    expect(entry(doc, 'SB-REDIRECT-CHAIN', 1)).toMatchObject({
      state: 'outdated',
      stale: 1,
      current: { passed: 0, failed: 0, inconclusive: 0 },
    });
  });

  it('reports all four states in one run', async () => {
    const { doc } = await json();
    expect(new Set(doc.entries.map((e: Entry) => e.state))).toEqual(
      new Set(['passing', 'failing', 'outdated', 'no-evidence']),
    );
    expect(doc.summary.active.states).toEqual({
      passing: 4,
      failing: 1,
      outdated: 1,
      'no-evidence': 2,
    });
  });
});

describe('evidence coverage: output', () => {
  it('reports the applied specification/serialization pair in the JSON', async () => {
    const { doc, code } = await json();
    expect(code).toBe(0);
    expect(doc.contract).toEqual({ specification: '0.5.0', serialization: 'v1alpha2' });
    expect(doc.schema).toBe('prodshape/evidence-coverage/v1alpha1');
  });

  it('produces byte-identical JSON on repeated runs', async () => {
    const first = (await coverage('--format', 'json', '--status', 'active,draft')).out.join('\n');
    const second = (await coverage('--format', 'json', '--status', 'active,draft')).out.join('\n');
    expect(second).toBe(first);
    // And from a second copy of the same inputs: nothing machine- or path-dependent leaks in.
    const other = await mkdtemp(join(tmpdir(), 'prodshape-coverage-copy-'));
    try {
      await cp(fixture, other, { recursive: true });
      const third = (
        await run(
          [
            '--spec-version',
            '0.5.0',
            'evidence',
            'coverage',
            '--format',
            'json',
            '--status',
            'active,draft',
          ],
          other,
        )
      ).out.join('\n');
      expect(third).toBe(first);
    } finally {
      await rm(other, { recursive: true, force: true });
    }
  });

  it('orders entries by artifact ID, then position', async () => {
    const { doc } = await json('--status', 'active,draft');
    expect(doc.entries.map((e: Entry) => `${e.artifact}#${e.position}`)).toEqual([
      'FR-EXPIRY#1',
      'FR-SHORTEN#1',
      'FR-SHORTEN#2',
      'FR-SHORTEN#3',
      'FR-SHORTEN#4',
      'QR-RESOLVE#1',
      'QR-RESOLVE#2',
      'SB-REDIRECT-CHAIN#1',
      'SB-REJECT-MALFORMED#1',
    ]);
  });

  it('shows active artifacts by default and groups draft ones apart', async () => {
    const active = await json();
    expect(active.doc.statuses).toEqual(['active']);
    expect(active.doc.entries.some((e: { artifact: string }) => e.artifact === 'FR-EXPIRY')).toBe(
      false,
    );
    const text = (await coverage('--status', 'active,draft')).out.join('\n');
    expect(text.indexOf('== Active')).toBeLessThan(text.indexOf('== Draft'));
  });

  it('prints text and Markdown with the recorded-results framing and no verdict', async () => {
    for (const format of ['text', 'markdown']) {
      const out = (await coverage('--format', format)).out.join('\n');
      expect(out).toContain('recorded test results');
      expect(out.replace(/It is not proof[^.]*\./, '')).not.toMatch(
        /\bimplemented\b|\bcomplete\b|\bproof\b/i,
      );
    }
    expect((await coverage('--format', 'markdown')).out.join('\n')).toContain('🟩🟥🟩🟩');
  });

  it('writes the HTML page with --output, and refuses html without it', async () => {
    const refused = await coverage('--format', 'html');
    expect(refused.code).toBe(2);
    expect(refused.err.join('\n')).toMatch(/--format html needs --output/);

    const written = await coverage(
      '--format',
      'html',
      '--output',
      'out/coverage.html',
      '--explorer-url',
      'https://example.test/explore/',
    );
    expect(written.code).toBe(0);
    const doc = new JSDOM(await readFile(join(work, 'out', 'coverage.html'), 'utf8')).window
      .document;
    expect(doc.querySelector('li.entry.failing')).not.toBeNull();
    expect(doc.querySelector<HTMLAnchorElement>('a.id')!.href).toMatch(
      /^https:\/\/example\.test\/explore\/#\/artifacts\//,
    );
  });
});

describe('evidence coverage: --scope', () => {
  it('limits the view to a bounded context and says it is partial', async () => {
    const whole = await json();
    const { code, doc } = await json('--scope', 'BC-SHORTENING');
    expect(code).toBe(0);
    expect(doc.scope.requested).toEqual(['BC-SHORTENING']);
    expect(doc.scope.artifacts).toContain('UC-SHORTEN');
    expect(doc.scope.artifacts).toContain('FR-SHORTEN');
    expect(doc.scope.artifacts).toContain('SB-REJECT-MALFORMED');
    const shown = new Set(doc.entries.map((e: Entry) => e.artifact));
    expect(shown.has('FR-SHORTEN')).toBe(true);
    expect(shown.has('QR-RESOLVE')).toBe(false);
    expect(doc.notices.join(' ')).toContain('Partial view');
    // A partial view never changes what an entry reports.
    for (const e of doc.entries)
      expect(e).toEqual(
        whole.doc.entries.find(
          (w: Entry) => w.artifact === e.artifact && w.position === e.position,
        ),
      );
  });

  it('accepts repeated and comma-separated IDs and is byte-identical in any order', async () => {
    const a = await coverage('--format', 'json', '--scope', 'QR-RESOLVE,FR-SHORTEN');
    const b = await coverage('--format', 'json', '--scope', 'FR-SHORTEN', '--scope', 'QR-RESOLVE');
    expect(a.code).toBe(0);
    expect(a.out.join('\n')).toBe(b.out.join('\n'));
  });

  it('refuses an ID that is not in the model instead of printing an empty view', async () => {
    const result = await coverage('--scope', 'FR-NOPE');
    expect(result.code).toBe(2);
    expect(result.err.join('\n')).toContain("'FR-NOPE'");
    expect(result.out).toEqual([]);
  });

  it('shows the partial-view notice in text, Markdown and HTML', async () => {
    for (const format of ['text', 'markdown']) {
      const out = (await coverage('--format', format, '--scope', 'UC-SHORTEN')).out.join('\n');
      expect(out).toContain('Partial view: limited to UC-SHORTEN');
    }
    const file = join(work, 'scoped.html');
    await coverage('--format', 'html', '--output', file, '--scope', 'UC-SHORTEN');
    expect(await readFile(file, 'utf8')).toContain('Partial view: limited to UC-SHORTEN');
  });
});

describe('evidence coverage: inputs', () => {
  it('reads the configured evidence paths, and explicit --evidence replaces them', async () => {
    expect((await json()).doc.documents.map((d: { file: string }) => d.file)).toEqual([
      'evidence/run-a.json',
    ]);
    const explicit = await json(
      '--evidence',
      'evidence/run-a.json',
      '--evidence',
      'evidence/run-a.json',
    );
    expect(explicit.doc.documents).toHaveLength(1);
    await writeFile(
      join(work, 'evidence', 'run-b.json'),
      JSON.stringify({
        format: 'pdac-verification-evidence/v1alpha1',
        provider: 'p',
        'run-id': 'b',
        revision: 'c'.repeat(40),
        results: [
          {
            'test-id': 'b1',
            level: 'domain',
            outcome: 'failed',
            citations: [{ id: 'SB-REJECT-MALFORMED', digest: `sha256:${'1'.repeat(64)}` }],
          },
        ],
      }),
    );
    const both = await json(
      '--evidence',
      'evidence/run-a.json',
      '--evidence',
      'evidence/run-b.json',
    );
    expect(both.doc.documents).toHaveLength(2);
    // A stale failed result is counted as stale, never as a current failure.
    expect(entry(both.doc, 'SB-REJECT-MALFORMED', 1)).toMatchObject({ state: 'passing', stale: 1 });
  });

  it('reports every entry as No evidence, with a notice, and exits 0 when no evidence is selected', async () => {
    await writeFile(
      join(work, '.product', 'config.yaml'),
      'version: v1alpha2\nproduct-root: product\n',
    );
    const none = await json();
    expect(none.code).toBe(0);
    expect(none.doc.notices.join(' ')).toMatch(/No evidence document was selected/);
    expect(none.doc.entries.every((e: Entry) => e.state === 'no-evidence')).toBe(true);
    const text = await coverage();
    expect(text.code).toBe(0);
    expect(text.out.join('\n')).toContain('Notice: No evidence document was selected');
  });

  it('refuses specification versions below 0.5.0, before reading evidence', async () => {
    for (const argv of [
      ['evidence', 'coverage'],
      ['--spec-version', '0.3.0', 'evidence', 'coverage'],
    ]) {
      const result = await run(argv);
      expect(result.code).toBe(2);
      expect(result.err.join('\n')).toMatch(/Coverage views are defined by PDaC 0\.5\.0/);
      expect(result.out).toEqual([]);
    }
    // A v1alpha1 repository is under 0.2.0, which predates coverage views.
    await writeFile(
      join(work, '.product', 'config.yaml'),
      'version: v1alpha1\nproduct-root: product\n',
    );
    const old = await run(['--spec-version', '0.2.0', 'evidence', 'coverage']);
    expect(old.code).toBe(2);
    expect(old.err.join('\n')).toMatch(/specification 0\.2\.0/);
  });

  it('rejects an unknown status and an unknown format', async () => {
    expect((await coverage('--status', 'done')).code).toBe(2);
    expect((await coverage('--format', 'pdf')).code).toBe(2);
    expect((await coverage('--explorer-url', 'ftp://x')).code).toBe(2);
  });

  it('exits 1 and still prints the view when an evidence document is invalid', async () => {
    await writeFile(join(work, 'evidence', 'bad.json'), '{ not json');
    const result = await coverage('--evidence', 'evidence/bad.json');
    expect(result.code).toBe(1);
    expect(result.err.join('\n')).toContain('PRODUCT080');
    expect(result.out.join('\n')).toContain('No evidence');
  });

  it('refuses evidence that cites an artifact that is not a behaviour or a requirement', async () => {
    await writeFile(
      join(work, 'evidence', 'wrong-kind.json'),
      JSON.stringify({
        format: 'pdac-verification-evidence/v1alpha1',
        provider: 'p',
        'run-id': 'w',
        revision: 'd'.repeat(40),
        results: [
          {
            'test-id': 'w1',
            level: 'domain',
            outcome: 'passed',
            citations: [{ id: 'UC-SHORTEN', digest: `sha256:${'0'.repeat(64)}` }],
          },
        ],
      }),
    );
    const result = await coverage('--evidence', 'evidence/wrong-kind.json');
    expect(result.code).toBe(1);
    expect(result.err.join('\n')).toContain('PRODUCT081');
  });

  it('rejects invalid evidence configuration as PRODUCT050', async () => {
    await writeFile(
      join(work, '.product', 'config.yaml'),
      'version: v1alpha2\nproduct-root: product\nextensions:\n  prodshape:\n    evidence:\n      paths: run.json\n',
    );
    const result = await coverage();
    expect(result.code).toBe(2);
    expect(result.err.join('\n')).toContain('PRODUCT050');
  });

  it('warns when the evidence was recorded at another revision than the model', async () => {
    const git = (...args: string[]) =>
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args], {
        cwd: work,
        stdio: 'ignore',
      });
    git('init', '-q');
    git('add', '.');
    git('commit', '-q', '-m', 'fixture');
    const { doc } = await json();
    expect(doc.warnings).toEqual([expect.stringContaining('not at this commit')]);
    expect(doc.modelRevision).toMatch(/^[0-9a-f]{40}$/);
  });

  it('writes nothing to the repository', async () => {
    const before = await snapshotTree(work);
    await coverage('--format', 'json');
    await coverage();
    await coverage('--format', 'markdown', '--status', 'active,draft,deprecated,retired');
    expect(await snapshotTree(work)).toEqual(before);
  });
});
