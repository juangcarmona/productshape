import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import type { CitationRecord, CitationStatus } from './citations.js';
import { computeEvidenceCoverage } from './evidence-coverage.js';
import { renderCoverageHtml } from './evidence-coverage-html.js';
import { renderCoverageMarkdown, renderCoverageText } from './evidence-coverage-render.js';
import { artifact } from './test-support.js';
import type { EvidenceEvaluation } from './verification-evidence.js';

function evaluation(
  claims: {
    testId: string;
    outcome?: string;
    level?: string;
    cites: [string, string | undefined, CitationStatus][];
  }[],
): EvidenceEvaluation {
  const citations: CitationRecord[] = [];
  return {
    runRevision: 'a'.repeat(40),
    citations,
    diagnostics: [],
    evidenceResults: claims.map((claim) => ({
      testId: claim.testId,
      level: claim.level ?? 'domain',
      outcome: claim.outcome ?? 'passed',
      citationStatuses: claim.cites.map(([id, anchor, status]) => {
        citations.push({
          id,
          digest: 'sha256:'.padEnd(71, '0'),
          ...(anchor ? { anchor } : {}),
          source: 'e.json',
          line: citations.length + 1,
          form: 'verification-evidence',
        });
        return status;
      }),
    })),
  };
}

const artifacts = () => [
  artifact(
    'FR-A',
    'functional-requirement',
    {
      title: 'Needs <b>escaping</b> </script>',
      'derived-from': ['UC-ONE'],
      verification: [
        { id: 'S1', scenario: 'first' },
        { id: 'S2', scenario: 'second' },
        { id: 'S3', scenario: 'third' },
      ],
    },
    { title: 'Needs <b>escaping</b> </script>' },
  ),
  artifact('QR-B', 'quality-requirement', { verification: [{ id: 'P1', scenario: 'p' }] }),
  artifact('SB-C', 'structured-behaviour'),
  artifact('UC-ONE', 'use-case'),
  artifact('FR-DRAFT', 'functional-requirement', {
    status: 'draft',
    verification: [{ scenario: 'd' }],
  }),
];

const report = (statuses: string[] = ['active']) =>
  computeEvidenceCoverage({
    artifacts: artifacts(),
    statuses,
    modelRevision: 'b'.repeat(40),
    documents: [
      {
        file: 'evidence/run.json',
        evaluation: evaluation([
          { testId: 'ok', cites: [['FR-A', 'S1', 'current']] },
          { testId: 'bad', outcome: 'failed', level: 'manual', cites: [['FR-A', 'S2', 'current']] },
          { testId: 'old', cites: [['SB-C', undefined, 'stale']] },
          { testId: 'broad', cites: [['QR-B', undefined, 'current']] },
        ]),
      },
    ],
  });

const forbidden = /\bimplemented\b|\bcomplete(d)?\b|\bproof\b/i;
const withoutStatement = (text: string, r = report()) => text.replace(r.statement, '');

describe('text and Markdown renderings', () => {
  it('states that the view reports recorded test results and never a verdict', () => {
    const r = report();
    for (const out of [renderCoverageText(r), renderCoverageMarkdown(r)]) {
      expect(out).toContain('recorded test results');
      expect(withoutStatement(out, r)).not.toMatch(forbidden);
    }
  });

  it('prints counts for a requirement and squares per entry in Markdown', () => {
    const md = renderCoverageMarkdown(report());
    expect(md).toContain('| `FR-A`');
    expect(md).toContain('🟩🟥⬜');
    expect(md).toContain('1 of 3 scenarios passing, 1 failing, 1 no evidence');
    expect(md).toContain('Needs attention:');
    expect(md).toContain('🟨');
    expect(md).not.toMatch(/\d+\s?%/);
  });

  it('lists the warnings and the requirement-level result in text', () => {
    const text = renderCoverageText(report());
    expect(text).toContain(
      'Warning: evidence/run.json: results recorded at aaaaaaaaaaaa, not at this commit',
    );
    expect(text).toContain('requirement-level');
  });

  it('groups draft artifacts apart from active ones', () => {
    const md = renderCoverageMarkdown(report(['active', 'draft']));
    expect(md.indexOf('### Active')).toBeLessThan(md.indexOf('### Draft'));
    expect(md.slice(md.indexOf('### Draft'))).toContain('FR-DRAFT');
    expect(md.slice(0, md.indexOf('### Draft'))).not.toContain('FR-DRAFT');
  });
});

describe('static HTML page', () => {
  const html = renderCoverageHtml(report(['active', 'draft']), {
    explorerUrl: 'https://example.test/explore/?x=1#/old',
  });
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const doc = dom.window.document;

  it('is one self-contained, deterministic file', () => {
    expect(html).toBe(
      renderCoverageHtml(report(['active', 'draft']), {
        explorerUrl: 'https://example.test/explore/?x=1#/old',
      }),
    );
    expect(html).not.toMatch(/<link\b|<script[^>]+src=|@import|url\(http/i);
  });

  it('shows the state and the reason of each entry, with level beside outcome', () => {
    const failing = doc.querySelector('li.entry.failing')!;
    expect(failing.textContent).toContain('Failing');
    expect(failing.textContent).toContain('1 current failed result');
    expect(failing.textContent).toContain('manual');
    expect(doc.querySelector('li.entry.outdated')!.textContent).toContain('No current result');
    expect(doc.querySelector('li.entry.passing .badge')!.textContent).toContain('Passing');
    expect(doc.querySelector('li.entry.no-evidence')!.textContent).toContain('No evidence');
    expect(doc.querySelector('.rl')!.textContent).toContain('Requirement-level results');
  });

  it('shows roll-ups as counts with an accessible stacked bar, and no verdict', () => {
    const bar = doc.querySelector('[data-art="FR-A"] .bar')!;
    expect(bar.getAttribute('role')).toBe('img');
    expect(bar.getAttribute('aria-label')).toBe(
      '1 of 3 scenarios passing, 1 failing, 1 no evidence',
    );
    expect(doc.querySelector('[data-art="UC-ONE"]')!.textContent).toContain('scenarios passing');
    expect(doc.body.textContent).not.toMatch(/\d+\s?%/);
    const visible = doc.body.cloneNode(true) as HTMLElement;
    for (const node of visible.querySelectorAll('script, .statement')) node.remove();
    expect(visible.textContent).not.toMatch(forbidden);
  });

  it('separates draft artifacts from active ones and opens the active group first', () => {
    const groups = [...doc.querySelectorAll('section.group')].map((g) =>
      g.getAttribute('data-status'),
    );
    expect(groups).toEqual(['active', 'draft']);
    expect(doc.querySelector('#status-active details')!.hasAttribute('open')).toBe(true);
    expect(doc.querySelector('#status-draft details')!.hasAttribute('open')).toBe(false);
    expect(doc.querySelector('#status-active')!.textContent).not.toContain('FR-DRAFT');
  });

  it('links artifacts to the Explorer deep link when the base URL is known, and not otherwise', () => {
    const link = doc.querySelector<HTMLAnchorElement>('[data-art="FR-A"] a.id')!;
    expect(link.href).toBe('https://example.test/explore/?x=1#/artifacts/FR-A');
    const bare = new JSDOM(renderCoverageHtml(report())).window.document;
    expect(bare.querySelector('a.id')).toBeNull();
    expect(() => renderCoverageHtml(report(), { explorerUrl: 'javascript:alert(1)' })).toThrow(
      /http or https/,
    );
  });

  it('reuses the Explorer design tokens and kind icons, in light and dark', () => {
    expect(html).toContain('--ink: #1f2328');
    expect(html).toContain('prefers-color-scheme: dark');
    expect(html).toContain('--bg: #0d1117');
    expect(doc.querySelector('symbol#i-functional-requirement')).not.toBeNull();
    expect(doc.querySelector('.token.k-functional-requirement')!.textContent).toBe('FR');
  });

  it('works at phone width: viewport meta and a narrow-screen layout', () => {
    expect(doc.querySelector('meta[name="viewport"]')!.getAttribute('content')).toBe(
      'width=device-width, initial-scale=1',
    );
    expect(html).toMatch(
      /@media \(max-width: 40rem\)[\s\S]*ul\.entries > li \{ grid-template-columns: minmax\(0, 1fr\)/,
    );
    expect(html).toContain('.bar { width: 100%; }');
  });

  it('carries the legend and the recorded-results statement', () => {
    expect(doc.querySelector('.statement')!.textContent).toContain('recorded test results');
    expect(doc.querySelector('details.legend')!.textContent).toContain(
      'At least one current passed result',
    );
    expect(doc.title).toBe('Recorded test results');
  });

  it('embeds the data as JSON that cannot end its script block', () => {
    expect(html).not.toContain('</script> ');
    const data = JSON.parse(doc.getElementById('coverage-data')!.textContent!);
    expect(data.schema).toBe('prodshape/evidence-coverage/v1alpha1');
    expect(data.entries.find((e: { artifact: string }) => e.artifact === 'FR-A').title).toBe(
      'Needs <b>escaping</b> </script>',
    );
    expect(html).not.toContain('Needs <b>');
  });

  it('filters rows: all, needs attention, all entries passing, some without evidence', () => {
    const visible = () =>
      [...doc.querySelectorAll<HTMLElement>('[data-art]')]
        .filter((e) => !e.hidden)
        .map((e) => e.getAttribute('data-art'));
    const click = (name: string) =>
      doc.querySelector<HTMLButtonElement>(`button[data-filter="${name}"]`)!.click();
    const all = visible();
    expect(all).toContain('FR-A');
    click('attention');
    expect(visible().sort()).toEqual(['FR-A', 'SB-C', 'UC-ONE']);
    click('passing');
    expect(visible()).toEqual([]);
    click('none');
    expect(visible()).toContain('QR-B');
    click('all');
    expect(visible()).toEqual(all);
    expect(doc.getElementById('shown')!.textContent).toMatch(/^Showing \d+ of \d+ artifacts$/);
  });

  it('says plainly that there is no evidence when none was selected', () => {
    const empty = computeEvidenceCoverage({ artifacts: artifacts(), documents: [] });
    const page = new JSDOM(renderCoverageHtml(empty)).window.document;
    expect(page.querySelector('.callout')!.textContent).toContain(
      'No evidence document was selected',
    );
    expect(
      [...page.querySelectorAll('li.entry')].every((e) => e.classList.contains('no-evidence')),
    ).toBe(true);
  });
});
