/**
 * Recorded test results in the Product Explorer (FR-EXPLORER-RECORDED-RESULTS, phase 1 of #344).
 *
 * Everything here is emitted only when the Explorer is generated with evidence. The data comes from
 * the same `CoverageReport` the `evidence coverage` command renders, so both surfaces agree. The
 * unit of status is the verification entry; Use Cases and bounded contexts get counts only. No
 * surface labels anything implemented, complete, done or proof, and the maps are untouched.
 */
import { escapeHtml } from '../markdown.js';
import {
  entryStateLabels,
  entryStates,
  resolveCoverageScope,
  type CoverageReport,
  type RollUp,
  type StateCounts,
} from '../evidence-coverage.js';
import { entryLabel } from '../evidence-coverage-render.js';
import type { LoadedArtifact } from '../model.js';

const emptyStates = (): StateCounts => ({ passing: 0, failing: 0, outdated: 0, 'no-evidence': 0 });

function addRollUp(target: RollUp, source: RollUp): void {
  target.entries += source.entries;
  for (const state of entryStates) target.states[state] += source.states[state];
}

/** The distinct run revisions of the selected evidence documents, in selection order. */
export function evidenceRevisions(report: CoverageReport): string[] {
  const out: string[] = [];
  for (const document of report.documents)
    if (document.runRevision && !out.includes(document.runRevision)) out.push(document.runRevision);
  return out;
}

function totals(report: CoverageReport): RollUp {
  const total: RollUp = { entries: 0, states: emptyStates() };
  for (const status of report.statuses) {
    const rollUp = report.summary[status];
    if (rollUp) addRollUp(total, rollUp);
  }
  return total;
}

/**
 * The compact data the page embeds: entries per artifact, counts for Use Cases and bounded
 * contexts, totals and the revisions. Keys are inserted in a fixed order so the bytes are
 * deterministic for identical inputs.
 */
export function explorerEvidenceJson(report: CoverageReport, artifacts: LoadedArtifact[]): string {
  const entries: Record<string, unknown[]> = {};
  for (const entry of report.entries) {
    (entries[entry.artifact] ??= []).push({
      label: entryLabel(entry),
      ...(entry.scenario !== undefined ? { scenario: entry.scenario } : {}),
      state: entry.state,
      reason: entry.reason,
      current: entry.current,
      stale: entry.stale,
      tests: entry.results.map((r) => ({
        id: r.testId,
        outcome: r.outcome,
        level: r.level,
        citation: r.citation,
      })),
    });
  }
  const requirementLevel: Record<string, unknown[]> = {};
  for (const result of report.requirementLevelResults)
    (requirementLevel[result.artifact] ??= []).push({
      id: result.testId,
      outcome: result.outcome,
      level: result.level,
      citation: result.citation,
    });

  // Counts only. A Use Case counts the entries of the requirements derived from it; a bounded
  // context counts the entries of what `evidence coverage --scope <BC>` selects.
  const counts: Record<string, RollUp> = {};
  for (const useCase of report.useCases) {
    const target = (counts[useCase.artifact] ??= { entries: 0, states: emptyStates() });
    addRollUp(target, useCase.rollUp);
  }
  const contexts = artifacts
    .filter((a) => a.type === 'bounded-context' && typeof a.id === 'string')
    .map((a) => a.id as string)
    .sort();
  // The requirements and behaviours a bounded context selects, with their counts: the way from a
  // context to its entries, since those artifacts carry no bounded-context field to filter on.
  const inContext: Record<string, [string, StateCounts][]> = {};
  for (const context of contexts) {
    const selected = new Set(resolveCoverageScope(artifacts, [context]).artifacts);
    const rollUp: RollUp = { entries: 0, states: emptyStates() };
    const byArtifact = new Map<string, StateCounts>();
    for (const entry of report.entries) {
      if (!selected.has(entry.artifact)) continue;
      rollUp.entries += 1;
      rollUp.states[entry.state] += 1;
      if (!byArtifact.has(entry.artifact)) byArtifact.set(entry.artifact, emptyStates());
      byArtifact.get(entry.artifact)![entry.state] += 1;
    }
    if (rollUp.entries > 0) {
      counts[context] = rollUp;
      inContext[context] = [...byArtifact.entries()];
    }
  }

  const payload = {
    statement: report.statement,
    modelRevision: report.modelRevision ?? null,
    evidenceRevisions: evidenceRevisions(report),
    documents: report.documents.map((d) => ({
      file: d.file,
      runRevision: d.runRevision ?? null,
      results: d.results,
    })),
    statuses: report.statuses,
    states: entryStates,
    labels: entryStateLabels,
    warnings: report.warnings,
    entries,
    requirementLevel,
    counts,
    inContext,
  };
  return JSON.stringify(payload).replaceAll('<', '\\u003c');
}

/** A short mark for the header: which evidence the page reports. */
export function evidenceHeaderMark(report: CoverageReport): string {
  const revisions = evidenceRevisions(report);
  const shown =
    revisions.length === 1
      ? `evidence ${revisions[0]!.slice(0, 7)}`
      : revisions.length === 0
        ? 'evidence: no revision'
        : `evidence: ${revisions.length} revisions`;
  const title = `Recorded test results from ${report.documents.length} evidence document${report.documents.length === 1 ? '' : 's'}${revisions.length ? ` (run revision ${revisions.join(', ')})` : ''}. Not proof that behaviour is implemented.`;
  return `<a class="evmark" href="#h-recorded" title="${escapeHtml(title)}">${escapeHtml(shown)}</a>`;
}

function stackedBar(rollUp: RollUp): string {
  if (rollUp.entries === 0) return '';
  const parts = entryStates
    .filter((s) => rollUp.states[s] > 0)
    .map(
      (s) =>
        `<i class="ev-${s}" style="flex-grow:${rollUp.states[s]}" title="${escapeHtml(`${rollUp.states[s]} ${entryStateLabels[s].toLowerCase()}`)}"></i>`,
    );
  return `<span class="evbar" aria-hidden="true">${parts.join('')}</span>`;
}

/** The order in which the coverage overlay picks the state an artifact's mark counts. */
const coverageUrgency = ['failing', 'outdated', 'no-evidence', 'passing'] as const;

/**
 * The coverage control of the Focus and Columns map bars, with its legend. The client script turns it
 * on and off through the address; it is emitted only on a page generated with evidence.
 */
export function coverageControlHtml(): string {
  const keys = coverageUrgency
    .map((s) => `<span class="evkey ev-${s}"><i></i>${escapeHtml(entryStateLabels[s])}</span>`)
    .join('');
  const title =
    'Show on each artifact how many of its verification entries are in the most urgent state its recorded test results report. Recorded test results are not proof that behaviour is implemented.';
  return `<div class="covctl"><span class="covlegend" aria-hidden="true">${keys}</span><button type="button" class="covbtn" data-coverage-toggle aria-pressed="false" title="${escapeHtml(title)}"><span class="sw" aria-hidden="true"></span>Coverage</button></div>`;
}

/** The Overview block: totals of entries by state, each a way into the Catalog filter. */
export function evidenceOverviewHtml(report: CoverageReport): string {
  const total = totals(report);
  const revisions = evidenceRevisions(report);
  const statusNote =
    report.statuses.length === 1
      ? `${report.statuses[0]} artifacts`
      : `artifacts with status ${report.statuses.join(', ')}`;
  const lines = [
    '<h3 class="block" id="h-recorded">Recorded test results</h3>',
    `<p class="note">${escapeHtml(report.statement)}</p>`,
    `<p class="note">Verification entries of ${escapeHtml(statusNote)}, from ${report.documents.length} evidence document${report.documents.length === 1 ? '' : 's'}${revisions.length ? ` at run revision ${revisions.map((r) => `<span class="rev">${escapeHtml(r.slice(0, 12))}</span>`).join(', ')}` : ''}. Counts only; no artifact has a state of its own.</p>`,
    ...report.warnings.map((w) => `<p class="note evwarn">${escapeHtml(w)}</p>`),
    stackedBar(total),
    '<dl class="metrics evtotals">',
    `<div><dt>Verification entries</dt><dd>${total.entries}</dd></div>`,
    ...entryStates.map(
      (s) =>
        `<div><dt><span class="evsq ev-${s}" aria-hidden="true"></span>${escapeHtml(entryStateLabels[s])}</dt><dd><a href="#/artifacts?r=${s}" title="${escapeHtml(`List the artifacts with ${entryStateLabels[s].toLowerCase()} entries`)}">${total.states[s]}</a></dd></div>`,
    ),
    '</dl>',
  ];
  return lines.filter((l) => l !== '').join('\n');
}

export const evidenceStyle = `
:root { --ev-passing: #2c7a4b; --ev-failing: #b3261e; --ev-outdated: #9a6200; --ev-no-evidence: #7c828c; }
@media (prefers-color-scheme: dark) {
  :root:not([data-appearance='light']) { --ev-passing: #5cc189; --ev-failing: #ff8a80; --ev-outdated: #f0b54a; --ev-no-evidence: #9aa0a6; }
}
:root[data-appearance='dark'] { --ev-passing: #5cc189; --ev-failing: #ff8a80; --ev-outdated: #f0b54a; --ev-no-evidence: #9aa0a6; }
.ev-passing { --ev: var(--ev-passing); }
.ev-failing { --ev: var(--ev-failing); }
.ev-outdated { --ev: var(--ev-outdated); }
.ev-no-evidence { --ev: var(--ev-no-evidence); }
.evmark { font-family: var(--mono); font-size: 0.72rem; color: var(--muted); text-decoration: none; border: 1px solid var(--line); border-radius: 4px; padding: 0.05rem 0.35rem; white-space: nowrap; }
.evmark:hover { color: var(--ink); border-color: var(--line-strong); }
.evsq { display: inline-block; width: 0.62rem; height: 0.62rem; border-radius: 2px; background: var(--ev); margin-right: 0.35rem; vertical-align: -0.04rem; }
.evbar { display: flex; height: 0.5rem; border-radius: 3px; overflow: hidden; gap: 2px; margin: 0.4rem 0 0.6rem; max-width: 28rem; }
.evbar i { display: block; min-width: 3px; background: var(--ev); }
.evwarn { color: var(--ink); border-left: 3px solid var(--ev-outdated); padding-left: 0.5rem; }
.evtotals dd a { color: inherit; text-decoration-color: var(--line-strong); }
.covctl { margin-left: auto; display: flex; align-items: center; gap: 0.9rem; }
.covlegend { display: none; gap: 0.75rem; font-size: 0.74rem; color: var(--muted); }
:root[data-coverage='on'] .covlegend { display: inline-flex; }
.evkey, .cov { display: inline-flex; align-items: center; gap: 0.25rem; }
.evkey i, .cov i { display: block; width: 8px; height: 8px; border-radius: 2px; background: var(--ev); }
.covbtn { display: inline-flex; align-items: center; gap: 0.45rem; font: inherit; font-size: 0.82rem; font-weight: 500; color: var(--ink); background: none; border: 1px solid var(--line); border-radius: 6px; padding: 0.22rem 0.6rem 0.22rem 0.45rem; cursor: pointer; }
.covbtn:hover { border-color: var(--line-strong); }
.covbtn .sw { position: relative; width: 22px; height: 12px; border-radius: 6px; background: var(--line-strong); }
.covbtn .sw::after { content: ''; position: absolute; top: 2px; left: 2px; width: 8px; height: 8px; border-radius: 2px; background: var(--bg); }
.covbtn[aria-pressed='true'] .sw { background: var(--accent); }
.covbtn[aria-pressed='true'] .sw::after { left: 12px; }
.fbox > .cov { display: none; }
:root[data-coverage='on'] .fbox > .cov { display: inline-flex; position: absolute; top: 7px; right: 8px; font: 700 10.5px/1 var(--mono); color: var(--ev); }
:root[data-coverage='on'] .fbox > .bid { padding-right: 1.9rem; }
.recorded { margin-top: 1.8rem; border-top: 1px solid var(--line-strong); padding-top: 0.5rem; }
.recorded h4 { margin: 0 0 0.2rem; font-size: 0.85rem; }
.recorded .note { margin: 0.2rem 0 0.5rem; }
.recorded ol { list-style: none; margin: 0; padding: 0; font-size: 0.86rem; }
.recorded li.evrow { padding: 0.45rem 0; border-bottom: 1px solid var(--line); }
.recorded .ehead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.45rem; }
.recorded .elabel { font-family: var(--mono); font-size: 0.8rem; color: var(--ink); }
.recorded .estate { font-weight: 600; color: var(--ink); }
.recorded .escen { color: var(--text); margin: 0.15rem 0 0; }
.recorded .ereason, .recorded .ecount { color: var(--muted); font-size: 0.8rem; margin: 0.1rem 0 0; }
.recorded ul.tests { list-style: none; margin: 0.2rem 0 0; padding: 0 0 0 1rem; font-size: 0.78rem; }
.recorded ul.inctx { list-style: none; margin: 0.2rem 0 0.4rem; padding: 0; font-size: 0.84rem; columns: 2 16rem; }
.recorded ul.inctx li { padding: 0.1rem 0; color: var(--muted); break-inside: avoid; }
.recorded ul.inctx .aid { font-family: var(--mono); font-size: 0.8rem; }
.recorded ul.tests li { font-family: var(--mono); color: var(--muted); overflow-wrap: anywhere; }
.recorded ul.tests .oc { font-family: var(--sans, inherit); color: var(--ink); }
/* Narrow screens: the switch stays at the end of the bar, the legend takes a line of its own and
   the breadcrumb wraps instead of running under them. */
@media (max-width: 62rem) {
  .mapbar { flex-wrap: wrap; }
  .mapbar .trail, .mapbar .note { flex: 1 1 0; min-width: 0; }
  .mapbar .trail ol { flex-wrap: wrap; }
  .covctl { display: contents; }
  .covbtn { flex: none; margin-left: auto; }
  .covlegend { order: 1; flex: 1 0 100%; flex-wrap: wrap; gap: 0.3rem 0.75rem; }
}
@media (max-width: 40rem) {
  .covbtn { min-height: 2.5rem; }
}
`;

/**
 * The client part. It runs before the Explorer's own script and exposes a small interface the
 * Explorer calls: the Catalog filter, its chip label and the Reader section. It builds everything
 * with text nodes, so evidence content is never interpreted as markup.
 */
export const evidenceScript = String.raw`
(function () {
  'use strict';
  var dataEl = document.getElementById('explorer-evidence');
  if (!dataEl) return;
  var EV = JSON.parse(dataEl.textContent || '{}');
  var entries = EV.entries || {};
  var counts = EV.counts || {};
  var requirementLevel = EV.requirementLevel || {};
  var inContext = EV.inContext || {};
  var mk = function (tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };
  var label = function (state) {
    return (EV.labels && EV.labels[state]) || state;
  };
  var phrase = function (rollUp) {
    if (!rollUp || rollUp.entries === 0) return 'no verification entries';
    var parts = [];
    for (var i = 0; i < EV.states.length; i += 1) {
      var s = EV.states[i];
      if (rollUp.states[s] > 0) parts.push(rollUp.states[s] + ' ' + label(s).toLowerCase());
    }
    return rollUp.entries + ' verification ' + (rollUp.entries === 1 ? 'entry' : 'entries') + ': ' + parts.join(', ');
  };
  var bar = function (rollUp) {
    var b = mk('span', 'evbar');
    b.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < EV.states.length; i += 1) {
      var s = EV.states[i];
      if (!rollUp.states[s]) continue;
      var part = mk('i', 'ev-' + s);
      part.style.flexGrow = String(rollUp.states[s]);
      part.title = rollUp.states[s] + ' ' + label(s).toLowerCase();
      b.appendChild(part);
    }
    return b;
  };
  var revisionLine = function () {
    var revs = EV.evidenceRevisions || [];
    return revs.length > 0
      ? 'Evidence run revision ' + revs.map(function (r) { return r.slice(0, 12); }).join(', ') + '.'
      : 'The evidence documents record no run revision.';
  };
  var testList = function (tests) {
    var ul = mk('ul', 'tests');
    for (var i = 0; i < tests.length; i += 1) {
      var t = tests[i];
      var li = mk('li');
      li.appendChild(mk('span', 'oc', t.outcome));
      li.appendChild(document.createTextNode(' · ' + t.level + (t.citation === 'stale' ? ' · stale citation' : '') + ' · ' + t.id));
      ul.appendChild(li);
    }
    return ul;
  };

  /* The coverage overlay (FR-EXPLORER-RECORDED-RESULTS): one mark per artifact on the Focus and
     Columns views, counting its entries in the most urgent state present. A count, never a state. */
  var URGENCY = ['failing', 'outdated', 'no-evidence', 'passing'];
  var coverageOn = false;
  var marked = [];
  var countsFor = function (id) {
    var list = entries[id];
    if (list && list.length) {
      var c = { entries: list.length, states: { passing: 0, failing: 0, outdated: 0, 'no-evidence': 0 } };
      for (var i = 0; i < list.length; i += 1) c.states[list[i].state] += 1;
      return c;
    }
    return counts[id] && counts[id].entries > 0 ? counts[id] : null;
  };
  var describe = function (box) {
    var said = box.querySelector('.cov-said');
    if (coverageOn && said) box.setAttribute('aria-describedby', said.id);
    else box.removeAttribute('aria-describedby');
  };
  window.ProductExplorerEvidence = {
    /* Called for every artifact a map places; only the Focus and Columns boxes carry a mark. */
    mark: function (box, id, mapName) {
      if (!box.classList.contains('fbox')) return;
      var c = countsFor(id);
      if (!c) return;
      var worst = null;
      for (var i = 0; i < URGENCY.length && !worst; i += 1) if (c.states[URGENCY[i]] > 0) worst = URGENCY[i];
      var mark = mk('span', 'cov ev-' + worst);
      mark.setAttribute('aria-hidden', 'true');
      mark.appendChild(mk('i'));
      if (c.states[worst] > 1) mark.appendChild(document.createTextNode(String(c.states[worst])));
      mark.title = 'Coverage: ' + phrase(c);
      box.appendChild(mark);
      var said = mk('span', 'sr-only cov-said', mark.title);
      said.id = 'cov-' + mapName + '-' + id;
      box.appendChild(said);
      marked.push(box);
      describe(box);
    },
    /* Called whenever the page applies the reader's presentation choices. */
    coverage: function (on) {
      coverageOn = on;
      document.documentElement.setAttribute('data-coverage', on ? 'on' : 'off');
      var toggles = document.querySelectorAll('[data-coverage-toggle]');
      for (var t = 0; t < toggles.length; t += 1) toggles[t].setAttribute('aria-pressed', String(on));
      var kept = [];
      for (var b = 0; b < marked.length; b += 1) {
        if (!marked[b].isConnected) continue;
        describe(marked[b]);
        kept.push(marked[b]);
      }
      marked = kept;
    },
    states: function () {
      return EV.states.slice();
    },
    label: label,
    valid: function (state) {
      return EV.states.indexOf(state) >= 0;
    },
    /* The Catalog filter: an artifact with at least one verification entry in that state. */
    has: function (id, state) {
      var list = entries[id];
      if (!list) return false;
      for (var i = 0; i < list.length; i += 1) if (list[i].state === state) return true;
      return false;
    },
    /* The Reader section, kept apart from the authored body and the relationships. */
    section: function (host, a) {
      var list = entries[a.id];
      var rollUp = counts[a.id];
      var atRequirement = requirementLevel[a.id];
      if (!list && !rollUp && !atRequirement) return;
      var sec = mk('section', 'recorded');
      sec.setAttribute('aria-label', 'Recorded test results');
      sec.appendChild(mk('h4', null, 'Recorded test results'));
      sec.appendChild(mk('p', 'note', EV.statement + ' ' + revisionLine()));
      if (rollUp) {
        sec.appendChild(mk('p', 'ecount', phrase(rollUp) + '. Counts only; this artifact has no state of its own.'));
        sec.appendChild(bar(rollUp));
      }
      if (inContext[a.id]) {
        sec.appendChild(mk('p', 'ecount', 'Requirements and behaviours this context selects (as evidence coverage --scope ' + a.id + ' does):'));
        var ul = mk('ul', 'inctx');
        for (var c = 0; c < inContext[a.id].length; c += 1) {
          var row = inContext[a.id][c];
          var item = mk('li');
          var link = mk('a', 'aid', row[0]);
          link.setAttribute('href', '#/artifacts/' + encodeURIComponent(row[0]));
          item.appendChild(link);
          var parts = [];
          for (var si = 0; si < EV.states.length; si += 1) {
            var st = EV.states[si];
            if (row[1][st] > 0) parts.push(row[1][st] + ' ' + label(st).toLowerCase());
          }
          item.appendChild(document.createTextNode(' · ' + parts.join(', ')));
          ul.appendChild(item);
        }
        sec.appendChild(ul);
      }
      if (list) {
        var ol = mk('ol');
        for (var i = 0; i < list.length; i += 1) {
          var e = list[i];
          var li = mk('li', 'evrow ev-' + e.state);
          var head = mk('div', 'ehead');
          var sq = mk('span', 'evsq');
          sq.setAttribute('aria-hidden', 'true');
          head.appendChild(sq);
          head.appendChild(mk('span', 'estate', label(e.state)));
          head.appendChild(mk('span', 'elabel', e.label));
          li.appendChild(head);
          if (e.scenario) li.appendChild(mk('p', 'escen', e.scenario));
          li.appendChild(mk('p', 'ereason', e.reason));
          if (e.tests && e.tests.length) li.appendChild(testList(e.tests));
          ol.appendChild(li);
        }
        sec.appendChild(ol);
      }
      if (atRequirement) {
        sec.appendChild(mk('p', 'ecount', 'Results cited at requirement level, supporting no single entry:'));
        sec.appendChild(testList(atRequirement));
      }
      host.appendChild(sec);
    },
  };
})();
`;
