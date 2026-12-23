import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  citationGroup,
  computeCitationCoverage,
  parseCitationKinds,
  renderCitationCoverageMarkdown,
  renderCitationCoverageText,
  scanMentions,
} from './citation-coverage.js';
import type { CitationRecord } from './citations.js';
import type { LoadedArtifact } from './model.js';

const digest = (c: string) => `sha256:${c.repeat(64)}`;

function art(id: string, type: string, status = 'draft', extra: Record<string, unknown> = {}) {
  return {
    id,
    type,
    status,
    digest: digest('a'),
    frontmatter: { id, type, status, title: `Title of ${id}`, ...extra },
  } as unknown as LoadedArtifact;
}

const cite = (id: string, source: string, d = digest('a')): CitationRecord => ({
  id,
  digest: d,
  source,
  line: 1,
  form: 'inline',
});

const artifacts = [
  art('FR-CURRENT', 'functional-requirement'),
  art('FR-STALE', 'functional-requirement', 'active'),
  art('FR-NONE', 'functional-requirement', 'draft', {
    provenance: { 'recovered-from': 'interview', source: 'talk with the owner' },
  }),
  art('BR-CODE', 'business-rule'),
  art('BR-SIDECAR', 'business-rule'),
  art('BR-SPEC-AND-TEST', 'business-rule'),
  art('ACT-X', 'actor'),
  art('BR-OLD', 'business-rule', 'retired'),
];

const report = computeCitationCoverage({
  artifacts,
  citations: [
    cite('FR-CURRENT', 'openspec/b.md'),
    cite('FR-CURRENT', 'openspec/a.md', digest('b')),
    cite('FR-CURRENT', 'openspec/b.md'),
    cite('FR-STALE', 'openspec/a.md', digest('b')),
    cite('FR-GONE', 'openspec/a.md'),
    cite('BR-SIDECAR', 'src/x.citations.yml'),
    cite('BR-SIDECAR', 'openspec/a.md'),
    cite('BR-SPEC-AND-TEST', 'openspec/a.md'),
  ],
  mentions: [
    { id: 'BR-CODE', file: 'src/x.ts', group: 'code' },
    { id: 'BR-SPEC-AND-TEST', file: 'tests/a.feature', group: 'tests' },
  ],
  searched: { code: ['src'], tests: [] },
});

describe('computeCitationCoverage', () => {
  const state = (id: string) => report.artifacts.find((a) => a.id === id)?.state;

  it('gives each artifact one state, and a current citation wins over a stale one', () => {
    expect(state('FR-CURRENT')).toBe('documents');
    expect(state('FR-STALE')).toBe('outdated');
    expect(state('FR-NONE')).toBe('uncited');
  });

  it('never counts a mention as a citation', () => {
    expect(state('BR-CODE')).toBe('mentioned');
  });

  it('tells a citation in code from one in a document, and a mention in code from neither', () => {
    expect(state('BR-SIDECAR')).toBe('code');
    expect(state('BR-SPEC-AND-TEST')).toBe('mentioned');
  });

  it('leaves out other kinds and statuses unless they are selected', () => {
    expect(state('ACT-X')).toBeUndefined();
    expect(state('BR-OLD')).toBeUndefined();
    const all = computeCitationCoverage({
      artifacts,
      citations: [],
      statuses: ['retired'],
      kinds: ['business-rule'],
    });
    expect(all.artifacts.map((a) => a.id)).toEqual(['BR-OLD']);
  });

  it('keeps draft and active counts apart', () => {
    expect(report.summary.active!.total).toEqual({
      code: 0,
      mentioned: 0,
      documents: 0,
      outdated: 1,
      uncited: 0,
    });
    expect(report.summary.draft!.total).toEqual({
      code: 1,
      mentioned: 2,
      documents: 1,
      outdated: 0,
      uncited: 1,
    });
  });

  it('reports unusable citations instead of dropping them silently', () => {
    expect(report.notices.join(' ')).toContain('1 citation is tampered or unresolved');
  });

  it('says so when no code or test path was named', () => {
    const { notices } = computeCitationCoverage({ artifacts, citations: [] });
    expect(notices.join(' ')).toContain('No code or test path was named');
  });

  it('lists each citing file once per status and copies the provenance', () => {
    const current = report.artifacts.find((a) => a.id === 'FR-CURRENT')!;
    expect(current.citations).toEqual([
      { file: 'openspec/a.md', status: 'stale', group: 'documents' },
      { file: 'openspec/b.md', status: 'current', group: 'documents' },
    ]);
    expect(report.artifacts.find((a) => a.id === 'FR-NONE')!.provenance).toEqual({
      recoveredFrom: 'interview',
      source: 'talk with the owner',
    });
  });
});

describe('citationGroup', () => {
  it('uses the named paths, prefers tests, and keeps Markdown a document', () => {
    const searched = { code: ['apps'], tests: ['apps/api/tests'] };
    expect(citationGroup('apps/api/a.citations.yml', searched)).toBe('code');
    expect(citationGroup('apps/api/tests/a.citations.yml', searched)).toBe('tests');
    expect(citationGroup('apps/README.md', searched)).toBe('documents');
    expect(citationGroup('apps-old/a.yml', searched)).toBe('documents');
    expect(citationGroup('x/a.yml', { code: ['.'], tests: [] })).toBe('code');
  });

  it('tells a test from code by its name when no path was given', () => {
    const none = { code: [], tests: [] };
    expect(citationGroup('src/refunds.mjs', none)).toBe('code');
    for (const file of [
      'e2e/a.ts',
      'src/a.spec.ts',
      'src/a.test.mjs',
      'x/RefundTests.cs',
      'x/Refund.feature',
    ])
      expect(citationGroup(file, none)).toBe('tests');
    expect(citationGroup('src/latest.ts', none)).toBe('code');
    expect(citationGroup('docs/tests/a.md', none)).toBe('documents');
  });
});

describe('rendering', () => {
  it('names what is not cited and does not label anything implemented', () => {
    for (const text of [
      renderCitationCoverageText(report),
      renderCitationCoverageMarkdown(report),
    ]) {
      expect(text).toContain('FR-NONE');
      expect(text).toContain('recovered from interview');
      expect(text.replace(report.statement, '')).not.toMatch(/implemented|complete|proof/i);
    }
  });

  it('escapes authored titles in Markdown', () => {
    const hostile = computeCitationCoverage({
      artifacts: [
        art('FR-H', 'functional-requirement', 'draft', { title: '</details>|[x](y)\n# z' }),
      ],
      citations: [],
    });
    const md = renderCitationCoverageMarkdown(hostile);
    expect(md).toContain('&lt;/details\\>\\|\\[x\\](y) # z');
  });
});

describe('parseCitationKinds', () => {
  it('refuses an unknown or empty kind', () => {
    expect(parseCitationKinds('use-case, actor').kinds).toEqual(['use-case', 'actor']);
    expect(parseCitationKinds('usecase').error).toContain("Unknown artifact kind 'usecase'");
    expect(parseCitationKinds(',').error).toBeDefined();
  });
});

describe('scanMentions', () => {
  let root: string;
  const put = async (path: string, text: string) => {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text);
  };
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'prodshape-mentions-'));
  });
  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('matches whole identifiers, prefers tests, and skips Markdown and dependencies', async () => {
    await put('app/a.cs', '// FR-A and FR-A-LONGER, xFR-B, FR-B_x');
    await put('app/tests/a.feature', '@behaviour:SB-T');
    await put('app/readme.md', 'FR-B');
    await put('app/node_modules/x.js', 'FR-B');
    const found = await scanMentions(
      root,
      { code: ['app'], tests: ['app/tests'] },
      new Set(['FR-A', 'FR-B', 'SB-T']),
    );
    expect(found).toEqual([
      { id: 'FR-A', file: 'app/a.cs', group: 'code' },
      { id: 'SB-T', file: 'app/tests/a.feature', group: 'tests' },
    ]);
  });
});
