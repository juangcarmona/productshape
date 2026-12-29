import { darkBlock, kindClasses, lightBlock, statusClasses } from './theme.js';

/**
 * A precise, calm engineering instrument in two appearances: system sans-serif, monospaced
 * identifiers, thin borders, deliberate alignment, low-radius controls, compact density. No
 * gradients, no decorative illustration, no hero typography, no rounded-card dashboard treatment;
 * elevation only marks the transient overlays (the search dialog and a projection's member list).
 */
export const style = `
:root {
${lightBlock}
  --sans: system-ui, -apple-system, 'Segoe UI', Roboto, Ubuntu, Cantarell, 'Helvetica Neue', Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, 'SF Mono', 'Cascadia Mono', Consolas, 'Liberation Mono', Menlo, monospace;
  --master-w: 18.5rem;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-appearance='light']) {
${darkBlock}
    color-scheme: dark;
  }
}
:root[data-appearance='dark'] {
${darkBlock}
  color-scheme: dark;
}
${kindClasses}
${statusClasses}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
html, body { height: 100%; }
body {
  margin: 0; display: flex; flex-direction: column; overflow: hidden;
  font: 14px/1.5 var(--sans); color: var(--text); background: var(--bg);
  -webkit-text-size-adjust: 100%;
}
h1, h2, h3, h4, h5, h6 { color: var(--ink); line-height: 1.3; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
button { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
[tabindex='-1']:focus:not(:focus-visible) { outline: none; }
code, kbd, samp, pre, .mono { font-family: var(--mono); }
kbd {
  font-size: 0.72rem; border: 1px solid var(--line-strong); border-bottom-width: 2px;
  border-radius: 3px; padding: 0 0.3rem; color: var(--muted); background: var(--bg);
}
.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
.skip {
  position: absolute; left: -9999px; top: 0; z-index: 30;
  background: var(--bg); color: var(--accent); padding: 0.5rem 0.75rem; border: 1px solid var(--accent);
}
.skip:focus { left: 0.5rem; top: 0.5rem; }
.sprite { position: absolute; width: 0; height: 0; overflow: hidden; }
.ic {
  width: 1rem; height: 1rem; flex: none; vertical-align: -0.18em;
  fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round;
}

header.site {
  flex: none; display: flex; align-items: center; gap: 0.9rem;
  height: 2.9rem; padding: 0 0.9rem; border-bottom: 1px solid var(--line-strong); background: var(--bg);
}
header.site h1 {
  max-width: min(30vw, 22rem); margin: 0; overflow: hidden; text-overflow: ellipsis;
  font-size: 0.98rem; font-weight: 400; letter-spacing: -0.005em; white-space: nowrap;
}
.revshort {
  font-family: var(--mono); font-size: 0.74rem; color: var(--muted);
  border: 1px solid var(--line); border-radius: 3px; padding: 0.05rem 0.4rem; white-space: nowrap;
}
nav.views { display: flex; align-self: stretch; }
nav.views a {
  display: flex; align-items: center; padding: 0 0.75rem; color: var(--muted);
  font-size: 0.86rem; font-weight: 500; border-bottom: 2px solid transparent;
}
nav.views a:hover { color: var(--ink); text-decoration: none; }
nav.views a[aria-current='page'] { color: var(--ink); border-bottom-color: var(--accent); }
header.site .spacer { flex: 1; }
.findbtn {
  display: flex; align-items: center; gap: 0.5rem; min-width: 15rem; height: 1.95rem;
  padding: 0 0.45rem 0 0.6rem; border: 1px solid var(--line-strong); border-radius: 4px;
  background: var(--panel); color: var(--muted); cursor: pointer;
}
.findbtn:hover { border-color: var(--accent); color: var(--text); }
.findbtn .lbl { flex: 1; text-align: left; }
.seg { display: inline-flex; border: 1px solid var(--line-strong); border-radius: 4px; overflow: hidden; }
.seg button {
  border: 0; background: transparent; padding: 0.28rem 0.45rem; cursor: pointer;
  color: var(--muted); display: flex; align-items: center;
}
.seg button + button { border-left: 1px solid var(--line-strong); }
.seg button[aria-pressed='true'] { background: var(--accent-soft); color: var(--accent); }
.iconbtn {
  border: 1px solid transparent; background: transparent; border-radius: 4px;
  padding: 0.25rem; cursor: pointer; color: var(--muted); display: inline-flex; align-items: center;
}
.iconbtn:hover { border-color: var(--line-strong); color: var(--ink); }
.menubtn { display: none; }
.tbtn {
  display: inline-flex; align-items: center; gap: 0.3rem; border: 1px solid var(--line-strong);
  background: var(--bg); color: var(--text); border-radius: 3px; padding: 0.15rem 0.5rem;
  font-size: 0.78rem; cursor: pointer;
}
.tbtn:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
.tbtn:disabled { opacity: 0.5; cursor: default; }

main { flex: 1 1 auto; min-height: 0; overflow: hidden; }
main > section { height: 100%; min-height: 0; }
#view-overview { overflow-y: auto; }
#view-focus:not([hidden]), #view-columns:not([hidden]) { display: flex; flex-direction: column; }
#view-artifacts:not([hidden]) { display: flex; flex-direction: column; }
h2.view { margin: 0 0 0.6rem; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
h3.block { margin: 1.5rem 0 0.55rem; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
.rev { font-family: var(--mono); color: var(--text); }
.note { color: var(--muted); font-size: 0.82rem; max-width: 72ch; }

.token {
  display: inline-flex; align-items: center; gap: 0.2rem; flex: none;
  font-family: var(--mono); font-size: 0.66rem; font-weight: 700; letter-spacing: 0.03em; line-height: 1.35;
  color: var(--kc, var(--muted));
  border: 1px solid currentColor;
  border: 1px solid color-mix(in srgb, var(--kc, var(--muted)) 45%, transparent);
  border-radius: 3px; padding: 0 0.28em; white-space: nowrap;
}
.token .ic { width: 0.78rem; height: 0.78rem; stroke-width: 1.8; }
.badge {
  font-size: 0.66rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;
  border-radius: 3px; padding: 0.05em 0.4em; white-space: nowrap;
}

/* ------------------------------------------------------------ overview */
.ovwrap {
  display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 0 2.4rem;
  padding: 1.2rem 1.6rem 3rem; max-width: 96rem;
}
.metrics { display: flex; flex-wrap: wrap; gap: 0 2rem; margin: 0 0 1rem; padding: 0.55rem 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.metrics dt { color: var(--muted); font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.06em; }
.metrics dd { margin: 0; font-size: 1.35rem; font-variant-numeric: tabular-nums; color: var(--ink); }
.ovwrap > * { min-width: 0; overflow-wrap: anywhere; }
ul.kinds { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 0 1.4rem; }
ul.kinds li { display: grid; grid-template-columns: auto minmax(0, 1fr) 4.5rem 2rem; align-items: center; gap: 0.5rem; padding: 0.3rem 0; border-bottom: 1px solid var(--line); }
ul.kinds .bar { height: 5px; background: var(--line); border-radius: 1px; overflow: hidden; }
ul.kinds .bar i { display: block; height: 100%; background: var(--kc, var(--muted)); }
ul.kinds .count { font-family: var(--mono); font-variant-numeric: tabular-nums; color: var(--muted); text-align: right; }
.entry { display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 0.8rem; }
.entry section { border: 1px solid var(--line); border-radius: 4px; padding: 0.6rem 0.75rem; }
.entry h4 { margin: 0 0 0.35rem; font-size: 0.82rem; display: flex; align-items: center; gap: 0.4rem; }
.entry .crit { font-weight: 400; color: var(--muted); font-size: 0.76rem; }
.entry ol, .entry ul { list-style: none; margin: 0; padding: 0; }
.entry li { display: flex; align-items: baseline; gap: 0.45rem; padding: 0.16rem 0; font-size: 0.86rem; }
.entry li .n { margin-left: auto; font: 0.74rem var(--mono); color: var(--muted); font-variant-numeric: tabular-nums; }
.entry ol.steps { padding-left: 1.1rem; margin-bottom: 0.3rem; }
.entry ol.steps li { font-size: 0.8rem; }
.entry ol.steps li .step { font: 0.72rem var(--mono); color: var(--muted); min-width: 1.2rem; }
ul.idlist { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.3rem 0.5rem; }
ul.idlist a { font-family: var(--mono); font-size: 0.8rem; border: 1px solid var(--line); border-radius: 3px; padding: 0.1rem 0.4rem; }
.ovcol > table.grid { display: block; max-width: 100%; overflow-x: auto; overflow-wrap: normal; }
.gridwrap { position: relative; overflow-x: auto; border: 1px solid var(--line); border-radius: 4px; }
table.kgrid { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
table.kgrid caption { caption-side: bottom; text-align: left; color: var(--muted); font-size: 0.78rem; padding: 0.4rem 0.6rem; }
table.kgrid th, table.kgrid td { border-bottom: 1px solid var(--line); padding: 0; text-align: center; }
table.kgrid thead th { padding: 0.35rem 0.15rem; vertical-align: bottom; }
table.kgrid thead th.corner { text-align: right; font-weight: 400; font-size: 0.7rem; color: var(--muted); padding-right: 0.5rem; }
table.kgrid tbody th { text-align: left; padding: 0.2rem 0.6rem 0.2rem 0.5rem; font-weight: 500; font-size: 0.82rem; white-space: nowrap; }
table.kgrid tbody th .token { margin-right: 0.35rem; }
table.kgrid td a {
  display: block; min-width: 2rem; line-height: 1.95rem; color: var(--ink); font: 0.8rem/1.95rem var(--mono);
  background: color-mix(in srgb, var(--accent) var(--p, 10%), transparent);
}
table.kgrid td a:hover { outline: 2px solid var(--accent); outline-offset: -2px; text-decoration: none; }
table.kgrid td.z { color: var(--muted); font: 0.8rem var(--mono); }
table.grid { border-collapse: collapse; font-size: 0.82rem; width: 100%; }
table.grid caption { text-align: left; color: var(--muted); font-size: 0.78rem; padding-bottom: 0.3rem; }
table.grid th, table.grid td { border: 1px solid var(--line); padding: 0.26rem 0.5rem; text-align: left; vertical-align: top; }
table.grid thead th { background: var(--panel); font-weight: 600; }
table.grid td.n, table.grid th.n { text-align: right; font-variant-numeric: tabular-nums; font-family: var(--mono); }
table.grid td.rel { font-family: var(--mono); font-size: 0.76rem; color: var(--muted); }

/* ------------------------------------------------------------ artifacts */
.md {
  flex: 1 1 auto; min-height: 0; display: grid;
  grid-template-columns: var(--master-w) minmax(0, 1fr);
}
body[data-master='rail'] .md { grid-template-columns: 3.4rem minmax(0, 1fr); }
.master {
  min-width: 0; min-height: 0; display: flex; flex-direction: column;
  border-right: 1px solid var(--line-strong); background: var(--panel);
}
.masterhead {
  flex: none; display: flex; align-items: center; gap: 0.5rem;
  height: 2.4rem; padding: 0 0.35rem 0 0.75rem; border-bottom: 1px solid var(--line);
}
.masterhead h3 { margin: 0; font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.07em; }
.masterhead .counts { margin: 0 auto 0 0; font: 0.74rem var(--mono); color: var(--muted); }
body[data-master='rail'] .masterhead { justify-content: center; padding: 0; }
body[data-master='rail'] .masterhead h3, body[data-master='rail'] .masterhead .counts,
body[data-master='rail'] .chips, body[data-master='rail'] .listwrap { display: none; }
.chips { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem; padding: 0.45rem 0.6rem; border-bottom: 1px solid var(--line); }
.chip {
  display: inline-flex; align-items: center; gap: 0.3rem; border: 1px solid var(--line-strong);
  background: var(--bg); border-radius: 3px; padding: 0.08rem 0.3rem 0.08rem 0.4rem; font-size: 0.76rem; cursor: pointer;
}
.chip:hover { border-color: var(--accent); }
.chip .x { color: var(--muted); display: inline-flex; }
.chips .clearall { border: 0; background: none; color: var(--accent); cursor: pointer; font-size: 0.76rem; padding: 0.1rem 0.2rem; }
.listwrap { flex: 1 1 auto; min-height: 0; overflow-y: auto; position: relative; }
.kgroup + .kgroup { border-top: 1px solid var(--line); }
.khead {
  position: sticky; top: 0; z-index: 1; width: 100%; display: flex; align-items: center; gap: 0.45rem;
  border: 0; background: var(--panel); padding: 0.42rem 0.6rem 0.42rem 0.45rem; cursor: pointer;
  text-align: left; color: var(--ink); font-weight: 600; font-size: 0.8rem;
}
.khead:hover { background: color-mix(in srgb, var(--panel) 82%, var(--line-strong)); }
.khead .chev { color: var(--muted); display: inline-flex; transition: transform 0.15s; }
.khead[aria-expanded='true'] .chev { transform: rotate(90deg); }
.khead .lbl { flex: 1; }
.khead .n { font: 500 0.74rem var(--mono); color: var(--muted); }
.khead.has-current { box-shadow: inset 3px 0 0 var(--accent); }
.khead .here { color: var(--accent); font-size: 0.7rem; }
.khead:not(.has-current) .here { display: none; }
.kgroup ul { list-style: none; margin: 0; padding: 0 0 0.35rem; }
#artifact-list a {
  display: block; padding: 0.3rem 0.6rem 0.3rem 2.05rem; color: var(--text); border-left: 3px solid transparent;
}
#artifact-list a:hover { background: var(--bg); text-decoration: none; }
#artifact-list a .name { display: block; line-height: 1.35; overflow-wrap: anywhere; }
#artifact-list a .aid { display: block; font: 0.7rem/1.4 var(--mono); color: var(--muted); }
#artifact-list a[aria-current='true'] { background: var(--accent-soft); border-left-color: var(--accent); color: var(--ink); font-weight: 600; }
#artifact-list .empty { padding: 0.8rem 0.75rem; color: var(--muted); font-size: 0.85rem; }
.rail { display: none; flex: 1 1 auto; flex-direction: column; align-items: center; gap: 0.1rem; padding: 0.35rem 0; overflow-y: auto; }
body[data-master='rail'] .rail { display: flex; }
.rail button {
  position: relative; width: 2.6rem; border: 0; background: transparent; border-radius: 4px;
  padding: 0.3rem 0 0.25rem; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 0.1rem;
  color: var(--kc, var(--muted));
}
.rail button:hover { background: var(--bg); }
.rail button .t { font: 700 0.6rem var(--mono); color: var(--muted); }
.rail button[aria-current='true'] { background: var(--accent-soft); }
.rail button[aria-current='true'] .t { color: var(--ink); text-decoration: underline; }
.rail button[aria-current='true']::before {
  content: ''; position: absolute; left: -0.4rem; top: 0.35rem; bottom: 0.35rem; width: 3px; background: var(--accent); border-radius: 0 2px 2px 0;
}
.master-credit {
  flex: none; display: flex; align-items: center; gap: 0.4rem;
  min-height: 2.2rem; padding: 0 0.7rem; border-top: 1px solid var(--line);
  color: var(--muted); font-size: 0.68rem;
}
.master-credit:hover { color: var(--accent); text-decoration: none; }
.master-credit .info {
  display: inline-grid; place-items: center; width: 0.9rem; height: 0.9rem;
  border: 1px solid currentColor; border-radius: 50%; font: 600 0.62rem/1 sans-serif;
}
body[data-master='rail'] .master-credit { justify-content: center; padding: 0; }
body[data-master='rail'] .master-credit .label { display: none; }

.detail { min-width: 0; min-height: 0; overflow-y: auto; overflow-wrap: anywhere; padding: 0.8rem 1.6rem 3rem; position: relative; }
.detail > * { max-width: 52rem; }
.detail .placeholder { color: var(--muted); }
.rbar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem;
  padding-bottom: 0.55rem; margin-bottom: 0.85rem; border-bottom: 1px solid var(--line);
  font-size: 0.8rem; color: var(--muted);
}
.rbar .backlink { margin: 0 auto 0 0; }
.rbar .pos { font-family: var(--mono); font-size: 0.74rem; padding: 0 0.3rem; }
.detail .idline { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
.detail .idline .aid { font-family: var(--mono); font-size: 0.84rem; color: var(--ink); }
.detail .idline .kindname { font-size: 0.78rem; color: var(--muted); }
.detail h3.artifact { margin: 0.3rem 0 0.85rem; font-size: 1.45rem; line-height: 1.25; letter-spacing: -0.012em; text-wrap: balance; }
.detail dl.meta {
  display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 0.3rem 1rem; margin: 0 0 0.9rem;
  padding: 0.55rem 0.75rem; border: 1px solid var(--line); border-radius: 4px; background: var(--panel); font-size: 0.84rem;
}
.detail dl.meta dt { color: var(--muted); font-family: var(--mono); font-size: 0.76rem; line-height: 1.6rem; }
.detail dl.meta dd { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem; min-height: 1.6rem; }
a.ref {
  display: inline-flex; align-items: center; gap: 0.35rem; border: 1px solid var(--line-strong); border-radius: 3px;
  padding: 0.05rem 0.4rem 0.05rem 0.25rem; background: var(--bg); color: var(--text); font-size: 0.82rem;
}
a.ref:hover { border-color: var(--accent); text-decoration: none; }
a.ref .rid { font: 0.7rem var(--mono); color: var(--muted); }
.relsum { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem 0.9rem; margin: 0 0 1rem; font-size: 0.82rem; color: var(--muted); }
.relsum button { border: 0; background: none; padding: 0; color: var(--accent); font-weight: 600; cursor: pointer; }
.detail .body { font-size: 0.95rem; }
.detail .body > * { max-width: 72ch; }
.detail .body h4 { margin: 1.35rem 0 0.35rem; font-size: 1rem; }
.detail .body h4:first-child { margin-top: 0.2rem; }
.detail .body h5 { margin: 1.1rem 0 0.3rem; font-size: 0.9rem; }
.detail .body h6 { margin: 1rem 0 0.3rem; font-size: 0.85rem; }
.detail .body p, .detail .body ul, .detail .body ol { margin: 0.5rem 0; }
.detail .body pre { background: var(--panel); border: 1px solid var(--line); padding: 0.5rem 0.7rem; overflow-x: auto; font-size: 0.82rem; }
.detail .body code { font-size: 0.88em; background: var(--panel); border: 1px solid var(--line); border-radius: 3px; padding: 0 0.25em; }
.detail .body pre code { background: none; border: 0; padding: 0; }
a.idlink { font-family: var(--mono); font-size: 0.9em; border-bottom: 1px dotted currentColor; }
a.idlink:hover { text-decoration: none; border-bottom-style: solid; }
.rels { margin-top: 1.8rem; border-top: 1px solid var(--line-strong); padding-top: 0.5rem; }
.rels h4.relhead { margin: 0 0 0.2rem; font-size: 0.85rem; }
.rels h5 { margin: 1rem 0 0.4rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); display: flex; gap: 0.4rem; }
.rels h5 .total { font-family: var(--mono); }
.rels ul { list-style: none; margin: 0; padding: 0; font-size: 0.86rem; }
.rels li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.4rem; padding: 0.2rem 0; border-bottom: 1px solid var(--line); }
.rels li:last-child { border-bottom: none; }
.rels .dir { font-family: var(--mono); font-size: 0.78rem; color: var(--muted); flex: none; }
.rels .aid { font-size: 0.74rem; color: var(--muted); }
.rels .none { color: var(--muted); font-size: 0.85rem; }
.glabel { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
.glabel .verb { color: var(--ink); font-weight: 600; }
.glabel .of { color: var(--muted); }
.glabel .gcount {
  margin-left: auto; font-family: var(--mono); font-size: 0.74rem; font-variant-numeric: tabular-nums;
  border: 1px solid var(--line-strong); border-radius: 3px; padding: 0 0.35em; flex: none; color: var(--muted);
}
details.relgroup, .relsolo { border: 1px solid var(--line); border-radius: 4px; margin: 0.35rem 0; background: var(--bg); }
details.relgroup > summary { cursor: pointer; padding: 0.35rem 0.6rem; font-size: 0.82rem; list-style: none; display: flex; align-items: center; gap: 0.45rem; }
details.relgroup > summary::-webkit-details-marker { display: none; }
details.relgroup > summary::before { content: '\\25B8'; color: var(--muted); font-size: 0.7rem; transition: transform 0.15s; }
details.relgroup[open] > summary::before { transform: rotate(90deg); }
details.relgroup > summary > .glabel { flex: 1; min-width: 0; }
details.relgroup[open] > summary { border-bottom: 1px solid var(--line); }
.relsolo > p.glabel { margin: 0; padding: 0.35rem 0.6rem; font-size: 0.82rem; border-bottom: 1px solid var(--line); }
ul.members { padding: 0.1rem 0.6rem 0.3rem; }
.panel ul.members li a { flex: 1 1 60%; min-width: 0; }
details.relgroup.hl, .relsolo.hl { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.unknown { border: 1px solid var(--line-strong); border-left: 3px solid var(--muted); padding: 0.7rem 0.9rem; max-width: 60rem; }
.unknown .aid { font-family: var(--mono); }

/* ------------------------------------------------------------ maps */
.mapbar { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem 1rem; min-height: 2.6rem; padding: 0.35rem 1.2rem; border-bottom: 1px solid var(--line); }
.mapbar h2.view { margin: 0; }
.mapbar .note { margin: 0; }
.trail ol { list-style: none; display: flex; flex-wrap: wrap; align-items: center; gap: 0.2rem; margin: 0; padding: 0; font-size: 0.8rem; }
.trail li + li::before { content: '›'; color: var(--muted); margin-right: 0.2rem; }
.trail [aria-current] { color: var(--ink); font-weight: 600; }
.mapbox { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; background: var(--panel); border-bottom: 1px solid var(--line); }
#view-overview .mapbox { flex: none; height: max(24rem, calc(100vh - 9.6rem)); }
.mapview { position: absolute; inset: 0; overflow: hidden; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
.mapview[data-dragging] { cursor: grabbing; }
.mapview:focus-visible { outline: 2px solid var(--accent); outline-offset: -3px; }
.maphint {
  position: absolute; left: 0.7rem; top: 0.5rem; z-index: 2; margin: 0; max-width: calc(100% - 12rem);
  padding: 0.1rem 0.4rem; font-size: 0.72rem; color: var(--muted); background: var(--panel); pointer-events: none;
}
.mapctl { position: absolute; right: 0.7rem; top: 0.5rem; z-index: 3; display: flex; gap: 0.25rem; }
.mapctl .tbtn { min-width: 1.9rem; justify-content: center; }
.plane { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
svg.edges { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
svg.edges path { fill: none; stroke: var(--kc, var(--edge)); stroke-width: 1.3; opacity: 0.34; }
.mapview[data-attending] svg.edges path { opacity: 0.07; }
.mapview[data-attending] svg.edges path.lit, #map-overview svg.edges path.lit {
  opacity: 1; stroke-width: 2.4; filter: drop-shadow(0 0 var(--glow-line) var(--kc, var(--edge)));
}
.tile { position: absolute; border: 1px dashed var(--line-strong); border-radius: 4px; }
.tile-h {
  position: absolute; left: 10px; top: 6px; right: 10px; display: flex; align-items: center; gap: 0.4rem;
  font-size: 12.5px; font-weight: 600; color: var(--ink); white-space: nowrap; overflow: hidden;
}
.tile-h .n, .colhead .n { font-family: var(--mono); font-weight: 500; color: var(--muted); }
.ctx {
  position: absolute; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: 10.5px; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted);
}
.colhead { position: absolute; display: flex; align-items: center; gap: 0.45rem; font-size: 14px; font-weight: 600; color: var(--ink); white-space: nowrap; }
.mchip, .fbox, .dot { position: absolute; margin: 0; cursor: pointer; transition: opacity 0.15s, box-shadow 0.15s; }
.mchip {
  display: block; padding: 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left;
  font: 600 11px/22px var(--mono); color: var(--kc); background: var(--bg);
  border: 1px solid color-mix(in srgb, var(--kc) 55%, transparent); border-left: 4px solid var(--kc); border-radius: 3px;
}
.fbox {
  display: grid; grid-template-columns: 20px minmax(0, 1fr); column-gap: 8px; align-content: center;
  padding: 4px 10px; overflow: hidden; text-align: left; color: var(--text); background: var(--bg);
  border: 1px solid color-mix(in srgb, var(--kc) 55%, transparent); border-left: 5px solid var(--kc); border-radius: 3px;
}
.fbox > .ic { grid-row: 1 / 4; width: 20px; height: 20px; color: var(--kc); }
.fbox .bid, .fbox .bkind { font: 700 12px/1.35 var(--mono); color: var(--kc); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fbox .bkind { font-family: var(--sans); font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; font-size: 10.5px; }
.fbox .bt { font-size: 12.5px; line-height: 1.3; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fbox .rel { font: 11px/1.35 var(--mono); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 2.4rem; }
.fbox .more { position: absolute; right: 8px; bottom: 4px; font: 600 11px var(--mono); color: var(--accent); }
.fbox.centre { cursor: pointer; border-width: 2px; border-left-width: 6px; border-color: var(--kc); }
.fbox.centre .bid { font-size: 14px; }
.fbox.centre .bt { font-size: 15px; font-weight: 600; white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.fgroup {
  position: absolute; display: flex; align-items: center; gap: 0.4rem; padding: 0 8px; text-align: left; cursor: pointer;
  font-size: 12px; font-weight: 600; color: var(--ink); background: var(--panel); border: 1px dashed var(--line-strong); border-radius: 3px;
}
.fgroup .chev { display: inline-flex; color: var(--muted); transition: transform 0.15s; }
.fgroup[aria-expanded='true'] .chev { transform: rotate(90deg); }
.fgroup[aria-expanded='false'] { border-style: solid; background: var(--bg); }
.fgroup .lbl { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.fgroup .n { margin-left: auto; font-family: var(--mono); color: var(--muted); }
.dot {
  padding: 0; border-radius: 2px; opacity: 0.5;
  background: color-mix(in srgb, var(--kc) 30%, var(--panel)); border: 1px solid var(--kc);
}
.dot:hover, .dot:focus-visible { opacity: 1; }
/* The neon highlight: the attended artifact, its neighbours and their lines glow in their kind
   colour, everything else dims. The glow is tuned per appearance; the heavier border and the
   dimming carry the same state without colour. */
.mchip.lit, .fbox.lit, .dot.lit, .fbox.centre {
  border-color: var(--kc); opacity: 1;
  box-shadow: 0 0 0 1px var(--kc), 0 0 10px color-mix(in srgb, var(--kc) var(--glow-near), transparent), 0 0 26px color-mix(in srgb, var(--kc) var(--glow-far), transparent);
}
.mchip.lit { border-width: 2px 2px 2px 4px; line-height: 20px; }
.mapview[data-attending] .mchip:not(.lit), .mapview[data-attending] .fbox:not(.lit):not(.centre), .mapview[data-attending] .dot:not(.lit) { opacity: var(--dim); }
.mchip.sel, .fbox.sel { outline: 2px solid var(--ink); outline-offset: 2px; }
.mchip:focus-visible, .fbox:focus-visible, .fgroup:focus-visible, .dot:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.lensbtn {
  display: inline-flex; align-items: center; gap: 0.35rem; height: 1.95rem; padding: 0 0.55rem;
  border: 1px solid var(--line-strong); border-radius: 4px; background: var(--bg); color: var(--muted); cursor: pointer; font-size: 0.82rem;
}
.lensbtn:hover { border-color: var(--accent); color: var(--text); }
.lensbtn[aria-pressed='true'] { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); font-weight: 600; }
.mcard {
  position: fixed; left: 1rem; bottom: 1rem; z-index: 8; width: min(31rem, calc(100vw - 2rem)); max-height: min(60vh, 34rem);
  overflow-y: auto; overflow-wrap: anywhere; padding: 0.65rem 0.9rem 0.75rem; font-size: 0.84rem;
  background: var(--raise); border: 1px solid var(--line-strong); border-top: 3px solid var(--kc, var(--accent)); border-radius: 4px; box-shadow: var(--shadow);
}
.mcard[data-passive] { pointer-events: none; }
.mcard .cardfold {
  display: none; position: sticky; float: right; top: 0; margin: -0.2rem -2.6rem 0 0; width: 2.4rem; height: 2.4rem;
  justify-content: center; align-items: center; background: var(--raise);
}
.mcard .cardfold .ic { transform: rotate(90deg); }
.mcard[data-folded] .cardfold .ic { transform: rotate(-90deg); }
.mcard .idline { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; }
.mcard .aid { font: 0.8rem var(--mono); color: var(--ink); }
.mcard h3.ctitle { margin: 0.25rem 0 0.35rem; font-size: 1.02rem; line-height: 1.3; }
.mcard .ckind { font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--kc, var(--muted)); }
.mcard .cnote { color: var(--muted); }
.mcard p { margin: 0.2rem 0; }
.mcard .cfoot { margin-top: 0.5rem; padding-top: 0.4rem; border-top: 1px solid var(--line); }
.mcard .csec { margin-top: 0.55rem; }
.mcard .csec h4 { margin: 0 0 0.15rem; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); }
.mcard .csec ul { list-style: none; margin: 0; padding: 0; }
.mcard .csec li { padding: 0.1rem 0; }
.mcard .cquote { margin: 0.1rem 0 0.2rem; padding-left: 0.6rem; border-left: 2px solid var(--line-strong); color: var(--text); }
.mcard .none { color: var(--muted); font-style: italic; }
.mcard dl.gwt { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 0 0.5rem; margin: 0.1rem 0 0.25rem 0.6rem; }
.mcard dl.gwt dt { font-weight: 600; color: var(--muted); }
.mcard dl.gwt dd { margin: 0; }

/* ------------------------------------------------------------ dialogs */
.dlg {
  position: fixed; inset: 0; z-index: 20; background: var(--scrim);
  display: flex; align-items: flex-start; justify-content: center; padding: 9vh 1rem 1rem;
}
.dlgbox {
  width: min(44rem, 100%); max-height: 78vh; display: flex; flex-direction: column;
  background: var(--raise); border: 1px solid var(--line-strong); border-radius: 6px; box-shadow: var(--shadow); overflow: hidden;
}
.dlghead { display: flex; align-items: center; gap: 0.6rem; padding: 0 0.6rem 0 0.9rem; border-bottom: 1px solid var(--line); }
.dlghead h2 { margin: 0; font-size: 0.9rem; flex: 1; padding: 0.7rem 0; }
.pin { display: flex; align-items: center; gap: 0.6rem; padding: 0 0.6rem 0 0.9rem; border-bottom: 1px solid var(--line); color: var(--muted); }
.pin input { flex: 1; height: 3rem; border: 0; outline: 0; background: transparent; font: inherit; font-size: 1rem; color: var(--ink); }
.pchips { display: grid; gap: 0.35rem; padding: 0.5rem 0.9rem; border-bottom: 1px solid var(--line); }
.pchips .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem; }
.pchips .row > span { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); min-width: 3.6rem; }
.fchip {
  display: inline-flex; align-items: center; gap: 0.3rem; border: 1px solid var(--line-strong); background: var(--bg);
  color: var(--text); border-radius: 3px; padding: 0.08rem 0.4rem 0.08rem 0.3rem; cursor: pointer; font-size: 0.76rem;
}
.fchip[aria-pressed='true'] { border-color: var(--accent); background: var(--accent-soft); color: var(--ink); }
.qstatus { margin: 0; padding: 0.4rem 0.9rem 0.1rem; font-size: 0.74rem; color: var(--muted); min-height: 1.4rem; }
ul.results { list-style: none; margin: 0; padding: 0 0 0.3rem; overflow-y: auto; flex: 1 1 auto; min-height: 0; }
ul.results li { padding: 0.35rem 0.9rem; border-left: 3px solid transparent; }
ul.results li[data-active='true'] { background: var(--accent-soft); border-left-color: var(--accent); }
ul.results li.empty { color: var(--muted); font-size: 0.85rem; }
ul.results .hithead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.4rem; }
ul.results .hithead a { color: var(--ink); font-weight: 550; }
ul.results .hithead .aid { margin-left: auto; font-size: 0.74rem; color: var(--muted); }
ul.results .snippet { display: block; margin-top: 0.1rem; font-size: 0.78rem; color: var(--muted); overflow-wrap: anywhere; }
.dlgfoot { display: flex; flex-wrap: wrap; gap: 0.9rem; padding: 0.4rem 0.9rem; border-top: 1px solid var(--line); font-size: 0.74rem; color: var(--muted); background: var(--panel); }
dl.keys { display: grid; grid-template-columns: max-content 1fr; gap: 0.5rem 1rem; margin: 0; padding: 0.9rem; font-size: 0.86rem; }
dl.keys dt { text-align: right; }
dl.keys dd { margin: 0; }
.toast {
  position: fixed; left: 50%; bottom: 1.4rem; transform: translateX(-50%); z-index: 40; margin: 0;
  background: var(--ink); color: var(--bg); padding: 0.4rem 0.75rem; border-radius: 4px; font-size: 0.8rem;
  opacity: 0; pointer-events: none; transition: opacity 0.18s;
}
.toast[data-on] { opacity: 1; }

@media (max-width: 76rem) {
  .findbtn { min-width: 0; }
  .lensbtn .lbl { display: none; }
  .findbtn .lbl, .findbtn kbd { display: none; }
}
@media (max-width: 70rem) {
  .ovwrap { grid-template-columns: minmax(0, 1fr); padding: 1rem; }
}
@media (max-width: 62rem) {
  .md, body[data-master='rail'] .md { grid-template-columns: minmax(0, 1fr); }
  .master { border-right: none; }
  .rail, #master-toggle, .revshort, .master-credit { display: none; }
  body[data-master='rail'] .masterhead { justify-content: flex-start; padding: 0 0.35rem 0 0.75rem; }
  body[data-master='rail'] .masterhead h3, body[data-master='rail'] .masterhead .counts { display: block; }
  body[data-master='rail'] .listwrap { display: block; }
  body[data-pane='detail'] .master, body[data-pane='master'] .detail { display: none; }
  .detail { padding: 0.8rem 1rem 3rem; }
  header.site { gap: 0.5rem; padding: 0 0.6rem; }
  nav.views a { padding: 0 0.5rem; }
  .detail dl.meta { grid-template-columns: minmax(0, 1fr); gap: 0.1rem; }
  .detail dl.meta dt { line-height: 1.4rem; }
  .detail dl.meta dd { margin-bottom: 0.35rem; }
  a.ref { max-width: 100%; flex-wrap: wrap; }
}
/* A phone. The header keeps the title, search and one menu button; the views and display
   options open beneath it on request. Text and controls grow to a size read and touched
   comfortably; the maps keep their own pixel scale. */
@media (max-width: 40rem) {
  html { font-size: 17px; }
  body { font-size: 15px; }
  header.site {
    display: grid; grid-template-columns: minmax(0, 1fr) auto auto;
    height: auto; padding: 0.25rem 0.5rem; gap: 0 0.35rem;
  }
  header.site h1 {
    grid-column: 1; grid-row: 1; min-width: 0; max-width: none; margin: 0; overflow: hidden;
    font-size: 1rem; text-overflow: ellipsis;
  }
  header.site .spacer, header.site .revshort, #keys-open { display: none; }
  header.site .findbtn, header.site .menubtn {
    grid-row: 1; width: 2.6rem; height: 2.6rem; min-width: 0; padding: 0; justify-content: center;
  }
  header.site .findbtn { grid-column: 2; }
  header.site .menubtn { grid-column: 3; display: inline-flex; border-color: var(--line-strong); }
  header.site .findbtn .ic, header.site .menubtn .ic { width: 1.15rem; height: 1.15rem; }
  header.site nav.views, header.site .lensbtn, header.site .seg { display: none; }
  body[data-menu='open'] header.site nav.views {
    display: flex; flex-direction: column; grid-column: 1 / -1; grid-row: 2;
    margin-top: 0.25rem; padding-top: 0.25rem; border-top: 1px solid var(--line);
  }
  body[data-menu='open'] header.site nav.views a {
    min-height: 2.6rem; padding: 0 0.6rem; font-size: 1rem;
    border-bottom: 0; border-left: 3px solid transparent;
  }
  body[data-menu='open'] header.site nav.views a[aria-current='page'] { border-left-color: var(--accent); background: var(--accent-soft); }
  body[data-menu='open'] header.site .lensbtn,
  body[data-menu='open'] header.site .seg { display: inline-flex; grid-row: 3; margin: 0.35rem 0 0.3rem; }
  body[data-menu='open'] header.site .lensbtn { grid-column: 1 / -1; justify-self: start; height: 2.6rem; font-size: 0.9rem; }
  body[data-menu='open'] header.site .lensbtn .lbl { display: inline; }
  body[data-menu='open'] header.site .seg { grid-column: 1 / -1; justify-self: end; }
  header.site .seg button { min-width: 2.6rem; min-height: 2.6rem; justify-content: center; }
  .tbtn { min-height: 2.5rem; padding: 0.2rem 0.65rem; font-size: 0.82rem; }
  .rbar .backlink { display: inline-flex; align-items: center; min-height: 2.5rem; }
  .maphint { display: none; }
  .mapctl .tbtn { min-width: 2.6rem; }
  .mcard { left: 0.5rem; right: 0.5rem; bottom: 0.5rem; width: auto; max-height: 40vh; padding: 0.55rem 0.8rem 0.65rem; }
  #mcard { padding-right: 2.9rem; }
  .mcard .cardfold { display: inline-flex; }
  /* The Reader's bar stays in reach while the artifact scrolls; its tools become icons. */
  .detail { padding-top: 0; }
  .rbar {
    position: sticky; top: 0; z-index: 4; margin: 0 -1rem 0.85rem; padding: 0.45rem 1rem;
    background: var(--bg);
  }
  .rbar .tbtn { min-width: 2.6rem; justify-content: center; }
  .rbar .tbtn .lbl { display: none; }
  /* Boxes name an artifact by its title; the kind is on the token or icon beside it, and the
     identifier stays in the accessible name, the summary card and the Reader's own heading. */
  a.ref .rid, .fbox:not(.centre) .bid { display: none; }
  .fbox:not(.centre) .bt { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .mcard[data-folded] { max-height: none; }
  .mcard[data-folded] > :not(.idline):not(.chead):not(.ctitle):not(.cardfold) { display: none; }
  .mcard[data-folded] h3.ctitle { margin-bottom: 0; }
}

/* ============================================================ proposal */
kbd, .tbtn, .seg, .findbtn, .lensbtn, .iconbtn, .mchip, .fbox, .fgroup, .tile, .gridwrap, .entry section, a.ref, .detail dl.meta { border-radius: 6px; }
.token, .revshort, .badge, .chip, .fchip { border-radius: 4px; }
h2.view, h3.block, .masterhead h3, .rels h5, .metrics dt, .badge, .ctx, .mcard .ckind, .mcard .csec h4 { text-transform: none; letter-spacing: 0; }
h3.block { font-size: 0.95rem; font-weight: 600; color: var(--ink); }
.masterhead h3 { font-size: 0.86rem; }
.rels h5 { font-size: 0.8rem; }
.badge { font-size: 0.74rem; }
.badge::first-letter { text-transform: uppercase; }
nav.views a { gap: 0.4rem; }
nav.views a .ic { color: var(--muted); }
.pill { font: 500 0.74rem/1.25rem var(--sans); padding: 0 0.4rem; border-radius: 1rem; background: color-mix(in srgb, var(--muted) 16%, transparent); color: var(--text); font-variant-numeric: tabular-nums; }
#h-overview, #h-focus, #h-columns { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.tile { border: 1px solid var(--line); background: var(--bg); }
.tile-h { right: auto; max-width: calc(100% - 20px); font-size: 14px; top: 8px; padding-right: 6px; background: var(--bg); }
.ctx { font-size: 12px; width: auto; padding-right: 6px; background: var(--bg); }
/* Lines run over the panels and under everything that is read. */
svg.edges { z-index: 1; }
.tile-h, .ctx, .mchip, .fbox, .fgroup, .colhead { z-index: 2; }
.fgroup { border-style: solid; border-color: transparent; background: transparent; font-size: 12.5px; padding: 0 2px; }
.fgroup .lbl { white-space: nowrap; }
.dot { opacity: 0.28; }
#map-columns svg.edges path { opacity: 0.2; }
#map-columns[data-attending] svg.edges path { opacity: 0.05; }
#map-columns[data-attending] svg.edges path.lit { opacity: 1; }
.fbox .bt { font-size: 13px; }
.fbox .bid, .fbox .rel { font-size: 12px; }
@media (min-width: 40.01rem) {
  .mchip { font-size: 12px; line-height: 28px; padding: 0 8px; }
  .mchip.lit { line-height: 26px; padding: 0 7px 0 8px; }
  header.site { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto auto auto auto; height: auto; padding: 0 1rem; gap: 0 0.6rem; background: var(--panel); border-bottom-color: var(--line); }
  header.site h1 { font-weight: 600; line-height: 3rem; }
  header.site > * { grid-row: 1; align-self: center; }
  header.site .spacer { grid-column: 3; }
  header.site .findbtn { background: var(--bg); }
  header.site nav.views { grid-row: 2; grid-column: 1 / -1; align-self: stretch; height: 2.5rem; margin-left: -0.5rem; }
  nav.views a { padding: 0 0.75rem; font-weight: 400; color: var(--text); }
  nav.views a[aria-current='page'] { font-weight: 600; }
  #view-overview .mapbox { height: 40rem; }
  .mapbar { min-height: 2.3rem; padding: 0.2rem 1.5rem; }
  /* One reserved strip carries the hint, the attended artifact and the zoom controls, so the
     summary never covers a lit neighbour. */
  body:has(.mapview) main { position: relative; }
  #view-overview { padding-bottom: 2.9rem; }
  #view-focus, #view-columns { padding-bottom: 2.9rem; }
  .maphint, .mapctl { position: fixed; top: auto; bottom: 0; height: 2.9rem; z-index: 9; display: flex; align-items: center; }
  .maphint { left: 0; right: 0; max-width: none; padding: 0 1.5rem; font-size: 0.8rem; border-top: 1px solid var(--line-strong); background: var(--bg); }
  .mapctl { right: 1rem; z-index: 12; }
  .mapctl .tbtn { height: 1.9rem; }
  body #mcard {
    left: 0; right: 0; bottom: 0; width: auto; height: 2.9rem; max-height: none; overflow: hidden; z-index: 10;
    display: flex; align-items: center; gap: 0.7rem; padding: 0 11rem 0 1.5rem;
    border: 0; border-top: 1px solid var(--line-strong); border-radius: 0; box-shadow: none; background: var(--bg);
  }
  body #mcard[hidden] { display: none; }
  body #mcard::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--kc); }
  body #mcard .idline { flex: none; flex-wrap: nowrap; }
  body #mcard h3.ctitle { margin: 0; font-size: 0.92rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 6rem; }
  body #mcard p { margin: 0; padding: 0; border: 0; flex: none; font-size: 0.82rem; }
}
@media (min-width: 40.01rem) and (max-width: 62rem) { body #mcard .cnote { display: none; } }
/* The panel: one place for the selected artifact, beside every view, never over the drawing. */
body { --pw: 0px; }
.panel { min-width: 0; min-height: 0; overflow-y: auto; overflow-wrap: anywhere; background: var(--bg); border-left: 1px solid var(--line-strong); }
.lensbtn[aria-expanded='true'] { background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }
.pbar { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between; padding: 0.55rem 0.7rem 0.55rem 1.1rem; background: var(--bg); border-bottom: 1px solid var(--line); }
.pbar .seg button { font-size: 0.8rem; padding: 0.22rem 0.7rem; }
.pbar .seg button[aria-pressed='true'] { font-weight: 600; }
.pbody { padding: 0.9rem 1.1rem 2rem; font-size: 0.88rem; }
.panel .idline { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
.panel .ckind { color: var(--kc); font-weight: 600; font-size: 0.82rem; }
.panel .aid { font-size: 0.78rem; }
.panel h3.ptitle { margin: 0.35rem 0 0.6rem; font-size: 1.2rem; line-height: 1.28; text-wrap: balance; }
.panel .pacts { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0 0 0.9rem; }
.panel .pacts a:hover { text-decoration: none; }
.panel .cstate { margin: 0 0 1rem; font-size: 0.95rem; color: var(--ink); }
.panel .csec { padding: 0.75rem 0; border-top: 1px solid var(--line); }
.panel .csec h4 { margin: 0 0 0.35rem; font-size: 0.8rem; font-weight: 600; color: var(--muted); display: flex; align-items: center; justify-content: space-between; }
.panel .csec h4 .n { font: 500 0.74rem/1.2rem var(--sans); padding: 0 0.4rem; border-radius: 1rem; background: color-mix(in srgb, var(--muted) 16%, transparent); color: var(--text); }
.panel .csec p { margin: 0.15rem 0; }
.panel .csec ul { list-style: none; margin: 0; padding: 0; }
.panel .csec li { display: grid; grid-template-columns: 1rem minmax(0, 1fr); gap: 0.55rem; padding: 0.22rem 0; }
.panel .csec li > .ic { color: var(--kc); margin-top: 0.2rem; }
.panel .csec li a { font-weight: 500; }
.panel .cnote, .panel .none { color: var(--muted); }
.panel .csec li > .cquote, .panel .csec li .cquote { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.panel .csec .cquote { margin: 0.1rem 0 0.25rem; color: var(--text); font-size: 0.84rem; }
.panel dl.gwt { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 0.2rem 0.7rem; margin: 0.15rem 0; }
.panel dl.gwt dt { font-weight: 600; color: var(--muted); }
.panel dl.gwt dd { margin: 0; }
.panel dl.pmeta { margin: 0 0 0.9rem; }
.panel dl.pmeta dt { font: 0.76rem var(--mono); color: var(--muted); }
.panel dl.pmeta dd { margin: 0.1rem 0 0.55rem; }
.panel .rels { margin-top: 0; padding-top: 0; }
.panel summary { cursor: pointer; }
.cmore > summary { color: var(--accent); font-size: 0.82rem; padding: 0.2rem 0; }
.pfull { border-top: 1px solid var(--line); padding: 0.75rem 0; }
.pfull > summary { font-weight: 600; }
.pfull .body h4 { margin: 1rem 0 0.2rem; font-size: 0.9rem; }
.pfull .body p, .pfull .body ul, .pfull .body ol { margin: 0.35rem 0; }
.pfull .body ul, .pfull .body ol { padding-left: 1.3rem; }
.linkbtn { border: 0; background: none; padding: 0; color: var(--accent); cursor: pointer; }
.linkbtn:hover { text-decoration: underline; }
.trail { flex: 1; min-width: 0; }
.mapbar { flex-wrap: nowrap; }
.trail ol { flex-wrap: nowrap; min-width: 0; }
.trail li { display: flex; min-width: 2.2rem; }
.trail li:first-child { flex: none; }
.trail li:last-child { flex: 0 1 auto; min-width: min(60%, 14rem); }
.fgroup .token .ic { display: none; }
.fgroup { gap: 0.3rem; font-size: 12px; }
@media (max-width: 80rem) { .rbar .pos { display: none; } }
.panel .rels li .dir { display: none; }
/* The state diagram: drawn in the lifecycle's own colour, lit like the maps. */
.detail .lcsec { margin: 0 0 1.4rem; }
.detail .lcsec h4 { margin: 0 0 0.6rem; font-size: 1rem; }
.lcscroll { overflow-x: auto; padding: 14px; margin: -14px; }
.lcsec.wide .lcwrap { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 1.6rem; align-items: start; }
.lcfig { position: relative; margin: 0 auto; }
.lcfig svg { position: absolute; left: 0; top: 0; overflow: visible; }
.lcline { fill: none; stroke: var(--kc); stroke-width: 1.6; opacity: 0.6; }
.lctip { fill: var(--kc); opacity: 0.8; }
.lcfig g, .lcstate, .lcno { transition: opacity 0.15s, box-shadow 0.15s; }
.lcfig g.on path { opacity: 1; filter: drop-shadow(0 0 var(--glow-line) var(--kc)); }
.lcfig g.on .lcline { stroke-width: 2.6; }
.lcsec.lit .lcfig g:not(.on) { opacity: 0.22; }
.lcstate {
  position: absolute; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; padding: 4px 12px;
  font-size: 13px; line-height: 19px; color: var(--ink); background: var(--bg);
  border: 1px solid color-mix(in srgb, var(--kc) 55%, transparent); border-left: 5px solid var(--kc); border-radius: 6px;
}
.lcstate.end { border-style: double; border-width: 4px 4px 4px 5px; border-color: var(--kc); }
.lcstate.on { border-color: var(--kc); box-shadow: 0 0 0 1px var(--kc), 0 0 10px color-mix(in srgb, var(--kc) var(--glow-near), transparent), 0 0 26px color-mix(in srgb, var(--kc) var(--glow-far), transparent); }
.lcstate .aid { font-size: 11px; line-height: 17px; color: var(--muted); }
.lcmark { font-size: 11px; line-height: 17px; font-weight: 600; color: var(--kc); }
.lcno {
  display: inline-grid; place-items: center; box-sizing: border-box; width: 20px; height: 20px; padding: 0; border-radius: 50%;
  font: 600 11px/1 var(--sans); color: var(--kc); background: var(--bg); border: 1px solid var(--kc); font-variant-numeric: tabular-nums;
}
button.lcno { position: absolute; z-index: 1; cursor: pointer; }
.lcno.on, li.on > details > summary .lcno { background: var(--kc); color: var(--bg); }
.lcsec.lit .lcfig button.lcno:not(.on) { opacity: 0.35; }
.panel .csec ol.lclist, .lclist { list-style: none; margin: 0; padding: 0; }
.lcscroll + .lclist, .panel .csec .lcscroll + ol.lclist { margin-top: 1.6rem; }
.lcsec.wide .lcscroll + ol.lclist { margin-top: 0; }
.lclist > li { border-top: 1px solid var(--line); }
.lclist > li:first-child { border-top: 0; }
.panel .csec .lclist > li { display: block; padding: 0; }
.lclist summary { display: grid; grid-template-columns: 20px minmax(0, 1fr) 0.8rem; gap: 0.6rem; padding: 0.45rem 0.2rem; cursor: pointer; list-style: none; border-radius: 4px; }
.lclist summary::-webkit-details-marker { display: none; }
.lclist summary::after { content: '\\25B8'; color: var(--muted); font-size: 0.7rem; align-self: center; }
.lclist details[open] > summary::after { transform: rotate(90deg); }
.lclist > li.on { background: var(--panel); }
.lcwords { display: flex; flex-direction: column; font-size: 0.86rem; line-height: 1.4; }
.lcwords strong { font-weight: 600; color: var(--ink); }
.lcwords .cnote, .lcwords .aid { color: var(--muted); font-size: 0.8rem; }
.lclist dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 0.25rem 0.8rem; margin: 0 0 0.7rem 1.95rem; font-size: 0.84rem; }
.lclist dt { color: var(--muted); font-weight: 600; }
.lclist dd { margin: 0; }
/* An empty answer is still stated, on one line. */
.panel .csec:has(> .none) { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; padding: 0.5rem 0; }
.panel .csec:has(> .none) h4 { flex: none; margin: 0; }
.panel .csec:has(> .none) .none { font-size: 0.82rem; text-align: right; }
.trail li a, .trail li span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* The heading that receives focus after a selection is marked at its own width. */
.detail h3.artifact, .panel h3.ptitle { width: fit-content; max-width: 100%; border-radius: 4px; }
.detail h3.artifact:focus-visible { outline-offset: 4px; }
.mchip { scroll-margin: 1rem 0 4rem; }
@media (min-width: 40.01rem) {
  .maphint, body #mcard { right: var(--pw) !important; }
  .mapctl { right: calc(1rem + var(--pw)); }
  .lensbtn { order: 9; width: 2.1rem; padding: 0; justify-content: center; }
  .lensbtn .lbl { display: none; }
}
@media (min-width: 62.01rem) {
  body[data-panel='open'] { --pw: clamp(21rem, 31vw, 27rem); }
  main { display: grid; grid-template-columns: minmax(0, 1fr) var(--pw); grid-template-rows: minmax(0, 1fr); }
  main > section { grid-area: 1 / 1; }
  main > .panel { grid-area: 1 / 2; }
  /* Beside the Reader, the panel is where metadata and relationships live. */
  body[data-panel='open'] .detail dl.meta, body[data-panel='open'] .detail > .relsum, body[data-panel='open'] .detail > .rels { display: none; }
  body[data-panel='open'] .rbar .pos { display: none; }
}
@media (max-width: 62rem) {
  main { position: relative; }
  .panel { position: absolute; top: 0; right: 0; bottom: 0; z-index: 16; width: min(26rem, 100%); box-shadow: var(--shadow); }
}
@media (max-width: 40rem) {
  .panel { border-left: 0; box-shadow: none; }
  .pbar .seg button, .pbar .iconbtn { min-height: 2.6rem; min-width: 2.6rem; justify-content: center; }
}
/* The status filter: in the header's own first row, where a wide viewport leaves room. */
header.site .spacer { min-width: 0; }
.stbar { display: flex; align-items: center; justify-content: flex-end; gap: 0.35rem; min-width: 0; white-space: nowrap; }
.stl { color: var(--muted); font-size: 0.82rem; }
.stbar .fchip { gap: 0.4rem; padding: 0.22rem 0.6rem; font-size: 0.82rem; }
.stbar .fchip[aria-pressed='false'] { color: var(--muted); border-style: dashed; }
.stbar .fchip[aria-disabled='true'] { cursor: default; }
.stn { display: inline-block; }
.stn::first-letter { text-transform: uppercase; }
.stc { font-family: var(--mono); font-size: 0.74rem; color: var(--muted); }
@media (min-width: 40.01rem) and (max-width: 68rem) { .stbar .stl, .stbar .stc { display: none; } }
#focus-hidden:empty { display: none; }
/* The context map, in place of the Overview. */
.tile-h:has(.cmopen) { overflow: visible; }
.tbtn.cmopen { height: 1.6rem; min-height: 0; margin-left: 0.5rem; padding: 0 0.65rem; gap: 0.4rem; font-size: 0.82rem; font-weight: 600; color: var(--k-bounded-context); border-color: var(--k-bounded-context); transition: box-shadow 0.15s, background 0.15s; }
.tbtn.cmopen:hover:not(:disabled), .tbtn.cmopen:focus-visible { color: var(--k-bounded-context); border-color: var(--k-bounded-context); background: color-mix(in srgb, var(--k-bounded-context) 10%, var(--bg)); box-shadow: 0 0 6px color-mix(in srgb, var(--k-bounded-context) 35%, transparent); }
#view-overview.cmon { padding-bottom: 0; }
#view-overview.cmon > :not(#context-map):not(h2.view) { display: none; }
#context-map { display: flex; flex-direction: column; min-height: 100%; background: var(--panel); }
#context-map > .mapbar { background: var(--bg); }
.cmtitle { flex: none; margin: 0; font-size: 0.95rem; }
#context-map > .mapbar .linkbtn { flex: none; }
.cmlegend { display: flex; flex-wrap: wrap; align-items: center; gap: 0.1rem 0.7rem; margin-left: auto; font-size: 0.74rem; color: var(--muted); }
.cmlegend b { color: var(--ink); font-weight: 600; }
.cmlegend .covlegend { display: inline-flex; }
.cmbody { display: flex; gap: 20px; padding: 14px 20px 3.6rem; }
.cmframe, .cmstage { flex: none; }
.cmstage { position: relative; transform-origin: 0 0; }
.cmlines { position: absolute; inset: 0; }
.cmlines path { fill: none; stroke: var(--muted); stroke-width: 1.4; opacity: 0.45; }
.cmlines path.lit { stroke: var(--k-bounded-context); stroke-width: 2.2; opacity: 1; }
.cmstage[data-attending] .cmlines path:not(.lit) { opacity: 0.08; }
.cmstage[data-attending] .cmbox:not(.lit), .cmstage[data-attending] .cmn:not(.lit) { opacity: 0.3; }
.fbox.cmbox { width: 232px; height: 150px; display: grid; grid-template-columns: 20px minmax(0, 1fr); column-gap: 8px; align-content: start; align-items: start; padding: 9px 10px; text-align: left; }
.cmtext { display: flex; flex-direction: column; min-width: 0; }
.cmbox .bt { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.cmcounts { display: flex; flex-wrap: wrap; gap: 3px 9px; margin-top: 5px; font: 500 11px var(--mono); color: var(--text); }
.cmcount { white-space: nowrap; }
.cmcount .token { font-size: 10px; padding: 0 3px; }
.cmcount .token .ic { width: 10px; height: 10px; }
.cmbar { display: grid; grid-template-columns: 4rem minmax(0, 1fr); align-items: center; gap: 6px; margin-top: 3px; font: 500 11px var(--sans); color: var(--muted); }
.cmcounts + .cmbar { margin-top: 8px; }
.cmbt { display: flex; gap: 1px; height: 6px; }
.cmbt i { display: block; min-width: 3px; }
.cmbt i[class^='ev-'] { background: var(--ev); }
.cmbt i[class^='ci-'] { background: var(--ci); }
.cmn { position: absolute; z-index: 2; transform: translate(-50%, -50%); min-width: 1.9rem; height: 1.55rem; padding: 0 0.35rem; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--text); font: 500 0.78rem var(--mono); cursor: pointer; }
.cmn:hover, .cmn.lit { border-color: var(--accent); color: var(--accent); }
.cmlist { flex: 1 1 0; min-width: 0; align-self: flex-start; max-height: calc(100vh - 13rem); overflow-y: auto; padding: 0.7rem 0.9rem; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); }
.cmlh { display: flex; align-items: center; gap: 0.5rem; }
.cmlh h3 { flex: 1; margin: 0; font-size: 0.92rem; }
.cmlist ul { list-style: none; margin: 0.4rem 0 0; padding: 0; font-size: 0.84rem; }
.cmlist li { padding: 0.5rem 0; border-top: 1px solid var(--line); }
.cmend { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0.4rem; align-items: start; }
.cmrel { display: block; margin: 0.15rem 0 0.15rem 0.2rem; font: 0.74rem var(--mono); color: var(--muted); }
.cmnone { padding: 2rem; color: var(--muted); }
@media (max-width: 40rem) {
  .stbar { justify-content: flex-start; flex-wrap: wrap; padding: 0.4rem 1rem; border-bottom: 1px solid var(--line); }
  .stbar .fchip { min-height: 2.5rem; }
  .tbtn.cmopen { min-height: 2.5rem; margin-top: -0.5rem; }
  .cmbody { flex-direction: column; gap: 10px; padding: 10px; }
  .cmstage { display: grid; gap: 8px; }
  .fbox.cmbox { position: relative; width: auto; height: auto; }
  .cmlist { flex: none; align-self: stretch; max-height: none; }
  .cmlist a { display: inline-block; min-height: 2.5rem; }
  #context-map > .mapbar { flex-wrap: wrap; }
  #context-map .linkbtn { min-height: 2.5rem; }
}
@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; }
}
`.trim();
