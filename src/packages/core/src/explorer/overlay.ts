/**
 * The overlay switches of the Focus and Columns map bars. A page has one per optional layer it was
 * generated with (recorded test results, citations); at most one is on, and its state lives in the
 * address. An overlay adds marks and a legend, and never moves or relabels anything on a map.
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
  return `<div class="covctl">${controls.map((c) => c.legend).join('')}${buttons.join('')}</div>`;
}

export const overlayStyle = `
.covctl { margin-left: auto; display: flex; align-items: center; gap: 0.9rem; }
.covlegend { display: none; gap: 0.75rem; font-size: 0.74rem; color: var(--muted); }
.covbtn { display: inline-flex; align-items: center; gap: 0.45rem; font: inherit; font-size: 0.82rem; font-weight: 500; color: var(--ink); background: none; border: 1px solid var(--line); border-radius: 6px; padding: 0.22rem 0.6rem 0.22rem 0.45rem; cursor: pointer; }
.covbtn:hover { border-color: var(--line-strong); }
.covbtn .sw { position: relative; width: 22px; height: 12px; border-radius: 6px; background: var(--line-strong); }
.covbtn .sw::after { content: ''; position: absolute; top: 2px; left: 2px; width: 8px; height: 8px; border-radius: 2px; background: var(--bg); }
.covbtn[aria-pressed='true'] .sw { background: var(--accent); }
.covbtn[aria-pressed='true'] .sw::after { left: 12px; }
/* Narrow screens: the switch stays at the end of the bar, the legend takes a line of its own and
   the breadcrumb wraps instead of running under them. */
@media (max-width: 62rem) {
  .mapbar { flex-wrap: wrap; }
  .mapbar .trail, .mapbar .note { flex: 1 1 0; min-width: 0; }
  .mapbar .trail ol { flex-wrap: wrap; }
  .covctl { display: contents; }
  .covbtn { flex: none; margin-left: auto; }
  .covbtn + .covbtn { margin-left: 0; }
  .covlegend { order: 1; flex: 1 0 100%; flex-wrap: wrap; gap: 0.3rem 0.75rem; }
}
@media (max-width: 40rem) {
  .covbtn { min-height: 2.5rem; }
  /* Two switches leave no room beside the note, so it takes a line of its own. */
  .mapbar:has(.covbtn + .covbtn) .note { flex: 1 0 100%; }
}
`;
