/**
 * The overlay switches of the maps. A page has one per optional layer it was
 * generated with (recorded test results, citations); at most one is on, and its state lives in the
 * address. An overlay adds marks and a legend, and never moves or relabels anything on a map: the
 * legend has a line that is there while every overlay is off too, holding a hint.
 */
import { escapeHtml } from '../markdown.js';

export interface OverlayControl {
  /** Built by the layer; hidden while its overlay is off. */
  legend: string;
  attribute: string;
  label: string;
  title: string;
}

export function overlayControlsHtml(controls: OverlayControl[]): string {
  if (controls.length === 0) return '';
  const buttons = controls.map(
    (c) =>
      `<button type="button" class="covbtn" ${c.attribute} aria-pressed="false" title="${escapeHtml(c.title)}"><span class="sw" aria-hidden="true"></span>${escapeHtml(c.label)}</button>`,
  );
  const hint = `Turn on ${controls.map((c) => c.label).join(' or ')} to mark the map.`;
  return `<div class="covctl">${buttons.join('')}<span class="covrow"><span class="covhint">${escapeHtml(hint)}</span>${controls.map((c) => c.legend).join('')}</span></div>`;
}

/** The line above the Overview map: the counts by state, each a way into the Catalog, and the switches. */
export function summaryLineHtml(groups: string[], controls: string): string {
  return groups.length > 0 ? `<div class="mapbar ovsum">${groups.join('')}${controls}</div>` : '';
}

export const overlayStyle = `
.ovsum { flex-wrap: wrap; gap: 0.2rem 2rem; font-size: 0.82rem; }
.sumgroup { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.1rem 0.9rem; }
.sumgroup a { color: var(--text); text-decoration: none; white-space: nowrap; }
.sumgroup a:hover { text-decoration: underline; }
.sumgroup .sumname { font-weight: 600; color: var(--ink); }
/* The bar is as wide as the map, which the side panel narrows, so it cannot be laid out by the
   width of the window: the switches end the first line and the legend always has the second. */
.mapbar:has(.covctl) { flex-wrap: wrap; row-gap: 0.15rem; padding-bottom: 0.3rem; }
.mapbar:has(.covctl) .trail, .mapbar:has(.covctl) .note { flex: 1 1 0; min-width: 0; }
.covctl { display: contents; }
.covrow { order: 1; flex: 1 0 100%; min-width: 0; display: flex; align-items: center; min-height: 1.2rem; font-size: 0.74rem; color: var(--muted); }
.covlegend { display: none; flex-wrap: wrap; gap: 0.1rem 0.9rem; }
.covlegend > span { white-space: nowrap; }
:root[data-coverage='on'] .covhint, :root[data-citations='on'] .covhint { display: none; }
.covbtn { flex: none; margin-left: auto; display: inline-flex; align-items: center; gap: 0.45rem; font: inherit; font-size: 0.82rem; font-weight: 500; color: var(--ink); background: none; border: 1px solid var(--line); border-radius: 6px; padding: 0.22rem 0.6rem 0.22rem 0.45rem; cursor: pointer; }
.covbtn + .covbtn { margin-left: 0; }
.covbtn:hover { border-color: var(--line-strong); }
.covbtn .sw { position: relative; width: 22px; height: 12px; border-radius: 6px; background: var(--line-strong); }
.covbtn .sw::after { content: ''; position: absolute; top: 2px; left: 2px; width: 8px; height: 8px; border-radius: 2px; background: var(--bg); }
.covbtn[aria-pressed='true'] .sw { background: var(--accent); }
.covbtn[aria-pressed='true'] .sw::after { left: 12px; }
/* Narrow screens: the breadcrumb wraps instead of running under the switches. */
@media (max-width: 62rem) {
  .mapbar .trail ol { flex-wrap: wrap; }
}
@media (max-width: 40rem) {
  .covbtn { min-height: 2.5rem; }
  /* The legend takes two lines here, so the row keeps room for both and the map never jumps. */
  .covrow { min-height: 2.6rem; }
  /* Two switches leave no room beside the note, so it takes a line of its own. */
  .mapbar:has(.covbtn + .covbtn) .note { flex: 1 0 100%; }
}
`;
