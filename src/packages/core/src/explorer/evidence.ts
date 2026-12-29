/**
 * Recorded test results in the Product Explorer (FR-EXPLORER-RECORDED-RESULTS, phase 1 of #344).
 *
 * Everything here is emitted only when the Explorer is generated with evidence. The data comes from
 * the same `CoverageReport` the `evidence coverage` command renders, so both surfaces agree. The
 * unit of status is the verification entry; Use Cases and bounded contexts get counts only. No
 * surface labels anything implemented, complete, done or proof, and the maps change only while the
 * reader has the overlay on.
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
import type { OverlayControl } from './overlay.js';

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

  // The requirements a Use Case counts, with their counts, so a map can count the shown ones only.
  const inUseCase: Record<string, [string, StateCounts][]> = {};
  for (const useCase of report.useCases)
    for (const requirement of useCase.requirements) {
      const states = emptyStates();
      for (const entry of report.entries)
        if (entry.artifact === requirement) states[entry.state] += 1;
      (inUseCase[useCase.artifact] ??= []).push([requirement, states]);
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
    inUseCase,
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

/** The order of the states in the bar, the legend and the summary line: the most urgent first. */
const coverageUrgency = ['failing', 'outdated', 'no-evidence', 'passing'] as const;

/** The coverage switch of the maps, with its legend; only with evidence. */
export function coverageControl(): OverlayControl {
  return {
    legend: `<span class="covlegend evlegend" aria-hidden="true">${coverageUrgency
      .map((s) => `<span class="evkey ev-${s}"><i></i>${escapeHtml(entryStateLabels[s])}</span>`)
      .join('')}</span>`,
    attribute: 'data-coverage-toggle',
    label: 'Coverage',
    title:
      'Show on each artifact how its verification entries divide between the states its recorded test results report. Recorded test results are not proof that behaviour is implemented.',
  };
}

/** The entry counts of the Overview summary line. */
export function evidenceSummaryHtml(report: CoverageReport): string {
  const total = totals(report);
  const counts = coverageUrgency
    .filter((state) => total.states[state] > 0)
    .map(
      (state) =>
        `<a href="#/artifacts?r=${state}" class="evkey ev-${state}"><i aria-hidden="true"></i><b>${total.states[state]}</b> ${escapeHtml(entryStateLabels[state].toLowerCase())}</a>`,
    );
  return `<span class="sumgroup"><a class="sumname" href="#h-recorded" title="${escapeHtml(report.statement)}">Test results</a>${counts.join('')}</span>`;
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
:root[data-coverage='on'] .evlegend { display: inline-flex; }
.evkey { display: inline-flex; align-items: center; gap: 0.25rem; }
.evkey i { display: block; width: 8px; height: 8px; border-radius: 2px; background: var(--ev); }
.fbox > .cov, .mchip > .cov { display: none; }
/* Always as wide as the box: a bar with an empty end would read as progress. */
:root[data-coverage='on'] .fbox > .cov, :root[data-coverage='on'] .mchip > .cov { display: flex; gap: 1px; position: absolute; left: 0; right: 0; bottom: 0; height: 5px; }
:root[data-coverage='on'] .mchip > .cov { height: 4px; }
.cov i { display: block; min-width: 4px; background: var(--ev); }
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
  var inUseCase = EV.inUseCase || {};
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

  /* The coverage overlay (FR-EXPLORER-RECORDED-RESULTS): one bar per artifact on the maps, divided by the states of its entries, the most urgent first. Counts, never a
     state, a score or a percentage. */
  var URGENCY = ['failing', 'outdated', 'no-evidence', 'passing'];
  var coverageOn = false;
  var marked = [];
  /** The counts of the shown artifacts a Use Case or a bounded context counts, and which they are. */
  var gather = function (rows, shown) {
    var c = { entries: 0, ids: [], states: { passing: 0, failing: 0, outdated: 0, 'no-evidence': 0 } };
    for (var i = 0; i < rows.length; i += 1) {
      if (!shown(rows[i][0])) continue;
      c.ids.push(rows[i][0]);
      for (var s = 0; s < EV.states.length; s += 1) {
        c.states[EV.states[s]] += rows[i][1][EV.states[s]] || 0;
        c.entries += rows[i][1][EV.states[s]] || 0;
      }
    }
    return c;
  };
  var countsFor = function (id, shown) {
    var list = entries[id];
    if (list && list.length) {
      var c = { entries: list.length, states: { passing: 0, failing: 0, outdated: 0, 'no-evidence': 0 } };
      for (var i = 0; i < list.length; i += 1) c.states[list[i].state] += 1;
      return c;
    }
    var c2 = gather(inUseCase[id] || inContext[id] || [], shown);
    return c2.entries > 0 ? c2 : null;
  };
  var describe = function (box) {
    var said = box.querySelector('.cov-said');
    if (coverageOn && said) box.setAttribute('aria-describedby', said.id);
    else box.removeAttribute('aria-describedby');
  };
  window.ProductExplorerEvidence = {
    /* Called for every artifact a map places; the background marks of the Focus view carry none. */
    mark: function (box, id, mapName, shown) {
      if (box.classList.contains('dot')) return;
      var c = countsFor(id, shown);
      if (!c) return;
      var mark = mk('span', 'cov');
      mark.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < URGENCY.length; i += 1) {
        if (!c.states[URGENCY[i]]) continue;
        var part = mk('i', 'ev-' + URGENCY[i]);
        part.style.flexGrow = String(c.states[URGENCY[i]]);
        mark.appendChild(part);
      }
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
    urgency: function () {
      return URGENCY.slice();
    },
    /* The entries in one state, of the shown artifacts. */
    count: function (state, shown) {
      var n = 0;
      for (var id in entries) {
        if (!shown(id)) continue;
        for (var i = 0; i < entries[id].length; i += 1) if (entries[id][i].state === state) n += 1;
      }
      return n;
    },
    /* The shown artifacts whose entries count for a bounded context, and those entries by state. */
    inContext: function (id, shown) {
      return gather(inContext[id] || [], shown);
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
