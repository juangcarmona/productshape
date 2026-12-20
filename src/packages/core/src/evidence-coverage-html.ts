import {
  darkBlock,
  kindClasses,
  kindIconPaths,
  kindLabels,
  kindTokens,
  lightBlock,
} from './explorer.js';
import {
  coverageStatuses,
  entryStateLabels,
  entryStates,
  type CoverageEntry,
  type CoverageReport,
  type EntryState,
  type RollUp,
} from './evidence-coverage.js';
import { entryLabel, rollUpPhrase } from './evidence-coverage-render.js';
import { escapeHtml } from './markdown.js';

/**
 * The generated coverage page: one self-contained, read-only HTML file, rendered from the report
 * at generation time. It reuses the Product Explorer's design tokens and kind icons, but it is
 * not part of the Explorer (FR-EXPLORER-PROJECTIONS, FR-EXPLORER-BUSINESS-LENS). The only script
 * is the filter control; without it the page shows every row.
 *
 * Deterministic: no timestamps, no randomness, LF line endings.
 */

export interface CoverageHtmlOptions {
  /** Base URL of a published Product Explorer; artifacts link to its `#/artifacts/<id>` reader. */
  explorerUrl?: string;
  /** Product name for the page title, for example "ScoreMap". */
  productName?: string;
}

const glyphs: Record<EntryState, string> = {
  passing: '✓',
  failing: '✕',
  outdated: '!',
  'no-evidence': '–',
};

const stateTokens = `
  --s-passing: #2a8a55; --s-failing: #c4351f; --s-outdated: #c78a10; --s-no-evidence: #c8cfda;
  --s-passing-fg: #17512a; --s-passing-bg: #e4efe6;
  --s-failing-fg: #8a1c10; --s-failing-bg: #fbe4e0;
  --s-outdated-fg: #6f5714; --s-outdated-bg: #f7efd6;
  --s-no-evidence-fg: #4f5560; --s-no-evidence-bg: #eceff3;`;
const stateTokensDark = `
  --s-passing: #3fb36f; --s-failing: #f26b5b; --s-outdated: #e0b040; --s-no-evidence: #3a4350;
  --s-passing-fg: #86e0a6; --s-passing-bg: #123020;
  --s-failing-fg: #f7a39a; --s-failing-bg: #3d1612;
  --s-outdated-fg: #f0cf6a; --s-outdated-bg: #382d0c;
  --s-no-evidence-fg: #b8c0cc; --s-no-evidence-bg: #252b34;`;

const css = `
:root {
${lightBlock}
${stateTokens}
  --sans: system-ui, -apple-system, 'Segoe UI', Roboto, Ubuntu, Cantarell, 'Helvetica Neue', Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, 'SF Mono', 'Cascadia Mono', Consolas, 'Liberation Mono', Menlo, monospace;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root {
${darkBlock}
${stateTokensDark}
    color-scheme: dark;
  }
}
${kindClasses}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; font: 14px/1.5 var(--sans); color: var(--text); background: var(--bg); -webkit-text-size-adjust: 100%; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
code, .mono { font-family: var(--mono); }
h1, h2, h3 { color: var(--ink); line-height: 1.3; margin: 0; }
.sprite { position: absolute; width: 0; height: 0; overflow: hidden; }
.ic { width: 1rem; height: 1rem; flex: none; vertical-align: -0.18em; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
main { max-width: 64rem; margin: 0 auto; padding: 1rem 1rem 3rem; }
header.top { border-bottom: 1px solid var(--line); padding-bottom: 0.8rem; margin-bottom: 0.9rem; }
header.top h1 { font-size: 1.35rem; }
.statement { margin: 0.4rem 0 0; padding: 0.5rem 0.7rem; border: 1px solid var(--line-strong); border-left: 4px solid var(--accent); background: var(--panel); border-radius: 3px; max-width: 70ch; }
.meta { color: var(--muted); font-size: 0.82rem; margin: 0.5rem 0 0; }
.callout { margin: 0.6rem 0; padding: 0.45rem 0.7rem; border: 1px solid var(--line-strong); border-radius: 3px; background: var(--panel); }
.callout.warn { border-left: 4px solid var(--s-outdated); }
details.legend { margin: 0.6rem 0; border: 1px solid var(--line); border-radius: 3px; padding: 0.4rem 0.7rem; background: var(--panel); }
details.legend summary { cursor: pointer; font-weight: 600; color: var(--ink); }
details.legend dl { margin: 0.5rem 0 0; display: grid; grid-template-columns: max-content 1fr; gap: 0.35rem 0.8rem; }
details.legend dd { margin: 0; }
details.legend p { margin: 0.5rem 0 0; color: var(--muted); }
.filters { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; padding: 0.5rem 0; background: var(--bg); border-bottom: 1px solid var(--line); }
.filters button { border: 1px solid var(--line-strong); background: var(--bg); color: var(--text); border-radius: 3px; padding: 0.3rem 0.65rem; cursor: pointer; font-size: 0.85rem; min-height: 2rem; }
.filters button[aria-pressed='true'] { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
.filters .shown { margin-left: auto; color: var(--muted); font-size: 0.82rem; }
section.group { margin-top: 1.4rem; }
section.group > details > summary { cursor: pointer; list-style-position: outside; }
section.group > details > summary h2 { display: inline; font-size: 1.1rem; }
.gcount { color: var(--muted); font-size: 0.85rem; margin-left: 0.5rem; }
section.group h3 { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin: 1rem 0 0.3rem; }
.art { border: 1px solid var(--line); border-radius: 4px; margin: 0.4rem 0; background: var(--bg); }
.art > summary, .art > .head { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0.15rem 0.6rem; align-items: center; padding: 0.5rem 0.7rem; cursor: pointer; }
.art > .head { cursor: default; }
.art .title { min-width: 0; }
.art .title .id { font-family: var(--mono); font-size: 0.82rem; margin-right: 0.4rem; }
.art .title .name { overflow-wrap: anywhere; }
.art .stats { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem 0.8rem; }
.token { display: inline-flex; align-items: center; gap: 0.2rem; flex: none; font-family: var(--mono); font-size: 0.66rem; font-weight: 700; letter-spacing: 0.03em; line-height: 1.35; color: var(--kc, var(--muted)); border: 1px solid currentColor; border: 1px solid color-mix(in srgb, var(--kc, var(--muted)) 45%, transparent); border-radius: 3px; padding: 0 0.28em; white-space: nowrap; }
.token .ic { width: 0.78rem; height: 0.78rem; stroke-width: 1.8; }
.bar { display: flex; height: 0.7rem; width: 12rem; max-width: 100%; border: 1px solid var(--line-strong); border-radius: 2px; overflow: hidden; background: var(--bg); }
.seg { height: 100%; min-width: 3px; }
.seg.passing { background: var(--s-passing); }
.seg.failing { background: var(--s-failing); }
.seg.outdated { background: repeating-linear-gradient(135deg, var(--s-outdated) 0 4px, var(--bg) 4px 7px); }
.seg.no-evidence { background: var(--s-no-evidence); }
.counts { font-size: 0.85rem; color: var(--text); }
.badge { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; border-radius: 3px; padding: 0.05em 0.45em; white-space: nowrap; }
.badge.passing { color: var(--s-passing-fg); background: var(--s-passing-bg); }
.badge.failing { color: var(--s-failing-fg); background: var(--s-failing-bg); }
.badge.outdated { color: var(--s-outdated-fg); background: var(--s-outdated-bg); }
.badge.no-evidence { color: var(--s-no-evidence-fg); background: var(--s-no-evidence-bg); }
ul.entries { list-style: none; margin: 0; padding: 0 0.7rem 0.6rem; }
ul.entries > li { border-top: 1px solid var(--line); padding: 0.45rem 0; display: grid; grid-template-columns: 8.2rem minmax(0, 1fr); gap: 0.2rem 0.7rem; }
ul.entries .elabel { font-family: var(--mono); font-size: 0.8rem; color: var(--muted); }
ul.entries .scn { overflow-wrap: anywhere; }
ul.entries .reason { color: var(--muted); font-size: 0.84rem; margin: 0.15rem 0 0; }
ul.results { list-style: none; margin: 0.25rem 0 0; padding: 0; font-size: 0.8rem; }
ul.results li { display: flex; flex-wrap: wrap; gap: 0.2rem 0.5rem; padding: 0.05rem 0; }
.chip { font-family: var(--mono); font-size: 0.7rem; border: 1px solid var(--line-strong); border-radius: 3px; padding: 0 0.3em; color: var(--muted); }
.chip.level-manual, .chip.level-exploratory { color: var(--ink); border-style: dashed; }
.stale { color: var(--s-outdated-fg); }
.rl { margin: 0 0.7rem 0.6rem; padding: 0.4rem 0.6rem; border: 1px dashed var(--line-strong); border-radius: 3px; font-size: 0.84rem; }
.rl h4 { margin: 0 0 0.2rem; font-size: 0.8rem; color: var(--ink); }
.empty { color: var(--muted); }
footer { margin-top: 2rem; color: var(--muted); font-size: 0.8rem; }
@media (max-width: 40rem) {
  main { padding: 0.7rem 0.6rem 2.5rem; }
  ul.entries > li { grid-template-columns: minmax(0, 1fr); }
  .bar { width: 100%; }
  .filters .shown { margin-left: 0; width: 100%; }
}
@media print { .filters { display: none; } .art { break-inside: avoid; } }
`;

const script = `
(function () {
  var doc = document;
  var buttons = doc.querySelectorAll('.filters button[data-filter]');
  var rows = doc.querySelectorAll('[data-art]');
  var shown = doc.getElementById('shown');
  var match = function (filter, row) {
    if (filter === 'all') return true;
    if (filter === 'attention') return row.getAttribute('data-failing') === '1' || row.getAttribute('data-outdated') === '1';
    if (filter === 'passing') return row.getAttribute('data-allpassing') === '1';
    if (filter === 'none') return row.getAttribute('data-noevidence') === '1';
    return true;
  };
  var apply = function (filter) {
    var count = 0;
    for (var i = 0; i < rows.length; i += 1) {
      var ok = match(filter, rows[i]);
      rows[i].hidden = !ok;
      if (ok) count += 1;
    }
    for (var b = 0; b < buttons.length; b += 1) {
      buttons[b].setAttribute('aria-pressed', buttons[b].getAttribute('data-filter') === filter ? 'true' : 'false');
    }
    if (shown) shown.textContent = 'Showing ' + count + ' of ' + rows.length + ' artifacts';
  };
  for (var b = 0; b < buttons.length; b += 1) {
    buttons[b].addEventListener('click', function (event) { apply(event.currentTarget.getAttribute('data-filter')); });
  }
  apply('all');
})();
`;

const kindsShown = [
  'use-case',
  'functional-requirement',
  'quality-requirement',
  'structured-behaviour',
];

/** JSON for a `<script type="application/json">` block: `<` and line separators cannot end it. */
function embedJson(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function bar(rollUp: RollUp): string {
  const label = rollUpPhrase(rollUp);
  if (rollUp.entries === 0) return '<span class="counts empty">No verification entries</span>';
  const segs = entryStates
    .filter((s) => rollUp.states[s] > 0)
    .map(
      (s) =>
        `<span class="seg ${s}" style="flex:${rollUp.states[s]}" title="${rollUp.states[s]} ${entryStateLabels[s].toLowerCase()}"></span>`,
    )
    .join('');
  return `<span class="bar" role="img" aria-label="${escapeHtml(label)}">${segs}</span><span class="counts">${escapeHtml(label)}</span>`;
}

const icon = (kind: string) =>
  `<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-${kind}"/></svg>`;

function token(kind: string): string {
  return `<span class="token k-${kind}" data-kind="${kind}" title="${escapeHtml(kindLabels[kind] ?? kind)}">${icon(kind)}${escapeHtml(kindTokens[kind] ?? '')}</span>`;
}

function filterAttrs(rollUp: RollUp): string {
  const s = rollUp.states;
  return [
    `data-failing="${s.failing > 0 ? 1 : 0}"`,
    `data-outdated="${s.outdated > 0 ? 1 : 0}"`,
    `data-allpassing="${rollUp.entries > 0 && s.passing === rollUp.entries ? 1 : 0}"`,
    `data-noevidence="${s['no-evidence'] > 0 ? 1 : 0}"`,
  ].join(' ');
}

export function renderCoverageHtml(
  report: CoverageReport,
  options: CoverageHtmlOptions = {},
): string {
  let explorer: string | undefined;
  if (options.explorerUrl) {
    const url = new URL(options.explorerUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:')
      throw new Error('The Explorer URL must use http or https.');
    url.hash = '';
    explorer = url.toString();
  }
  const link = (id: string) =>
    explorer
      ? `<a class="id" href="${escapeHtml(`${explorer}#/artifacts/${encodeURIComponent(id)}`)}">${escapeHtml(id)}</a>`
      : `<span class="id">${escapeHtml(id)}</span>`;

  const entryHtml = (e: CoverageEntry): string => {
    const results = e.results
      .map(
        (r) =>
          `<li><span class="mono">${escapeHtml(r.testId)}</span><span class="chip level-${escapeHtml(r.level)}">${escapeHtml(r.level)}</span><span>${escapeHtml(r.outcome)}${r.citation === 'stale' ? ' <span class="stale">(stale: the cited artifact changed after this result)</span>' : ''}</span></li>`,
      )
      .join('');
    const text =
      e.form === 'structured-behaviour'
        ? 'The behaviour itself'
        : e.form === 'scenario-ref'
          ? `Behaviour ${e.scenarioRef}`
          : (e.scenario ?? '');
    return `<li class="entry ${e.state}"><div class="elabel">${escapeHtml(entryLabel(e))}</div><div><div><span class="badge ${e.state}"><span aria-hidden="true">${glyphs[e.state]}</span>${entryStateLabels[e.state]}</span> <span class="scn">${escapeHtml(text)}</span></div><p class="reason">${escapeHtml(e.reason)}</p>${results ? `<ul class="results" aria-label="Supporting results">${results}</ul>` : ''}</div></li>`;
  };

  const artifactHtml = (id: string, kind: string, title: string, rollUp: RollUp): string => {
    const entries = report.entries.filter((e) => e.artifact === id);
    const levelResults = report.requirementLevelResults.filter((r) => r.artifact === id);
    const head = `${token(kind)}<div class="title">${link(id)}<span class="name">${escapeHtml(title)}</span></div><div class="stats">${bar(rollUp)}</div>`;
    const rl = levelResults.length
      ? `<div class="rl"><h4>Requirement-level results</h4><p>These results cite the requirement without an anchor, and it has no scenario without an id for them to support. They support no entry.</p><ul class="results">${levelResults
          .map(
            (r) =>
              `<li><span class="mono">${escapeHtml(r.testId)}</span><span class="chip level-${escapeHtml(r.level)}">${escapeHtml(r.level)}</span><span>${escapeHtml(r.outcome)}${r.citation === 'stale' ? ' <span class="stale">(stale)</span>' : ''}</span></li>`,
          )
          .join('')}</ul></div>`
      : '';
    return `<details class="art" data-art="${escapeHtml(id)}" ${filterAttrs(rollUp)}><summary>${head}</summary><ul class="entries">${entries.map(entryHtml).join('')}</ul>${rl}</details>`;
  };

  const groupHtml = (status: string): string => {
    const summary = report.summary[status]!;
    const useCases = report.useCases.filter((u) => u.entriesStatus === status);
    const requirements = report.requirements.filter((r) => r.artifactStatus === status);
    const behaviours = report.entries.filter(
      (e) => e.artifactStatus === status && e.form === 'structured-behaviour',
    );
    const parts: string[] = [];
    if (useCases.length)
      parts.push(
        `<h3>Use Cases <span class="gcount">counts of the entries of their requirements</span></h3>`,
        ...useCases.map(
          (u) =>
            `<div class="art" data-art="${escapeHtml(u.artifact)}" ${filterAttrs(u.rollUp)}><div class="head">${token('use-case')}<div class="title">${link(u.artifact)}<span class="name">${escapeHtml(u.title)}</span></div><div class="stats">${bar(u.rollUp)}<span class="counts empty">${plural(u.requirements.length, 'requirement')}</span></div></div></div>`,
        ),
      );
    if (requirements.length)
      parts.push(
        '<h3>Requirements</h3>',
        ...requirements.map((r) => artifactHtml(r.artifact, r.kind, r.title, r.rollUp)),
      );
    if (behaviours.length)
      parts.push(
        '<h3>Structured Behaviours</h3>',
        ...behaviours.map((e) =>
          artifactHtml(e.artifact, 'structured-behaviour', e.title, {
            entries: 1,
            states: { passing: 0, failing: 0, outdated: 0, 'no-evidence': 0, [e.state]: 1 },
          }),
        ),
      );
    if (!parts.length) parts.push('<p class="empty">No verification entries for this status.</p>');
    const title = status.charAt(0).toUpperCase() + status.slice(1);
    const open = status === report.statuses[0] ? ' open' : '';
    return `<section class="group" id="status-${status}" data-status="${status}"><details${open}><summary><h2>${title} artifacts</h2><span class="gcount">${summary.entries} ${summary.entries === 1 ? 'entry' : 'entries'}</span></summary><div class="bar-wrap" style="margin:0.5rem 0">${bar(summary)}</div>${parts.join('\n')}</details></section>`;
  };

  const sprite = kindsShown
    .map((k) => `<symbol id="i-${k}" viewBox="0 0 16 16">${kindIconPaths[k]}</symbol>`)
    .join('');
  const title = `${options.productName ? `${options.productName}: ` : ''}Recorded test results`;
  const documents = report.documents.length
    ? report.documents
        .map(
          (d) =>
            `${escapeHtml(d.file)} (${plural(d.results, 'result')}${d.runRevision ? `, recorded at ${escapeHtml(d.runRevision.slice(0, 12))}` : ''})`,
        )
        .join('; ')
    : 'none selected';
  const legend = `<details class="legend"><summary>Legend: what the states mean</summary><dl>${[
    ['passing', 'At least one current passed result and no current failed or inconclusive result.'],
    [
      'failing',
      'At least one current failed or inconclusive result. A current pass next to it does not cancel it.',
    ],
    [
      'outdated',
      'No current result, and at least one stale result: the cited artifact changed after the result was recorded.',
    ],
    ['no-evidence', 'No recorded result supports this entry.'],
  ]
    .map(
      ([s, text]) =>
        `<dt><span class="badge ${s}"><span aria-hidden="true">${glyphs[s as EntryState]}</span>${entryStateLabels[s as EntryState]}</span></dt><dd>${text}</dd>`,
    )
    .join(
      '',
    )}</dl><p>The unit is the verification entry (one scenario). Requirements and Use Cases show counts of their entries; they have no state, score or percentage of their own. A result counts for an entry only through the citation rules of PDaC 0.5.0; nothing is inferred through relationships. Verification level (manual, exploratory, domain and so on) is shown beside each result and is never merged into the outcome. Draft and deprecated artifacts are shown apart from active ones.</p></details>`;

  const body = [
    `<svg class="sprite" aria-hidden="true" focusable="false"><defs>${sprite}</defs></svg>`,
    '<main>',
    `<header class="top"><h1>${escapeHtml(title)}</h1><p class="statement">${escapeHtml(report.statement)}</p><p class="meta">Evidence: ${documents}. Model revision: ${report.modelRevision ? `<span class="mono">${escapeHtml(report.modelRevision.slice(0, 12))}</span>` : 'unavailable'}. Statuses shown: ${report.statuses.map(escapeHtml).join(', ')}.</p></header>`,
    ...report.notices.map((n) => `<p class="callout" role="status">${escapeHtml(n)}</p>`),
    ...report.warnings.map((w) => `<p class="callout warn" role="alert">${escapeHtml(w)}</p>`),
    ...report.diagnostics.map(
      (d) =>
        `<p class="callout warn" role="alert">${escapeHtml(`${d.code} ${d.file}: ${d.message}`)}</p>`,
    ),
    legend,
    '<div class="filters" role="group" aria-label="Filter artifacts"><button type="button" data-filter="all" aria-pressed="true">All</button><button type="button" data-filter="attention" aria-pressed="false">Needs attention</button><button type="button" data-filter="passing" aria-pressed="false">All entries passing</button><button type="button" data-filter="none" aria-pressed="false">Some without evidence</button><span id="shown" class="shown" aria-live="polite"></span></div>',
    ...coverageStatuses.filter((s) => report.statuses.includes(s)).map(groupHtml),
    `<footer>Generated by ProductShape from the model and the selected evidence documents. Derived and read-only: it is not product state and gates nothing.</footer>`,
    '</main>',
    `<script type="application/json" id="coverage-data">${embedJson(report)}</script>`,
    `<script>${script}</script>`,
  ].join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(title)}</title>
<style>${css}</style>
</head>
<body>
${body}
</body>
</html>
`;
}
