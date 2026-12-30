import { compareCodePoints } from './diagnostics.js';
import type { ProductGraph } from './graph.js';
import { escapeHtml } from './markdown.js';
import type { LoadedArtifact } from './model.js';
import { explorerDataJson, sortedByKind } from './explorer/data.js';
import {
  kindAggregate,
  kindAggregateRows,
  kindGrid,
  mapBox,
  token,
} from './explorer/overview-fragments.js';
import { style } from './explorer/style.js';
import { clientScript } from './explorer/client/index.js';
import { kindLabels } from './explorer/theme.js';
import type { CitationCoverageReport } from './citation-coverage.js';
import type { CoverageReport } from './evidence-coverage.js';
import {
  citationsControl,
  citationsOverviewHtml,
  citationsSummaryHtml,
  citationsScript,
  citationsStyle,
  explorerCitationsJson,
} from './explorer/citations.js';
import { overlayControlsHtml, overlayStyle, summaryLineHtml } from './explorer/overlay.js';
import {
  coverageControl,
  evidenceHeaderMark,
  evidenceOverviewHtml,
  evidenceSummaryHtml,
  evidenceScript,
  evidenceStyle,
  explorerEvidenceJson,
} from './explorer/evidence.js';

/**
 * The Product Explorer: one self-contained, read-only HTML file that contains the whole
 * product model and discloses it progressively.
 *
 * Packaging and presentation are deliberately separate. The file carries every artifact's content
 * and every relationship as inert embedded data; the document the browser parses at open time
 * carries the orientation view only — no artifact body, no artifact-level graph, no drawing. Everything
 * else is rendered on demand from that data, so the opening document's size is bounded by the
 * artifact kinds present rather than by the artifact count.
 *
 * Deterministic by construction: fixed kind order, ID-sorted artifacts, LF line endings, no
 * timestamps, no randomness. Determinism is a property of the file, so rendering on demand does not
 * weaken it. The only scripts are the inert JSON data block and the static application block (explorer/client/).
 */

// The theme and helpers live in ./explorer/; this file stays the public entry point.
export * from './explorer/theme.js';

export interface ExplorerOptions {
  /** Adds a project-specific possessive before “Product Explorer”, e.g. “Lyceum’s Product Explorer”. */
  productName?: string;
  /** Destination for the persistent ProductShape attribution link. */
  productUrl?: string;
  /** ProductShape CLI version used to generate the Product Explorer. */
  productVersion?: string;
  /**
   * Recorded test results to show (FR-EXPLORER-RECORDED-RESULTS). Absent: the page carries no
   * evidence data and no recorded-results surface.
   */
  evidence?: CoverageReport;
  /**
   * Citation coverage to show (FR-EXPLORER-CITATIONS). Absent: the page carries no citation data
   * and no citation surface.
   */
  citations?: CitationCoverageReport;
}

export function buildExplorerHtml(
  graph: ProductGraph,
  artifacts: LoadedArtifact[],
  revision: string | undefined,
  options: ExplorerOptions = {},
): string {
  const productName = options.productName?.trim();
  const explorerTitle = productName ? `${productName}’s Product Explorer` : 'Product Explorer';
  const productUrl = options.productUrl?.trim() || 'https://juangcarmona.github.io/productshape/';
  const parsedProductUrl = new URL(productUrl);
  if (parsedProductUrl.protocol !== 'https:' && parsedProductUrl.protocol !== 'http:') {
    throw new Error('Product attribution URL must use http or https.');
  }
  const groups = sortedByKind(artifacts);
  const evidence = options.evidence;
  const citations = options.citations;
  const overlayControls = overlayControlsHtml([
    ...(options.evidence ? [coverageControl()] : []),
    ...(citations ? [citationsControl()] : []),
  ]);
  const revisionText = revision
    ? `revision <span class="rev">${escapeHtml(revision)}</span>`
    : 'revision unavailable (not generated from a Git checkout)';
  const revisionShort = revision
    ? `<span class="revshort" title="revision ${escapeHtml(revision)}">${escapeHtml(revision.slice(0, 7))}</span>`
    : '<span class="revshort" title="Not generated from a Git checkout">no revision</span>';

  const degree = new Map<string, number>(graph.nodes.map((n) => [n.id, 0]));
  for (const edge of graph.edges) {
    degree.set(edge.from, (degree.get(edge.from) ?? 0) + 1);
    degree.set(edge.to, (degree.get(edge.to) ?? 0) + 1);
  }
  const unconnected = graph.nodes
    .filter((n) => (degree.get(n.id) ?? 0) === 0)
    .map((n) => n.id)
    .sort((a, b) => compareCodePoints(a, b));

  const largest = Math.max(1, ...[...groups.values()].map((m) => m.length));
  const kindRows: string[] = [];
  for (const [kind, members] of groups) {
    kindRows.push(
      `<li class="k-${escapeHtml(kind)}">${token(kind)}<a href="#/artifacts?k=${encodeURIComponent(kind)}">${escapeHtml(kindLabels[kind] ?? kind)}</a><span class="bar" aria-hidden="true"><i style="width:${Math.round((members.length / largest) * 100)}%"></i></span><span class="count">${members.length}</span></li>`,
    );
  }

  const aggregate = kindAggregate(graph);
  const aggregateRows = kindAggregateRows(aggregate);

  const keyList = [
    ['<kbd>/</kbd> or <kbd>Ctrl</kbd> <kbd>K</kbd>', 'Search the product'],
    ['<kbd>Ctrl</kbd> <kbd>B</kbd>', 'Collapse or expand the artifact list'],
    ['<kbd>j</kbd> / <kbd>k</kbd>', 'Next or previous artifact in the list'],
    [
      '<kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd>',
      'On a map: move to the nearest artifact, or pan when the map itself has focus',
    ],
    ['<kbd>Enter</kbd>', 'On a map: select the artifact; again, open its details'],
    ['<kbd>f</kbd>', 'Open the Focus view on the artifact you are on'],
    ['<kbd>+</kbd> / <kbd>-</kbd> / <kbd>0</kbd>', 'Zoom the map in, out, or fit it to the view'],
    ['<kbd>l</kbd>', 'Open or close the details panel'],
    ['<kbd>Esc</kbd>', 'Close search, this list or the context map; clear the selection on a map'],
    ['<kbd>?</kbd>', 'Show these shortcuts'],
  ]
    .map(([keys, what]) => `<dt>${keys}</dt><dd>${what}</dd>`)
    .join('');

  const lines = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="light dark">',
    `<title>${escapeHtml(explorerTitle)}</title>`,
    `<style>\n${style}\n</style>`,
    evidence ? `<style>\n${evidenceStyle}\n</style>` : '',
    citations ? `<style>\n${citationsStyle}\n</style>` : '',
    overlayControls ? `<style>\n${overlayStyle}\n</style>` : '',
    '</head>',
    '<body data-pane="master" data-master="open">',
    '<a class="skip" href="#main">Skip to content</a>',
    '<header class="site">',
    `<h1 title="${escapeHtml(explorerTitle)}">${escapeHtml(explorerTitle)}</h1>`,
    revisionShort,
    evidence ? evidenceHeaderMark(evidence) : '',
    '<nav class="views" id="site-views" aria-label="Explorer views">',
    '<a href="#/" data-view="overview" aria-current="page" data-icon="overview">Overview</a>',
    '<a href="#/focus" data-view="focus" data-icon="focus">Focus</a>',
    '<a href="#/columns" data-view="columns" data-icon="columns">Columns</a>',
    `<a href="#/artifacts" data-view="artifacts" data-icon="list">Artifacts<span class="pill">${graph.nodes.length}</span></a>`,
    '</nav>',
    '<div class="spacer"><div class="stbar" id="status-filter" role="group" aria-label="Status" hidden></div></div>',
    '<button type="button" class="findbtn" id="find-open" aria-haspopup="dialog" aria-keyshortcuts="/ Control+K" data-icon="search"><span class="lbl">Search the product</span><kbd>/</kbd></button>',
    '<button type="button" class="iconbtn menubtn" id="menu-toggle" aria-expanded="false" aria-controls="site-views" aria-label="Views and display options" title="Views and display options" data-icon="menu"></button>',
    '<div class="seg" role="group" aria-label="Appearance">',
    '<button type="button" data-appearance-set="light" aria-pressed="false" aria-label="Light appearance" title="Light appearance" data-icon="sun"></button>',
    '<button type="button" data-appearance-set="dark" aria-pressed="false" aria-label="Dark appearance" title="Dark appearance" data-icon="moon"></button>',
    '<button type="button" data-appearance-set="auto" aria-pressed="true" aria-label="Follow the system appearance" title="Follow the system appearance" data-icon="auto"></button>',
    '</div>',
    '<button type="button" class="iconbtn" id="keys-open" aria-haspopup="dialog" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" data-icon="keys"></button>',
    '<button type="button" class="lensbtn" id="lens-toggle" aria-expanded="false" aria-controls="panel" aria-keyshortcuts="L" aria-label="Open panel" title="Open panel (l)" data-icon="rpanel"><span class="lbl">Details panel</span></button>',
    '</header>',
    '<main id="main">',

    // ---- Overview: the opening view. Orientation, then the map the application draws from the
    // data (every artifact as a chip, no authored content), then the aggregate below it.
    '<section id="view-overview" aria-labelledby="h-overview">',
    '<h2 class="view" id="h-overview">Overview</h2>',
    summaryLineHtml(
      [
        ...(evidence ? [evidenceSummaryHtml(evidence)] : []),
        ...(citations ? [citationsSummaryHtml(citations)] : []),
      ],
      overlayControls,
    ),
    mapBox(
      'overview',
      'Overview map: every artifact, by kind',
      'Hover or Tab onto an artifact to light its neighbours. Click to select, double-click to focus.',
    ),
    '<div class="ovwrap">',
    '<div class="ovcol">',
    '<h3 class="block" id="h-facts">The model in numbers</h3>',
    `<p class="note">Generated at ${revisionText}. This is a generated, read-only view: the authored files are the authority, and nothing you do here is stored.</p>`,
    '<dl class="metrics">',
    `<div><dt>Artifacts</dt><dd>${graph.nodes.length}</dd></div>`,
    `<div><dt>Relationships</dt><dd>${graph.edges.length}</dd></div>`,
    `<div><dt>Artifact kinds</dt><dd>${groups.size}</dd></div>`,
    '</dl>',
    evidence ? evidenceOverviewHtml(evidence) : '',
    citations ? citationsOverviewHtml(citations) : '',
    '<h3 class="block" id="h-composition">Composition</h3>',
    '<ul class="kinds" aria-labelledby="h-composition">',
    ...kindRows,
    '</ul>',
    '<h3 class="block" id="h-entry">Ways into the model</h3>',
    '<div class="entry" id="ov-entry"></div>',
    '<h3 class="block" id="h-unconnected">Artifacts with no relationships</h3>',
    unconnected.length > 0
      ? [
          `<p class="note">${unconnected.length} of ${graph.nodes.length} artifacts declare no relationships and are referenced by none. This is derived from the compiled graph and says nothing about whether that is intended.</p>`,
          '<ul class="idlist" aria-labelledby="h-unconnected">',
          ...unconnected.map(
            (id) => `<li><a href="#/artifacts/${escapeHtml(id)}">${escapeHtml(id)}</a></li>`,
          ),
          '</ul>',
        ].join('\n')
      : '<p class="note">Every artifact in this model participates in at least one relationship.</p>',
    '</div>',
    '<div class="ovcol">',
    '<h3 class="block" id="h-grid">How the kinds connect</h3>',
    aggregate.length > 0
      ? kindGrid(aggregate, [...groups.keys()])
      : '<p class="note">This model declares no relationships.</p>',
    '<h3 class="block" id="h-aggregate">Relationships by kind</h3>',
    aggregateRows.length > 0
      ? [
          '<table class="grid" aria-labelledby="h-aggregate">',
          '<caption>Every relationship in the model, aggregated by the kinds it connects and its type.</caption>',
          '<thead><tr><th scope="col">From kind</th><th scope="col">Relationship</th><th scope="col">To kind</th><th scope="col" class="n">Count</th></tr></thead>',
          '<tbody>',
          ...aggregateRows,
          '</tbody>',
          '</table>',
        ].join('\n')
      : '<p class="note">This model declares no relationships.</p>',
    '</div>',
    '</div>',
    // The context map takes the place of everything above while it is open; drawn on demand.
    '<div id="context-map" hidden></div>',
    '</section>',

    // ---- Focus view: one artifact among its neighbours, drawn from the data on demand.
    '<section id="view-focus" aria-labelledby="h-focus" hidden>',
    '<div class="mapbar">',
    '<h2 class="view" id="h-focus">Focus</h2>',
    '<nav class="trail" id="focus-trail" aria-label="Recently focused"></nav>',
    '<span class="stl" id="focus-hidden" role="status"></span>',
    overlayControls,
    '</div>',
    mapBox(
      'focus',
      'Focus view: the selected artifact and its direct neighbours',
      'Click a neighbour to focus it. Click the centre for its details.',
    ),
    '</section>',

    // ---- Columns view: one column per kind, every relationship drawn, on demand.
    '<section id="view-columns" aria-labelledby="h-columns" hidden>',
    '<div class="mapbar">',
    '<h2 class="view" id="h-columns">Columns</h2>',
    '<p class="note">One column per kind; use cases and domain terms grouped by bounded context.</p>',
    overlayControls,
    '</div>',
    mapBox(
      'columns',
      'Columns view: every artifact in one column per kind',
      'Hover to light neighbours. Click to select. Double-click to focus. Wheel pans, Ctrl + wheel zooms.',
    ),
    '</section>',

    // ---- Artifacts: master and Reader, rendered on demand.
    '<section id="view-artifacts" aria-labelledby="h-artifacts" hidden>',
    '<h2 class="view sr-only" id="h-artifacts">Artifacts</h2>',
    '<div class="md">',
    '<aside class="master" aria-label="Artifact list">',
    '<div class="masterhead">',
    '<h3 id="h-list">Artifacts</h3>',
    '<span class="counts" id="list-counts"></span>',
    '<button type="button" class="iconbtn" id="master-toggle" aria-controls="artifact-list" aria-expanded="true" aria-keyshortcuts="Control+B" aria-label="Collapse the artifact list to a kind rail (Ctrl+B)" data-icon="panel"></button>',
    '</div>',
    '<div class="chips" id="list-chips" role="group" aria-label="Active filters" hidden></div>',
    '<div class="listwrap"><div id="artifact-list"></div></div>',
    '<nav class="rail" id="kind-rail" aria-label="Artifact kinds"></nav>',
    `<a class="master-credit" href="${escapeHtml(parsedProductUrl.href)}" target="_blank" rel="noopener noreferrer" aria-label="Build with ProductShape v${escapeHtml(options.productVersion ?? 'unknown')}" title="Build with ProductShape v${escapeHtml(options.productVersion ?? 'unknown')}"><span class="info" aria-hidden="true">i</span><span class="label">Build with ProductShape v${escapeHtml(options.productVersion ?? 'unknown')}</span></a>`,
    '</aside>',
    '<article class="detail" id="detail"></article>',
    '</div>',
    '</section>',
    '<aside class="panel" id="panel" aria-label="Details of the selected artifact" hidden></aside>',
    '<aside class="mcard" id="mcard" aria-label="Artifact summary" hidden></aside>',
    '<p id="needs-script" class="note">This page needs JavaScript to render artifact content, which',
    'it holds entirely within this file — no network access is involved.</p>',
    '</main>',

    // ---- Search dialog and shortcut list: overlays, opened on request.
    '<div class="dlg" id="find" role="dialog" aria-modal="true" aria-labelledby="find-title" hidden>',
    '<div class="dlgbox">',
    '<h2 class="sr-only" id="find-title">Search the product</h2>',
    '<div class="pin" data-icon="search">',
    '<label class="sr-only" for="q-body">Search</label>',
    '<input id="q-body" type="search" autocomplete="off" spellcheck="false" placeholder="Identifier, title or phrase" role="combobox" aria-expanded="true" aria-controls="q-body-results" aria-describedby="q-body-status">',
    '<button type="button" class="tbtn" id="find-close" aria-label="Close search (Esc)">Esc</button>',
    '</div>',
    '<div class="pchips" id="find-chips"></div>',
    '<p class="qstatus" id="q-body-status" role="status" aria-live="polite"></p>',
    '<ul class="results" id="q-body-results" role="listbox" aria-label="Search results"></ul>',
    '<div class="dlgfoot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>',
    '</div>',
    '</div>',
    '<div class="dlg" id="keys" role="dialog" aria-modal="true" aria-labelledby="keys-title" hidden>',
    '<div class="dlgbox">',
    '<div class="dlghead"><h2 id="keys-title">Keyboard shortcuts</h2><button type="button" class="iconbtn" id="keys-close" aria-label="Close keyboard shortcuts" data-icon="close"></button></div>',
    `<dl class="keys">${keyList}</dl>`,
    '</div>',
    '</div>',
    '<p class="toast" id="toast" role="status" aria-live="polite"></p>',
    `<script id="explorer-data" type="application/json">${explorerDataJson(graph, groups)}</script>`,
    evidence
      ? `<script id="explorer-evidence" type="application/json">${explorerEvidenceJson(evidence, artifacts)}</script>`
      : '',
    evidence ? `<script>\n${evidenceScript}\n</script>` : '',
    citations
      ? `<script id="explorer-citations" type="application/json">${explorerCitationsJson(citations)}</script>`
      : '',
    citations ? `<script>\n${citationsScript}\n</script>` : '',
    `<script>\n${clientScript}\n</script>`,
    '</body>',
    '</html>',
  ];
  return `${lines.filter((l) => l !== '').join('\n')}\n`;
}
