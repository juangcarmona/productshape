import { describe, expect, it } from 'vitest';
import type { CitationRecord, CitationStatus } from './citations.js';
import {
  computeEvidenceCoverage,
  parseCoverageStatuses,
  type CoverageEntry,
  type CoverageInput,
} from './evidence-coverage.js';
import { artifact } from './test-support.js';
import type { EvidenceEvaluation } from './verification-evidence.js';

interface Claim {
  testId: string;
  level?: string;
  outcome?: string;
  /** One citation per element: [target, anchor, status]. */
  cites: [string, string | undefined, CitationStatus][];
}

function evaluation(claims: Claim[], runRevision?: string): EvidenceEvaluation {
  const citations: CitationRecord[] = [];
  const evidenceResults = claims.map((claim) => ({
    testId: claim.testId,
    level: claim.level ?? 'domain',
    outcome: claim.outcome ?? 'passed',
    citationStatuses: claim.cites.map(([id, anchor, status]) => {
      citations.push({
        id,
        digest: 'sha256:'.padEnd(71, '0'),
        ...(anchor !== undefined ? { anchor } : {}),
        source: 'evidence/run.json',
        line: citations.length + 1,
        form: 'verification-evidence',
      });
      return status;
    }),
  }));
  return { runRevision, evidenceResults, citations, diagnostics: [] };
}

const model = () => [
  artifact('FR-A', 'functional-requirement', {
    'derived-from': ['UC-ONE'],
    verification: [
      { id: 'S1', scenario: 'first' },
      { id: 'S2', scenario: 'second' },
      { scenario: 'no id' },
      { 'scenario-ref': 'SB-ONE' },
    ],
  }),
  artifact('QR-ONLY-ANCHORED', 'quality-requirement', {
    verification: [
      { id: 'P1', scenario: 'one' },
      { id: 'P2', scenario: 'two' },
    ],
  }),
  artifact('SB-ONE', 'structured-behaviour'),
  artifact('SB-TWO', 'structured-behaviour'),
  artifact('UC-ONE', 'use-case'),
  artifact('FR-DRAFT', 'functional-requirement', {
    status: 'draft',
    'derived-from': ['UC-ONE'],
    verification: [{ scenario: 'draft scenario' }],
  }),
  artifact('FR-DEPRECATED', 'functional-requirement', {
    status: 'deprecated',
    verification: [{ scenario: 'old scenario' }],
  }),
];

function run(
  claims: Claim[],
  extra: Partial<CoverageInput> = {},
  artifacts = model(),
): ReturnType<typeof computeEvidenceCoverage> {
  return computeEvidenceCoverage({
    artifacts,
    documents: [{ file: 'evidence/run.json', evaluation: evaluation(claims) }],
    ...extra,
  });
}

const entry = (
  report: ReturnType<typeof computeEvidenceCoverage>,
  artifactId: string,
  position: number,
): CoverageEntry =>
  report.entries.find((e) => e.artifact === artifactId && e.position === position)!;

describe('support rules (PDaC 0.5.0 Coverage views)', () => {
  it('supports an anchored inline entry only through a citation with that anchor', () => {
    const report = run([{ testId: 't1', cites: [['FR-A', 'S1', 'current']] }]);
    expect(entry(report, 'FR-A', 1).state).toBe('passing');
    expect(entry(report, 'FR-A', 2).state).toBe('no-evidence');
  });

  it('supports an inline entry without an id only through an unanchored requirement citation', () => {
    const report = run([{ testId: 't1', cites: [['FR-A', undefined, 'current']] }]);
    expect(entry(report, 'FR-A', 3).state).toBe('passing');
    // An unanchored citation never supports anchored entries or the scenario-ref entry.
    expect(entry(report, 'FR-A', 1).state).toBe('no-evidence');
    expect(entry(report, 'FR-A', 2).state).toBe('no-evidence');
    expect(entry(report, 'FR-A', 4).state).toBe('no-evidence');
    expect(report.requirementLevelResults).toEqual([]);
  });

  it('reports an unanchored citation of a requirement with only anchored entries at requirement level', () => {
    const report = run([{ testId: 'broad', cites: [['QR-ONLY-ANCHORED', undefined, 'current']] }]);
    expect(entry(report, 'QR-ONLY-ANCHORED', 1).state).toBe('no-evidence');
    expect(entry(report, 'QR-ONLY-ANCHORED', 2).state).toBe('no-evidence');
    expect(report.requirementLevelResults).toEqual([
      expect.objectContaining({
        artifact: 'QR-ONLY-ANCHORED',
        testId: 'broad',
        outcome: 'passed',
        citation: 'current',
      }),
    ]);
    expect(report.requirements.find((r) => r.artifact === 'QR-ONLY-ANCHORED')).toMatchObject({
      requirementLevelResults: 1,
    });
  });

  it('supports a scenario-ref entry through the Structured Behaviour, not through the requirement', () => {
    const viaBehaviour = run([{ testId: 'sb', cites: [['SB-ONE', undefined, 'current']] }]);
    expect(entry(viaBehaviour, 'FR-A', 4)).toMatchObject({
      state: 'passing',
      form: 'scenario-ref',
      scenarioRef: 'SB-ONE',
    });
    // The same result also supports the Structured Behaviour's own implicit entry.
    expect(entry(viaBehaviour, 'SB-ONE', 1).state).toBe('passing');

    const viaRequirement = run([{ testId: 'fr', cites: [['FR-A', undefined, 'current']] }]);
    expect(entry(viaRequirement, 'FR-A', 4).state).toBe('no-evidence');
  });

  it('gives a Structured Behaviour exactly one implicit entry', () => {
    const report = run([]);
    expect(report.entries.filter((e) => e.artifact === 'SB-TWO')).toEqual([
      expect.objectContaining({ position: 1, form: 'structured-behaviour' }),
    ]);
  });

  it('never infers support through relationships', () => {
    // A result for the requirement does not reach its Use Case's other requirements, and a result
    // for a Structured Behaviour does not reach a requirement that does not reference it.
    const report = run([{ testId: 't', cites: [['SB-TWO', undefined, 'current']] }]);
    expect(entry(report, 'FR-A', 4).state).toBe('no-evidence');
    expect(entry(report, 'SB-TWO', 1).state).toBe('passing');
  });

  it('ignores citations that are neither current nor stale', () => {
    const report = run([
      {
        testId: 't',
        cites: [
          ['FR-A', 'S1', 'tampered'],
          ['FR-A', 'S2', 'unresolved'],
        ],
      },
    ]);
    expect(entry(report, 'FR-A', 1).state).toBe('no-evidence');
    expect(entry(report, 'FR-A', 2).state).toBe('no-evidence');
    expect(report.documents[0]!.citations).toEqual({ current: 0, stale: 0, unusable: 2 });
  });

  it('counts a result once per entry even when it cites the entry twice', () => {
    const report = run([
      {
        testId: 'twice',
        cites: [
          ['SB-ONE', undefined, 'stale'],
          ['SB-ONE', undefined, 'current'],
        ],
      },
    ]);
    expect(entry(report, 'SB-ONE', 1)).toMatchObject({
      state: 'passing',
      current: { passed: 1, failed: 0, inconclusive: 0 },
      stale: 0,
    });
  });
});

describe('entry states', () => {
  it('is Passing with at least one current pass and nothing failed or inconclusive', () => {
    const report = run([
      { testId: 'a', level: 'domain', cites: [['FR-A', 'S1', 'current']] },
      { testId: 'b', level: 'manual', cites: [['FR-A', 'S1', 'current']] },
    ]);
    expect(entry(report, 'FR-A', 1)).toMatchObject({
      state: 'passing',
      current: { passed: 2, failed: 0, inconclusive: 0 },
    });
  });

  it('is Failing, and still reports the pass, when a current pass and a current failure meet', () => {
    const report = run([
      { testId: 'pass', cites: [['FR-A', 'S2', 'current']] },
      { testId: 'fail', outcome: 'failed', cites: [['FR-A', 'S2', 'current']] },
    ]);
    const e = entry(report, 'FR-A', 2);
    expect(e.state).toBe('failing');
    expect(e.current).toEqual({ passed: 1, failed: 1, inconclusive: 0 });
    expect(e.results.map((r) => r.testId)).toEqual(['fail', 'pass']);
    expect(e.reason).toContain('1 current failed result');
    expect(e.reason).toContain('1 current passed result');
  });

  it('treats a current inconclusive result as Failing', () => {
    const report = run([
      { testId: 'x', outcome: 'inconclusive', cites: [['FR-A', 'S1', 'current']] },
    ]);
    expect(entry(report, 'FR-A', 1)).toMatchObject({
      state: 'failing',
      current: { passed: 0, failed: 0, inconclusive: 1 },
    });
  });

  it('is Outdated, never Passing, when the only passed result is stale', () => {
    const report = run([{ testId: 'old', cites: [['FR-A', 'S1', 'stale']] }]);
    const e = entry(report, 'FR-A', 1);
    expect(e).toMatchObject({
      state: 'outdated',
      stale: 1,
      current: { passed: 0, failed: 0, inconclusive: 0 },
    });
    expect(e.results[0]).toMatchObject({ outcome: 'passed', citation: 'stale' });
  });

  it('counts a stale result separately beside a current one', () => {
    const report = run([
      { testId: 'old', cites: [['FR-A', 'S1', 'stale']] },
      { testId: 'new', cites: [['FR-A', 'S1', 'current']] },
    ]);
    expect(entry(report, 'FR-A', 1)).toMatchObject({
      state: 'passing',
      stale: 1,
      current: { passed: 1 },
    });
  });

  it('is No evidence without a supporting result, and says when code cites the artifact', () => {
    const plain = run([]);
    expect(entry(plain, 'FR-A', 1)).toMatchObject({ state: 'no-evidence', citedByCode: false });
    const cited = run([], { codeCitations: [{ id: 'FR-A' }, { id: 'SB-ONE' }] });
    expect(entry(cited, 'FR-A', 1)).toMatchObject({
      state: 'no-evidence',
      citedByCode: true,
      reason: 'Cited in a consumer document, no test evidence',
    });
    expect(entry(cited, 'SB-TWO', 1).citedByCode).toBe(false);
  });

  it('keeps level beside outcome and never merges the two', () => {
    const report = run([
      { testId: 'a', level: 'manual', cites: [['FR-A', 'S1', 'current']] },
      { testId: 'b', level: 'exploratory', outcome: 'failed', cites: [['FR-A', 'S1', 'current']] },
      { testId: 'c', level: 'manual', cites: [['FR-A', 'S1', 'current']] },
    ]);
    expect(entry(report, 'FR-A', 1).byLevel).toEqual({
      exploratory: { passed: 0, failed: 1, inconclusive: 0 },
      manual: { passed: 2, failed: 0, inconclusive: 0 },
    });
  });
});

describe('roll-ups', () => {
  it('carries counts of entries and no state, score, percentage or verdict', () => {
    const report = run([
      { testId: 'a', cites: [['FR-A', 'S1', 'current']] },
      { testId: 'b', outcome: 'failed', cites: [['FR-A', 'S2', 'current']] },
    ]);
    const fr = report.requirements.find((r) => r.artifact === 'FR-A')!;
    expect(fr.rollUp).toEqual({
      entries: 4,
      states: { passing: 1, failing: 1, outdated: 0, 'no-evidence': 2 },
    });
    expect(Object.keys(fr).sort()).toEqual(
      ['artifact', 'artifactStatus', 'kind', 'requirementLevelResults', 'rollUp', 'title'].sort(),
    );
    // Apart from the disclaimer, which negates them, no label of the data says implemented or complete.
    const data = { ...report, statement: undefined };
    const serialized = JSON.stringify(data).toLowerCase();
    expect(serialized).not.toMatch(/implemented|"complete|proof/);
    expect(serialized).not.toMatch(/"(score|verdict|percentage|percent)"/);
  });

  it('rolls a Use Case up from the entries of the requirements derived from it', () => {
    const report = run([{ testId: 'a', cites: [['FR-A', 'S1', 'current']] }]);
    expect(report.useCases).toEqual([
      expect.objectContaining({
        artifact: 'UC-ONE',
        entriesStatus: 'active',
        requirements: ['FR-A'],
        rollUp: {
          entries: 4,
          states: { passing: 1, failing: 0, outdated: 0, 'no-evidence': 3 },
        },
      }),
    ]);
  });

  it('keeps a Use Case roll-up of draft requirements out of the active counts', () => {
    const report = run([], { statuses: ['active', 'draft'] });
    expect(report.useCases.map((u) => [u.artifact, u.entriesStatus, u.rollUp.entries])).toEqual([
      ['UC-ONE', 'active', 4],
      ['UC-ONE', 'draft', 1],
    ]);
  });
});

describe('population, ordering and notices', () => {
  it('shows active artifacts by default and groups draft and deprecated ones on request', () => {
    const activeOnly = run([]);
    expect(activeOnly.statuses).toEqual(['active']);
    expect(new Set(activeOnly.entries.map((e) => e.artifactStatus))).toEqual(new Set(['active']));

    const all = run([], { statuses: ['deprecated', 'draft', 'active'] });
    expect(all.statuses).toEqual(['active', 'draft', 'deprecated']);
    expect(Object.keys(all.summary)).toEqual(['active', 'draft', 'deprecated']);
    expect(all.summary.draft!.entries).toBe(1);
    expect(all.summary.deprecated!.entries).toBe(1);
    expect(all.summary.active!.entries).toBe(4 + 2 + 1 + 1);
  });

  it('orders entries by artifact ID in code-point order, then by position', () => {
    const artifacts = [
      artifact('FR-A2', 'functional-requirement', {
        verification: [{ scenario: 'a' }, { scenario: 'b' }],
      }),
      artifact('FR-A10', 'functional-requirement', { verification: [{ scenario: 'a' }] }),
      artifact('FR-a', 'functional-requirement', { verification: [{ scenario: 'a' }] }),
      artifact('SB-Z', 'structured-behaviour'),
    ];
    const report = run([], {}, artifacts);
    expect(report.entries.map((e) => `${e.artifact}#${e.position}`)).toEqual([
      'FR-A10#1',
      'FR-A2#1',
      'FR-A2#2',
      'FR-a#1',
      'SB-Z#1',
    ]);
  });

  it('produces identical output for identical inputs, whatever the input order', () => {
    const claims: Claim[] = [
      { testId: 'a', cites: [['FR-A', 'S1', 'current']] },
      { testId: 'b', outcome: 'failed', cites: [['FR-A', 'S1', 'current']] },
    ];
    const first = JSON.stringify(run(claims, { statuses: ['active', 'draft'] }));
    const second = JSON.stringify(run(claims, { statuses: ['active', 'draft'] }));
    const shuffled = JSON.stringify(
      run(claims, { statuses: ['draft', 'active'] }, [...model()].reverse()),
    );
    expect(second).toBe(first);
    expect(shuffled).toBe(first);
  });

  it('says plainly that no evidence was selected and still reports every entry', () => {
    const report = computeEvidenceCoverage({ artifacts: model(), documents: [] });
    expect(report.notices.join(' ')).toMatch(/No evidence document was selected/);
    expect(report.entries.every((e) => e.state === 'no-evidence')).toBe(true);
    expect(report.entries.length).toBeGreaterThan(0);
  });

  it('warns when results were recorded at another revision than the model', () => {
    const other = 'b'.repeat(40);
    const mismatch = computeEvidenceCoverage({
      artifacts: model(),
      documents: [{ file: 'e.json', evaluation: evaluation([], 'a'.repeat(40)) }],
      modelRevision: other,
    });
    expect(mismatch.warnings).toEqual([expect.stringContaining('not at this commit')]);
    const same = computeEvidenceCoverage({
      artifacts: model(),
      documents: [{ file: 'e.json', evaluation: evaluation([], other) }],
      modelRevision: other,
    });
    expect(same.warnings).toEqual([]);
  });

  it('carries the evidence error diagnostics of a selected document', () => {
    const bad: EvidenceEvaluation = {
      evidenceResults: [],
      citations: [],
      diagnostics: [
        {
          severity: 'error',
          code: 'PRODUCT080',
          file: 'bad.json',
          message: 'Evidence is not valid JSON',
        },
        { severity: 'warning', code: 'PRODUCT061', file: 'bad.json', message: 'stale' },
      ],
    };
    const report = computeEvidenceCoverage({
      artifacts: model(),
      documents: [{ file: 'bad.json', evaluation: bad }],
    });
    expect(report.diagnostics.map((d) => d.code)).toEqual(['PRODUCT080']);
  });
});

describe('parseCoverageStatuses', () => {
  it('accepts a comma-separated list of artifact statuses', () => {
    expect(parseCoverageStatuses('active, draft')).toEqual({ statuses: ['active', 'draft'] });
  });
  it('rejects an unknown status', () => {
    expect(parseCoverageStatuses('active,done').error).toMatch(/Unknown artifact status 'done'/);
    expect(parseCoverageStatuses('').error).toBeDefined();
  });
});

describe('partial views (--scope)', () => {
  const withContext = () =>
    model()
      .map((a) =>
        a.id === 'UC-ONE' ? artifact('UC-ONE', 'use-case', { 'bounded-context': 'BC-X' }) : a,
      )
      .concat(artifact('BC-X', 'bounded-context'));
  const claims: Claim[] = [
    { testId: 'a', cites: [['FR-A', 'S1', 'current']] },
    { testId: 'b', outcome: 'failed', cites: [['SB-ONE', undefined, 'current']] },
    { testId: 'c', cites: [['QR-ONLY-ANCHORED', 'P1', 'current']] },
  ];
  const ids = (report: ReturnType<typeof computeEvidenceCoverage>) => [
    ...new Set(report.entries.map((e) => e.artifact)),
  ];

  it('does not report a scope for the whole model', () => {
    const report = run(claims);
    expect(report).not.toHaveProperty('scope');
    expect(report.notices.join(' ')).not.toContain('Partial view');
  });

  it('limits a requirement to itself and the scenarios it references', () => {
    const report = run(claims, { scope: ['FR-A'] });
    expect(ids(report)).toEqual(['FR-A', 'SB-ONE']);
    expect(report.scope).toEqual({ requested: ['FR-A'], artifacts: ['FR-A', 'SB-ONE'] });
    expect(report.requirements.map((r) => r.artifact)).toEqual(['FR-A']);
    expect(report.notices.join(' ')).toContain('Partial view: limited to FR-A');
  });

  it('selects the requirements of a Use Case and rolls the Use Case up', () => {
    const report = run(claims, { scope: ['UC-ONE'], statuses: ['active', 'draft'] });
    expect(ids(report)).toEqual(['FR-A', 'FR-DRAFT', 'SB-ONE']);
    expect(report.useCases.map((u) => [u.artifact, u.entriesStatus])).toEqual([
      ['UC-ONE', 'active'],
      ['UC-ONE', 'draft'],
    ]);
  });

  it('selects everything that belongs to a bounded context', () => {
    const report = run(claims, { scope: ['BC-X'] }, withContext());
    expect(ids(report)).toEqual(['FR-A', 'SB-ONE']);
    expect(report.scope?.artifacts).toEqual(['BC-X', 'FR-A', 'FR-DRAFT', 'SB-ONE', 'UC-ONE']);
    expect(report.useCases.map((u) => u.artifact)).toEqual(['UC-ONE']);
  });

  it('never changes the state of an entry, and never counts what is outside the scope', () => {
    const whole = run(claims);
    const partial = run(claims, { scope: ['FR-A'] });
    for (const e of partial.entries)
      expect(e).toEqual(
        whole.entries.find((w) => w.artifact === e.artifact && w.position === e.position),
      );
    // The Use Case is outside the scope, so it must not appear with counts for part of its requirements.
    expect(partial.useCases).toEqual([]);
    expect(partial.summary.active?.entries).toBe(partial.entries.length);
  });

  it('keeps a current failed result of a scoped entry in view', () => {
    const report = run(claims, { scope: ['SB-ONE'] });
    expect(entry(report, 'SB-ONE', 1)).toMatchObject({ state: 'failing' });
  });

  it('is independent of the order and repetition of the requested IDs', () => {
    const a = run(claims, { scope: ['UC-ONE', 'QR-ONLY-ANCHORED', 'UC-ONE'] });
    const b = run(claims, { scope: ['QR-ONLY-ANCHORED', 'UC-ONE'] });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.scope?.requested).toEqual(['QR-ONLY-ANCHORED', 'UC-ONE']);
  });

  it('says when the status filter leaves a requested artifact out', () => {
    const report = run(claims, { scope: ['FR-DRAFT'] });
    expect(report.entries).toEqual([]);
    expect(report.notices.join(' ')).toContain(
      'FR-DRAFT is draft, so --status active leaves it out',
    );
  });

  it('warns about an ID that is not in the model', () => {
    const report = run(claims, { scope: ['FR-NOPE'] });
    expect(report.warnings.join(' ')).toContain("'FR-NOPE'");
    expect(report.entries).toEqual([]);
  });
});
