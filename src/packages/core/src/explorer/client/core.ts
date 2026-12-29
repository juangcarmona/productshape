// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const core = String.raw`
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var explorerTitle = doc.title;
  var dataEl = doc.getElementById('explorer-data');
  if (!dataEl) return;
  var DATA = JSON.parse(dataEl.textContent || '{}');
  var ARTIFACTS = DATA.artifacts || [];
  /* Recorded test results (FR-EXPLORER-RECORDED-RESULTS): present only on a page generated with evidence. */
  var EV = window.ProductExplorerEvidence || null;
  /* Citation coverage (FR-EXPLORER-CITATIONS): present only on a page generated with citations. */
  var CI = window.ProductExplorerCitations || null;
  var EDGES = DATA.edges || [];
  var LABELS = DATA.kindLabels || {};
  var TOKENS = DATA.kindTokens || {};
  var ORDER = DATA.kindOrder || [];
  var NS = 'http://www.w3.org/2000/svg';
  var hasOwn = function (o, k) {
    return Object.prototype.hasOwnProperty.call(o, k);
  };

  var byId = {};
  for (var i = 0; i < ARTIFACTS.length; i += 1) byId[ARTIFACTS[i].id] = ARTIFACTS[i];

  var outgoing = {};
  var incoming = {};
  for (var e = 0; e < EDGES.length; e += 1) {
    var edge = EDGES[e];
    (outgoing[edge.from] = outgoing[edge.from] || []).push(edge);
    (incoming[edge.to] = incoming[edge.to] || []).push(edge);
  }

  var el = function (tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };
  var clear = function (node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  };

  /* ------------------------------------------------------------------ icons */

  /* Drawn on a 16px grid and defined once as symbols, so the file carries each shape a single
     time and nothing is ever fetched. Created at start-up rather than in the opening document,
     which stays free of drawing markup. */
  var ICONS = {
    /*KIND_ICONS*/
    other: '<rect x="3" y="3" width="10" height="10" rx="2"/>',
    search: '<circle cx="7" cy="7" r="4.6"/><path d="M10.5 10.5L14 14"/>',
    sun: '<circle cx="8" cy="8" r="2.9"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/>',
    moon: '<path d="M13.3 10.1A5.6 5.6 0 0 1 5.9 2.7a5.6 5.6 0 1 0 7.4 7.4z"/>',
    auto: '<rect x="1.8" y="2.5" width="12.4" height="8.4" rx="1.2"/><path d="M5.5 13.8h5M8 10.9v2.9"/>',
    panel: '<rect x="1.8" y="2.3" width="12.4" height="11.4" rx="1.5"/><path d="M6 2.3v11.4M3.4 5h1M3.4 7h1M3.4 9h1"/>',
    keys: '<rect x="1.5" y="4" width="13" height="8.4" rx="1.3"/><path d="M4 6.6h.5M6.5 6.6H7M9 6.6h.5M11.5 6.6h.5M4.6 9.8h6.8"/>',
    chev: '<path d="M6 3.8L10.2 8 6 12.2"/>',
    prev: '<path d="M10 3.8L5.8 8l4.2 4.2"/>',
    copy: '<rect x="5.3" y="5.3" width="8.4" height="8.4" rx="1.2"/><path d="M10.7 5.3V3.5a1.2 1.2 0 0 0-1.2-1.2H3.5a1.2 1.2 0 0 0-1.2 1.2v6a1.2 1.2 0 0 0 1.2 1.2h1.8"/>',
    link: '<path d="M6.7 9.3a2.9 2.9 0 0 0 4.1 0l2.3-2.3a2.9 2.9 0 0 0-4.1-4.1l-.9.9M9.3 6.7a2.9 2.9 0 0 0-4.1 0L2.9 9a2.9 2.9 0 0 0 4.1 4.1l.9-.9"/>',
    close: '<path d="M4 4l8 8M12 4l-8 8"/>',
    focus: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2.6M8 11.9v2.6M1.5 8h2.6M11.9 8h2.6"/><circle cx="8" cy="8" r="5.2"/>',
    map: '<path d="M1.8 4l4-1.7 4.4 1.7 4-1.7v9.7l-4 1.7-4.4-1.7-4 1.7zM5.8 2.3V12M10.2 4v9.7"/>',
    overview: '<rect x="1.8" y="2" width="5.2" height="5" rx="1"/><rect x="9" y="2" width="5.2" height="5" rx="1"/><rect x="1.8" y="9.2" width="12.4" height="4.8" rx="1"/>',
    columns: '<path d="M3 2.5v11M8 2.5v11M13 2.5v11"/>',
    list: '<path d="M5.5 4h8.5M5.5 8h8.5M5.5 12h8.5M2.2 4h.1M2.2 8h.1M2.2 12h.1"/>',
    rpanel: '<rect x="1.8" y="2.3" width="12.4" height="11.4" rx="1.5"/><path d="M10 2.3v11.4"/>',
    menu: '<path d="M2.5 4.2h11M2.5 8h11M2.5 11.8h11"/>',
    lens: '<path d="M1.5 8s2.4-4.6 6.5-4.6S14.5 8 14.5 8s-2.4 4.6-6.5 4.6S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2.1"/>',
  };
  var injectSprite = function () {
    var parts = [];
    for (var name in ICONS) {
      if (hasOwn(ICONS, name)) parts.push('<symbol id="i-' + name + '" viewBox="0 0 16 16">' + ICONS[name] + '</symbol>');
    }
    var holder = doc.createElement('div');
    holder.className = 'sprite';
    holder.setAttribute('aria-hidden', 'true');
    holder.innerHTML = '<svg width="0" height="0" focusable="false">' + parts.join('') + '</svg>';
    doc.body.insertBefore(holder, doc.body.firstChild);
  };
  var icon = function (name) {
    var svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ic');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = doc.createElementNS(NS, 'use');
    use.setAttribute('href', '#i-' + (hasOwn(ICONS, name) ? name : 'other'));
    svg.appendChild(use);
    return svg;
  };
  /** Kind icons join the tokens and icon controls the generator emitted as plain markup. */
  var decorate = function (scope) {
    var tokens = scope.querySelectorAll('.token[data-kind]');
    for (var t = 0; t < tokens.length; t += 1) {
      if (!tokens[t].querySelector('svg')) tokens[t].insertBefore(icon(tokens[t].getAttribute('data-kind')), tokens[t].firstChild);
    }
    var marked = scope.querySelectorAll('[data-icon]');
    for (var m = 0; m < marked.length; m += 1) {
      if (!marked[m].querySelector('svg')) marked[m].insertBefore(icon(marked[m].getAttribute('data-icon')), marked[m].firstChild);
    }
  };
  var tokenFor = function (kind) {
    var span = el('span', 'token k-' + kind);
    span.setAttribute('data-kind', kind);
    span.title = LABELS[kind] || kind;
    span.appendChild(icon(kind));
    span.appendChild(doc.createTextNode(TOKENS[kind] || '?'));
    return span;
  };
  var KNOWN_STATUS = { active: 1, draft: 1, deprecated: 1, retired: 1 };
  var badgeFor = function (status) {
    return el('span', 'badge st-' + (KNOWN_STATUS[status] ? status : 'retired'), status || 'unknown');
  };

`;
