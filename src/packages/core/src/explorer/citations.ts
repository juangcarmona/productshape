/**
 * Citation coverage in the Product Explorer (FR-EXPLORER-CITATIONS).
 *
 * Everything here is emitted only when the Explorer is generated with citations. The data is the
 * same report `prodshape citations coverage` renders. The state describes the references to an
 * artifact, not the artifact, and no surface labels anything implemented, complete or proof. The
 * maps gain an overlay the reader turns on; the maps themselves do not change.
 */
import {
  citationStateLabels,
  citationStates,
  type CitationCoverageReport,
  type CitationCoverageState,
  type CitationStateCounts,
} from '../citation-coverage.js';
import { escapeHtml } from '../markdown.js';
import type { OverlayControl } from './overlay.js';

/** Short names for the map legend, where the full labels do not fit. */
const legendLabels: Record<CitationCoverageState, string> = {
  uncited: 'Not cited',
  outdated: 'Stale',
  documents: 'Documents only',
  mentioned: 'Mentioned in code or tests',
  code: 'Cited in code or tests',
};

/** The citations switch of the maps, with its legend. */
export function citationsControl(): OverlayControl {
  return {
    legend: `<span class="covlegend cilegend" aria-hidden="true">${[...citationStates]
      .reverse()
      .map((s) => `<span class="cikey ci-${s}"><i></i>${escapeHtml(legendLabels[s])}</span>`)
      .join('')}</span>`,
    attribute: 'data-citations-toggle',
    label: 'Citations',
    title:
      'Show on each artifact where it is cited. A missing citation does not show that behaviour is not implemented.',
  };
}

/** The citation counts of the Overview summary line, over every status the report covers. */
export function citationsSummaryHtml(report: CitationCoverageReport): string {
  const counts = [...citationStates]
    .reverse()
    .map((state) => ({
      state,
      count: report.statuses.reduce((sum, s) => sum + report.summary[s]!.total[state], 0),
    }))
    .filter(({ count }) => count > 0)
    .map(
      ({ state, count }) =>
        `<a href="#/artifacts?u=${state}" class="cikey ci-${state}"><i aria-hidden="true"></i><b>${count}</b> ${escapeHtml(legendLabels[state].toLowerCase())}</a>`,
    );
  return `<span class="sumgroup"><a class="sumname" href="#h-citations" title="${escapeHtml(report.statement)}">Citations</a>${counts.join('')}</span>`;
}

/** The data the page embeds. Artifacts are already in code-point order, so the bytes are stable. */
export function explorerCitationsJson(report: CitationCoverageReport): string {
  const artifacts: Record<string, unknown> = {};
  for (const a of report.artifacts)
    artifacts[a.id] = {
      state: a.state,
      citations: a.citations,
      mentions: a.mentions,
      ...(a.provenance ? { provenance: a.provenance } : {}),
    };
  return JSON.stringify({
    statement: report.statement,
    states: citationStates,
    labels: citationStateLabels,
    artifacts,
  }).replaceAll('<', '\\u003c');
}

/** The Overview block: counts by artifact status and state, each a way into the Catalog filter. */
export function citationsOverviewHtml(report: CitationCoverageReport): string {
  const row = (status: string, counts: CitationStateCounts) =>
    `<tr><th scope="row">${escapeHtml(status)}</th>${citationStates
      .map(
        (s) =>
          `<td class="n">${counts[s] > 0 ? `<a href="#/artifacts?s=${encodeURIComponent(status)}&amp;u=${s}">${counts[s]}</a>` : '0'}</td>`,
      )
      .join('')}</tr>`;
  return [
    '<h3 class="block" id="h-citations">Citations</h3>',
    `<p class="note">${escapeHtml(report.statement)}</p>`,
    `<p class="note">Covers these kinds: ${escapeHtml(report.kinds.join(', '))}.</p>`,
    ...report.notices.map((n) => `<p class="note">${escapeHtml(n)}</p>`),
    '<table class="grid" aria-labelledby="h-citations">',
    `<thead><tr><th scope="col">Status</th>${citationStates.map((s) => `<th scope="col" class="n">${escapeHtml(citationStateLabels[s])}</th>`).join('')}</tr></thead>`,
    '<tbody>',
    ...report.statuses.map((status) => row(status, report.summary[status]!.total)),
    '</tbody>',
    '</table>',
  ].join('\n');
}

export const citationsStyle = `
:root { --ci-code: #1d4f91; --ci-mentioned: #3d8fd1; --ci-documents: #8a7fa8; --ci-outdated: #9a6200; --ci-uncited: #16181d; }
@media (prefers-color-scheme: dark) {
  :root:not([data-appearance='light']) { --ci-code: #a9c9ff; --ci-mentioned: #4f8fd6; --ci-documents: #9c90bd; --ci-outdated: #f0b54a; --ci-uncited: #ffffff; }
}
:root[data-appearance='dark'] { --ci-code: #a9c9ff; --ci-mentioned: #4f8fd6; --ci-documents: #9c90bd; --ci-outdated: #f0b54a; --ci-uncited: #ffffff; }
.ci-code { --ci: var(--ci-code); }
.ci-mentioned { --ci: var(--ci-mentioned); }
.ci-documents { --ci: var(--ci-documents); }
.ci-outdated { --ci: var(--ci-outdated); }
.ci-uncited { --ci: var(--ci-uncited); }
:root[data-citations='on'] .cilegend { display: inline-flex; }
.cikey { display: inline-flex; align-items: center; gap: 0.25rem; }
.cikey i, .cit { display: block; width: 9px; height: 9px; border-radius: 50%; background: var(--ci); }
.fbox > .cit, .mchip > .cit { display: none; }
:root[data-citations='on'] .fbox > .cit { display: block; position: absolute; top: 7px; right: 8px; }
:root[data-citations='on'] .mchip > .cit { display: block; position: absolute; top: 9px; right: 7px; }
:root[data-citations='on'] .fbox > .bid { padding-right: 1.3rem; }
:root[data-citations='on'] #map-overview .mchip { padding-right: 20px; }
.citedby { margin-top: 1.8rem; border-top: 1px solid var(--line-strong); padding-top: 0.5rem; }
.citedby h4 { margin: 0 0 0.2rem; font-size: 0.85rem; }
.citedby p { margin: 0.2rem 0 0.5rem; font-size: 0.86rem; }
.citedby .note { color: var(--muted); font-size: 0.8rem; }
.citedby ul { list-style: none; margin: 0.2rem 0 0.4rem; padding: 0; font: 0.78rem/1.5 var(--mono); overflow-wrap: anywhere; }
`;

/** The client part. It builds everything with text nodes, so paths are never read as markup. */
export const citationsScript = String.raw`
(function () {
  'use strict';
  var dataEl = document.getElementById('explorer-citations');
  if (!dataEl) return;
  var CD = JSON.parse(dataEl.textContent || '{}');
  var of = function (id) {
    return Object.prototype.hasOwnProperty.call(CD.artifacts, id) ? CD.artifacts[id] : null;
  };
  var mk = function (tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = String(text);
    return node;
  };
  var list = function (rows, note) {
    var ul = mk('ul');
    for (var i = 0; i < rows.length; i += 1) ul.appendChild(mk('li', null, rows[i].file + note(rows[i])));
    return ul;
  };
  var ORIGIN = { tests: ' · test', code: ' · code', documents: '' };
  var on = false;
  var marked = [];
  /* Another overlay may describe the box, so only this one's description is ever removed. */
  var describe = function (box) {
    var said = box.querySelector('.cit-said');
    if (!said) return;
    if (on) box.setAttribute('aria-describedby', said.id);
    else if (box.getAttribute('aria-describedby') === said.id) box.removeAttribute('aria-describedby');
  };
  window.ProductExplorerCitations = {
    /* Called for every artifact a map places; the background marks of the Focus view carry none. */
    mark: function (box, id, mapName) {
      var a = of(id);
      if (!a || box.classList.contains('dot')) return;
      var mark = mk('span', 'cit ci-' + a.state);
      mark.setAttribute('aria-hidden', 'true');
      mark.title = 'Citations: ' + CD.labels[a.state];
      box.appendChild(mark);
      var said = mk('span', 'sr-only cit-said', mark.title);
      said.id = 'cit-' + mapName + '-' + id;
      box.appendChild(said);
      marked.push(box);
      describe(box);
    },
    /* Called whenever the page applies the reader's presentation choices. */
    overlay: function (value) {
      on = value;
      document.documentElement.setAttribute('data-citations', on ? 'on' : 'off');
      var toggles = document.querySelectorAll('[data-citations-toggle]');
      for (var t = 0; t < toggles.length; t += 1) toggles[t].setAttribute('aria-pressed', String(on));
      marked = marked.filter(function (box) { return box.isConnected; });
      marked.forEach(describe);
    },
    states: function () {
      return CD.states.slice();
    },
    /* The covered artifacts among these, by state. */
    tally: function (ids) {
      var out = {};
      for (var i = 0; i < ids.length; i += 1) {
        var a = of(ids[i]);
        if (a) out[a.state] = (out[a.state] || 0) + 1;
      }
      return out;
    },
    /* The covered artifacts in one state, of the shown ones. */
    count: function (state, shown) {
      return Object.keys(CD.artifacts).filter(function (id) {
        return CD.artifacts[id].state === state && shown(id);
      }).length;
    },
    valid: function (state) {
      return CD.states.indexOf(state) >= 0;
    },
    label: function (state) {
      return CD.labels[state] || state;
    },
    has: function (id, state) {
      var a = of(id);
      return Boolean(a && a.state === state);
    },
    section: function (host, artifact) {
      var a = of(artifact.id);
      if (!a) return;
      var sec = mk('section', 'citedby');
      sec.setAttribute('aria-label', 'Citations');
      sec.appendChild(mk('h4', null, 'Citations'));
      sec.appendChild(mk('p', null, CD.labels[a.state] + '.'));
      if (a.citations.length) {
        sec.appendChild(list(a.citations, function (c) { return ORIGIN[c.group] + (c.sidecar ? ' · in ' + c.sidecar.split('/').pop() : '') + (c.status === 'stale' ? ' · stale' : ''); }));
      }
      if (a.mentions.length) {
        sec.appendChild(mk('p', null, 'Files that mention its identifier:'));
        sec.appendChild(list(a.mentions, function (m) { return ORIGIN[m.group]; }));
      }
      if (a.provenance && a.provenance.source) {
        sec.appendChild(mk('p', null, 'Recovered from: ' + a.provenance.source));
      }
      sec.appendChild(mk('p', 'note', CD.statement));
      host.appendChild(sec);
    },
  };
})();
`;
