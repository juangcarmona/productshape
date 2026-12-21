import type { ProductGraph } from './graph.js';
import { escapeHtml } from './markdown.js';
import type { LoadedArtifact } from './model.js';
import { explorerDataJson, sortedByKind } from './explorer/data.js';
import { kindAggregate, kindAggregateRows, kindGrid, mapBox, token } from './explorer/overview.js';
import { style } from './explorer/style.js';
import { kindIconPaths, kindLabels, kindOrder } from './explorer/theme.js';
import type { CoverageReport } from './evidence-coverage.js';
import {
  evidenceHeaderMark,
  evidenceOverviewHtml,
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
 * weaken it. The only scripts are the inert JSON data block and the static application block below.
 */

// The theme and helpers live in ./explorer/; this file stays the public entry point.
export * from './explorer/theme.js';

/**
 * The application block. Static string, so the file stays byte-identical for identical content.
 * One router owns every state transition; views render from the inert data on demand; nothing is
 * persisted anywhere but the address; text is written with textContent and only the Markdown the
 * generator already escaped is assigned as HTML.
 */

// Spliced into the client script after its literal, because the script literal must hold no
// template placeholder (tests/conformance/source-hygiene.test.ts).
const kindIconLines = kindOrder
  .map((k) => `    ${k.includes('-') ? `'${k}'` : k}: '${kindIconPaths[k]}',`)
  .join('\n');

const script = String.raw`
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

  /* ---------------------------------------------------------------- routing */

  var views = ['overview', 'focus', 'columns', 'artifacts'];

  /*
   * Everything the reader can share lives in the address, in a fixed serialization order so identical
   * states produce identical addresses: k = kind, s = status, c = bounded context, f = name/ID filter
   * (inbound from earlier pages), q = search query while the search dialog is open, x = the Focus
   * view groups whose disclosure the reader flipped, a = chosen appearance, m = collapsed master
   * area, l = the business lens, r = the recorded-results filter (only on a page generated with
   * evidence).
   */
  var CAT_KEYS = ['k', 's', 'c', 'f', 'r', 'q', 'x', 'a', 'm', 'l'];
  var PRESENTATION = ['a', 'm', 'l'];
  var emptyCat = function () {
    return { k: null, s: null, c: null, f: null, r: null, q: null, x: null, a: null, m: null, l: null };
  };
  var catWith = function (base, changes) {
    var cat = emptyCat();
    for (var i = 0; i < CAT_KEYS.length; i += 1) {
      var key = CAT_KEYS[i];
      cat[key] = base && base[key] ? base[key] : null;
      if (changes && hasOwn(changes, key)) cat[key] = changes[key] || null;
    }
    return cat;
  };
  var catQuery = function (cat) {
    if (!cat) return '';
    var parts = [];
    for (var i = 0; i < CAT_KEYS.length; i += 1) {
      var key = CAT_KEYS[i];
      if (cat[key]) parts.push(key + '=' + encodeURIComponent(cat[key]));
    }
    return parts.length > 0 ? '?' + parts.join('&') : '';
  };
  var catParse = function (query) {
    var cat = emptyCat();
    if (!query) return cat;
    var pairs = query.split('&');
    for (var i = 0; i < pairs.length; i += 1) {
      var eq = pairs[i].indexOf('=');
      if (eq < 1) continue;
      var key = pairs[i].slice(0, eq);
      if (CAT_KEYS.indexOf(key) < 0) continue;
      try {
        cat[key] = decodeURIComponent(pairs[i].slice(eq + 1)) || null;
      } catch (err) {
        /* An undecodable value is treated as absent rather than crashing the address. */
      }
    }
    if (cat.a !== 'light' && cat.a !== 'dark') cat.a = null;
    if (cat.m !== 'rail') cat.m = null;
    if (cat.l !== 'b') cat.l = null;
    if (cat.r && !(EV && EV.valid(cat.r))) cat.r = null;
    if (cat.x && !/^[a-z-]+(,[a-z-]+)*$/.test(cat.x)) cat.x = null;
    return cat;
  };

  var parseHash = function (raw) {
    var hash = (raw || '').replace(/^#/, '');
    var q = hash.indexOf('?');
    var cat = emptyCat();
    if (q >= 0) {
      cat = catParse(hash.slice(q + 1));
      hash = hash.slice(0, q);
    }
    if (hash === '' || hash === '/') return { view: 'overview', id: null, legacy: false, cat: cat };
    var routed = /^\/(overview|focus|columns|artifacts)(?:\/(.+))?$/.exec(hash);
    if (routed) {
      var routedId = null;
      try {
        routedId = routed[2] ? decodeURIComponent(routed[2]) : null;
      } catch (err) {
        routedId = routed[2];
      }
      return { view: routed[1], id: routedId, legacy: false, cat: cat };
    }
    /* Routes earlier Product Explorer pages (formerly Product Snapshots) produced for their projections resolve in place: a focused
       projection becomes the Focus view, the others the Overview. */
    var focused = /^\/graph\/focus\/(.+)$/.exec(hash);
    if (focused) {
      return { view: 'focus', id: decodeURIComponent(focused[1]), legacy: false, cat: cat, stale: true };
    }
    if (hash === '/graph' || hash === '/graph/layers' || hash === '/graph/focus') {
      return { view: 'overview', id: null, legacy: false, cat: cat, stale: true };
    }
    /* Legacy fragment produced by earlier Product Explorer pages (formerly Product Snapshots): a bare artifact identifier. Permanent. */
    if (/^[A-Z][A-Z0-9]*(-[A-Z0-9]+)+$/.test(hash)) {
      return { view: 'artifacts', id: hash, legacy: true, cat: cat };
    }
    return { view: 'artifacts', id: null, legacy: false, bad: hash, cat: cat };
  };

  /* Which address keys each view carries: the Catalog's discovery travels with the Reader and the
     Focus view, so returning to the list resumes it; disclosure belongs to the Focus view only. */
  var onlyKeys = function (cat, keys) {
    var out = emptyCat();
    for (var i = 0; i < keys.length; i += 1) out[keys[i]] = cat[keys[i]] || null;
    return out;
  };
  var hashFor = function (next) {
    var path = next.id ? '/' + next.id : '';
    if (next.view === 'artifacts') return '#/artifacts' + path + catQuery(catWith(next.cat, { x: null }));
    if (next.view === 'focus') return '#/focus' + path + catQuery(next.cat);
    var shared = catQuery(onlyKeys(next.cat, ['q', 'a', 'm', 'l']));
    if (next.view === 'columns') return '#/columns' + path + shared;
    return (next.id ? '#/overview' + path : '#/') + shared;
  };

  var state = { view: 'overview', id: null, cat: emptyCat(), unknown: null };
  var suppress = false;

  /** The discovery an artifact link carries: the filters, never the open dialog or disclosure. */
  var linkCat = function () {
    return catWith(state.cat, { q: null, x: null, a: null, m: null, l: null });
  };
  var artifactHref = function (id) {
    return '#/artifacts/' + id + catQuery(linkCat());
  };

  /**
   * The single owner of state transitions. Every surface calls this; none mutates state. The
   * reader's presentation choices ride along on every transition unless one of them is the change.
   */
  var go = function (next, mode, keepPresentation) {
    var cat = catWith(next.cat, {});
    if (keepPresentation !== false) {
      for (var p = 0; p < PRESENTATION.length; p += 1) cat[PRESENTATION[p]] = state.cat[PRESENTATION[p]];
    }
    var resolved = { view: next.view, id: next.id || null, cat: cat, unknown: next.unknown || null };
    var target = hashFor(resolved);
    if (mode === 'replace') {
      var replaced = false;
      try {
        history.replaceState(null, '', target);
        replaced = true;
      } catch (err) {
        /* Some browsers refuse history manipulation on file:// URLs. */
      }
      if (!replaced && location.hash !== target) {
        suppress = true;
        location.hash = target;
      }
      state = resolved;
      render();
      return;
    }
    if (location.hash === target) {
      state = resolved;
      render();
      return;
    }
    location.hash = target;
  };

  var fromAddress = function () {
    var parsed = parseHash(location.hash);
    var unknown = null;
    if (parsed.id && !byId[parsed.id]) unknown = parsed.id;
    if (parsed.bad) unknown = parsed.bad;
    if ((parsed.legacy || parsed.stale) && !unknown) {
      /* Resolve, then normalize in place so no redundant history entry is created. */
      state.cat = catWith(state.cat, { a: parsed.cat.a, m: parsed.cat.m, l: parsed.cat.l });
      go({ view: parsed.view, id: parsed.id, cat: parsed.cat }, 'replace');
      syncFind();
      return;
    }
    if (parsed.view === 'focus' && !parsed.id && !unknown) {
      /* The Focus view always has a focus: the current selection, or the first artifact drawn. */
      var chosen = defaultFocusId();
      if (chosen) {
        state.cat = catWith(state.cat, { a: parsed.cat.a, m: parsed.cat.m, l: parsed.cat.l });
        go({ view: 'focus', id: chosen, cat: parsed.cat }, 'replace');
        syncFind();
        return;
      }
    }
    if (unknown) parsed.view = 'artifacts';
    state = { view: parsed.view, id: unknown ? null : parsed.id, cat: parsed.cat, unknown: unknown };
    render();
    syncFind();
  };

  /* Presentation choices are added to every same-document link at the moment it is followed, so
     links built earlier — including the ones in the generated markup — never drop or revert them. */
  var withPresentation = function (href) {
    var q = href.indexOf('?');
    var path = q >= 0 ? href.slice(0, q) : href;
    var cat = catWith(catParse(q >= 0 ? href.slice(q + 1) : ''), { a: state.cat.a, m: state.cat.m, l: state.cat.l });
    if (path === '#/' || path === '#') cat = onlyKeys(cat, ['q', 'a', 'm', 'l']);
    return path + catQuery(cat);
  };

  /* ---------------------------------------------------------- presentation */

  var applyPresentation = function () {
    var a = state.cat.a;
    if (a) root.setAttribute('data-appearance', a);
    else root.removeAttribute('data-appearance');
    doc.body.setAttribute('data-master', state.cat.m === 'rail' ? 'rail' : 'open');
    var choices = doc.querySelectorAll('[data-appearance-set]');
    for (var i = 0; i < choices.length; i += 1) {
      choices[i].setAttribute('aria-pressed', String(choices[i].getAttribute('data-appearance-set') === (a || 'auto')));
    }
    doc.body.setAttribute('data-lens', state.cat.l === 'b' ? 'business' : 'off');
    var lens = doc.getElementById('lens-toggle');
    if (lens) lens.setAttribute('aria-pressed', String(state.cat.l === 'b'));
    var toggle = doc.getElementById('master-toggle');
    if (toggle) {
      var rail = state.cat.m === 'rail';
      toggle.setAttribute('aria-expanded', String(!rail));
      var label = rail ? 'Expand the artifact list (Ctrl+B)' : 'Collapse the artifact list to a kind rail (Ctrl+B)';
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
    }
  };
  var setPresentation = function (changes) {
    go({ view: state.view, id: state.id, cat: catWith(state.cat, changes), unknown: state.unknown }, 'replace', false);
  };
  var toggleMaster = function () {
    setPresentation({ m: state.cat.m === 'rail' ? null : 'rail' });
  };
  var toggleLens = function () {
    setPresentation({ l: state.cat.l === 'b' ? null : 'b' });
    /* The docked card changes the room the map has. */
    var m = maps[state.view];
    if (m && m.plane) fitMap(m);
  };

  var toastTimer = null;
  var showToast = function (message) {
    var toast = doc.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.setAttribute('data-on', '');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.removeAttribute('data-on');
    }, 1800);
  };
  var copyText = function (text, message) {
    var fallback = function () {
      var area = doc.createElement('textarea');
      area.value = text;
      doc.body.appendChild(area);
      area.select();
      try {
        doc.execCommand('copy');
      } catch (err) {
        /* Nothing more to try; the text is still shown in the message. */
      }
      doc.body.removeChild(area);
      showToast(message);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showToast(message);
        }, fallback);
        return;
      }
    } catch (err) {
      /* Fall through to the selection-based copy. */
    }
    fallback();
  };

  /* ------------------------------------------------------------ master list */

  var filtersActive = function () {
    return Boolean(state.cat.k || state.cat.s || state.cat.c || state.cat.f || state.cat.r);
  };
  var matchesFilters = function (a) {
    if (state.cat.k && a.kind !== state.cat.k) return false;
    if (state.cat.s && a.status !== state.cat.s) return false;
    if (state.cat.c && a.context !== state.cat.c) return false;
    if (state.cat.r && !(EV && EV.has(a.id, state.cat.r))) return false;
    if (state.cat.f) {
      var needle = state.cat.f.toLowerCase();
      if (a.id.toLowerCase().indexOf(needle) < 0 && (a.title || '').toLowerCase().indexOf(needle) < 0) return false;
    }
    return true;
  };
  var listed = function () {
    var out = [];
    for (var i = 0; i < ARTIFACTS.length; i += 1) if (matchesFilters(ARTIFACTS[i])) out.push(ARTIFACTS[i]);
    return out;
  };
  var catalogChanged = function (changes) {
    go({ view: state.view, id: state.id, cat: catWith(state.cat, changes), unknown: state.unknown }, 'replace');
  };

  /* Which kind groups the reader opened or closed: reader state, held for this page only. */
  var openGroups = {};
  var groupOpen = function (kind) {
    if (openGroups[kind] === true) return true;
    return openGroups[kind] === undefined && filtersActive();
  };
  var listKey = null;

  var renderList = function () {
    var wrap = doc.getElementById('artifact-list');
    var counts = doc.getElementById('list-counts');
    if (!wrap) return;
    clear(wrap);
    var current = state.id ? byId[state.id] : null;
    var shown = 0;
    for (var k = 0; k < ORDER.length; k += 1) {
      var kind = ORDER[k];
      var members = [];
      for (var i = 0; i < ARTIFACTS.length; i += 1) {
        if (ARTIFACTS[i].kind === kind && matchesFilters(ARTIFACTS[i])) members.push(ARTIFACTS[i]);
      }
      if (members.length === 0) continue;
      shown += members.length;
      var open = groupOpen(kind);
      var section = el('section', 'kgroup');
      section.setAttribute('data-kind', kind);
      var head = el('button', 'khead k-' + kind + (current && current.kind === kind ? ' has-current' : ''));
      head.type = 'button';
      head.setAttribute('data-group', kind);
      head.setAttribute('aria-expanded', String(open));
      var chev = el('span', 'chev');
      chev.appendChild(icon('chev'));
      head.appendChild(chev);
      head.appendChild(tokenFor(kind));
      head.appendChild(el('span', 'lbl', LABELS[kind] || kind));
      var here = el('span', 'here');
      here.appendChild(el('span', null, '●'));
      here.appendChild(el('span', 'sr-only', ' holds the selected artifact'));
      head.appendChild(here);
      head.appendChild(el('span', 'n', members.length));
      section.appendChild(head);
      if (open) {
        var list = el('ul');
        for (var m = 0; m < members.length; m += 1) {
          var a = members[m];
          var li = el('li');
          var link = doc.createElement('a');
          link.href = artifactHref(a.id);
          link.appendChild(el('span', 'name', a.title || a.id));
          link.appendChild(el('span', 'aid', a.id));
          if (a.id === state.id) link.setAttribute('aria-current', 'true');
          li.appendChild(link);
          list.appendChild(li);
        }
        section.appendChild(list);
      }
      wrap.appendChild(section);
    }
    if (shown === 0) wrap.appendChild(el('p', 'empty', 'No artifact matches these filters.'));
    if (counts) {
      counts.textContent =
        shown === ARTIFACTS.length ? String(shown) : shown + ' of ' + ARTIFACTS.length;
      counts.title = shown === ARTIFACTS.length ? shown + ' artifacts' : shown + ' of ' + ARTIFACTS.length + ' artifacts shown';
    }
  };

  var markCurrent = function () {
    var links = doc.querySelectorAll('#artifact-list a[href^="#/artifacts/"]');
    var wanted = state.id ? '#/artifacts/' + state.id : null;
    for (var i = 0; i < links.length; i += 1) {
      var href = links[i].getAttribute('href') || '';
      var path = href.indexOf('?') >= 0 ? href.slice(0, href.indexOf('?')) : href;
      if (wanted && path === wanted) links[i].setAttribute('aria-current', 'true');
      else links[i].removeAttribute('aria-current');
    }
    var current = state.id ? byId[state.id] : null;
    var heads = doc.querySelectorAll('#artifact-list .khead');
    for (var h = 0; h < heads.length; h += 1) {
      var holds = Boolean(current && heads[h].getAttribute('data-group') === current.kind);
      if (holds) heads[h].classList.add('has-current');
      else heads[h].classList.remove('has-current');
    }
  };

  /** Rebuild the list only when what it shows changed; a selection move just moves the marker. */
  var syncList = function (selectionMoved) {
    var current = state.id ? byId[state.id] : null;
    if (current && selectionMoved) openGroups[current.kind] = true;
    var opened = [];
    for (var k = 0; k < ORDER.length; k += 1) if (groupOpen(ORDER[k])) opened.push(ORDER[k]);
    var key = catQuery(linkCat()) + '|' + opened.join(',');
    if (key !== listKey) {
      renderList();
      listKey = key;
    } else {
      markCurrent();
    }
  };

  /** Bring the current entry into the list's own viewport after the selection moves elsewhere. */
  var revealCurrent = function () {
    var wrap = doc.querySelector('.master .listwrap');
    var current = doc.querySelector('#artifact-list a[aria-current]');
    if (!wrap || !current) return;
    var top = current.offsetTop;
    var headingRoom = 36;
    if (top - headingRoom < wrap.scrollTop || top + current.offsetHeight > wrap.scrollTop + wrap.clientHeight) {
      wrap.scrollTop = Math.max(0, top - wrap.clientHeight / 3);
    }
  };

  var contextName = function (id) {
    return byId[id] && byId[id].title ? byId[id].title : id;
  };
  var renderChips = function () {
    var host = doc.getElementById('list-chips');
    if (!host) return;
    clear(host);
    var chips = [];
    if (state.cat.k) chips.push(['k', 'Kind: ' + (LABELS[state.cat.k] || state.cat.k)]);
    if (state.cat.s) chips.push(['s', 'Status: ' + state.cat.s]);
    if (state.cat.c) chips.push(['c', 'Context: ' + contextName(state.cat.c)]);
    if (state.cat.f) chips.push(['f', 'Name or ID: “' + state.cat.f + '”']);
    if (state.cat.r && EV) chips.push(['r', 'Recorded results: ' + EV.label(state.cat.r) + ' entries']);
    host.hidden = chips.length === 0;
    for (var i = 0; i < chips.length; i += 1) {
      var chip = el('button', 'chip');
      chip.type = 'button';
      chip.setAttribute('data-clear', chips[i][0]);
      chip.setAttribute('aria-label', 'Remove filter ' + chips[i][1]);
      chip.appendChild(el('span', null, chips[i][1]));
      var x = el('span', 'x');
      x.appendChild(icon('close'));
      chip.appendChild(x);
      host.appendChild(chip);
    }
    if (chips.length > 0) {
      var all = el('button', 'clearall', 'Clear all');
      all.type = 'button';
      all.setAttribute('data-clear', 'all');
      host.appendChild(all);
    }
  };

  var renderRail = function () {
    var rail = doc.getElementById('kind-rail');
    if (!rail) return;
    var current = state.id ? byId[state.id] : null;
    if (!rail.firstChild) {
      for (var k = 0; k < ORDER.length; k += 1) {
        var kind = ORDER[k];
        var count = 0;
        for (var i = 0; i < ARTIFACTS.length; i += 1) if (ARTIFACTS[i].kind === kind) count += 1;
        var b = el('button', 'k-' + kind);
        b.type = 'button';
        b.setAttribute('data-rail', kind);
        b.setAttribute('aria-label', 'Open ' + (LABELS[kind] || kind) + ' (' + count + ')');
        b.title = (LABELS[kind] || kind) + ' (' + count + ')';
        b.appendChild(icon(kind));
        b.appendChild(el('span', 't', TOKENS[kind] || '?'));
        rail.appendChild(b);
      }
    }
    var buttons = rail.querySelectorAll('button[data-rail]');
    for (var r = 0; r < buttons.length; r += 1) {
      if (current && buttons[r].getAttribute('data-rail') === current.kind) buttons[r].setAttribute('aria-current', 'true');
      else buttons[r].removeAttribute('aria-current');
    }
  };

  /* ----------------------------------------------------------------- detail */

  /* A group larger than this starts collapsed. Presentation constant, not a product rule. */
  var COLLAPSE_ABOVE = 8;

  var otherEnd = function (edge, direction) {
    return direction === 'out' ? edge.to : edge.from;
  };

  /**
   * Partition one direction's edges by relationship type, then by the artifact kind at the other
   * end, preserving the compiled graph's edge order within each group so the result is
   * deterministic. The Reader and the Focused Topology share this partition, and its key.
   */
  var groupEdges = function (edges, direction) {
    var groups = [];
    var index = {};
    for (var i = 0; i < edges.length; i += 1) {
      var other = byId[otherEnd(edges[i], direction)];
      var otherKind = other ? other.kind : 'unknown';
      var key = direction + ':' + edges[i].kind + ':' + otherKind;
      if (!index[key]) {
        index[key] = { key: key, relKind: edges[i].kind, kind: otherKind, direction: direction, edges: [] };
        groups.push(index[key]);
      }
      index[key].edges.push(edges[i]);
    }
    return groups;
  };
  var verbOf = function (relKind) {
    return relKind.replace('[].', ' · ').replace(/-/g, ' ');
  };

  var relationshipEntry = function (edge, direction) {
    var otherId = otherEnd(edge, direction);
    var other = byId[otherId];
    var li = el('li');
    li.appendChild(el('span', 'dir', direction === 'out' ? '→' : '←'));
    if (other) li.appendChild(tokenFor(other.kind));
    var link = doc.createElement('a');
    link.href = artifactHref(otherId);
    link.textContent = other && other.title ? other.title : otherId;
    li.appendChild(link);
    li.appendChild(el('span', 'aid mono', otherId));
    return li;
  };
  var memberList = function (edges, direction) {
    var list = el('ul', 'members');
    for (var i = 0; i < edges.length; i += 1) list.appendChild(relationshipEntry(edges[i], direction));
    return list;
  };
  /** Direction, type, kind and count, each as text: the label carries every fact on its own. */
  var groupLabel = function (host, group) {
    var dir = el('span', 'dir', group.direction === 'out' ? '→' : '←');
    dir.setAttribute('aria-hidden', 'true');
    host.appendChild(dir);
    host.appendChild(el('span', 'sr-only', group.direction === 'out' ? 'declares ' : 'referenced by '));
    var verb = el('span', 'verb', verbOf(group.relKind));
    verb.title = group.relKind;
    host.appendChild(verb);
    host.appendChild(tokenFor(group.kind));
    host.appendChild(el('span', 'of', LABELS[group.kind] || group.kind));
    host.appendChild(el('span', 'gcount', group.edges.length));
  };

  var relationshipList = function (host, heading, edges, direction) {
    var h = el('h5');
    h.id = direction === 'out' ? 'rel-out' : 'rel-in';
    h.appendChild(el('span', null, heading));
    h.appendChild(el('span', 'total', edges ? edges.length : 0));
    host.appendChild(h);
    if (!edges || edges.length === 0) {
      host.appendChild(el('p', 'none', 'None.'));
      return;
    }
    var groups = groupEdges(edges, direction);
    /* A lone small group needs no disclosure, but its label still has to state the relationship
       type: the type is required on every entry, and the label is where it is carried. A lone
       *large* group still collapses — whether a group overwhelms the view depends on its size, not
       on how many other groups sit beside it. */
    if (groups.length === 1 && groups[0].edges.length <= COLLAPSE_ABOVE) {
      var solo = el('div', 'relsolo');
      solo.setAttribute('data-key', groups[0].key);
      var only = el('p', 'glabel solo');
      groupLabel(only, groups[0]);
      solo.appendChild(only);
      solo.appendChild(memberList(groups[0].edges, direction));
      host.appendChild(solo);
      return;
    }
    for (var g = 0; g < groups.length; g += 1) {
      var group = groups[g];
      var details = doc.createElement('details');
      details.className = 'relgroup';
      details.setAttribute('data-key', group.key);
      var summary = doc.createElement('summary');
      var label = el('span', 'glabel');
      groupLabel(label, group);
      summary.appendChild(label);
      details.appendChild(summary);
      if (group.edges.length > COLLAPSE_ABOVE) {
        /* Collapsed groups render no members until first opened: a high-degree artifact must not
           pay to build what it immediately hides. */
        details.addEventListener(
          'toggle',
          (function (node, groupEdgesList, dir) {
            return function () {
              if (node.open && !node.querySelector('ul.members')) node.appendChild(memberList(groupEdgesList, dir));
            };
          })(details, group.edges, direction),
        );
      } else {
        details.open = true;
        details.appendChild(memberList(group.edges, direction));
      }
      host.appendChild(details);
    }
  };

  /* Known identifiers written in prose become links; the text itself is never altered. */
  var ID_PATTERN = /[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+/g;
  var linkIdentifiers = function (node) {
    var walker = doc.createTreeWalker(node, 4, null);
    var texts = [];
    var n = walker.nextNode();
    while (n) {
      if (!(n.parentNode && n.parentNode.closest && n.parentNode.closest('a'))) texts.push(n);
      n = walker.nextNode();
    }
    for (var t = 0; t < texts.length; t += 1) {
      var s = texts[t].nodeValue;
      var frag = null;
      var last = 0;
      var m;
      ID_PATTERN.lastIndex = 0;
      while ((m = ID_PATTERN.exec(s))) {
        var id = m[0];
        var before = m.index > 0 ? s.charAt(m.index - 1) : '';
        var after = s.charAt(m.index + id.length);
        if (/[A-Za-z0-9_-]/.test(before) || /[A-Za-z0-9_]/.test(after) || !byId[id]) continue;
        frag = frag || doc.createDocumentFragment();
        frag.appendChild(doc.createTextNode(s.slice(last, m.index)));
        var a = doc.createElement('a');
        a.className = 'idlink';
        a.href = artifactHref(id);
        a.textContent = id;
        a.title = byId[id].title || id;
        frag.appendChild(a);
        last = m.index + id.length;
      }
      if (frag) {
        frag.appendChild(doc.createTextNode(s.slice(last)));
        texts[t].parentNode.replaceChild(frag, texts[t]);
      }
    }
  };
  var metaValue = function (dd, value) {
    var parts = String(value).split(/,\s*/);
    var allKnown = parts.length > 0;
    for (var p = 0; p < parts.length; p += 1) if (!byId[parts[p]]) allKnown = false;
    if (!allKnown) {
      dd.textContent = String(value);
      linkIdentifiers(dd);
      return;
    }
    for (var r = 0; r < parts.length; r += 1) {
      var target = byId[parts[r]];
      var ref = doc.createElement('a');
      ref.className = 'ref';
      ref.href = artifactHref(target.id);
      ref.title = target.title || target.id;
      ref.appendChild(tokenFor(target.kind));
      ref.appendChild(el('span', 'rt', target.title || target.id));
      ref.appendChild(el('span', 'rid', target.id));
      ref.setAttribute('aria-label', (target.title || target.id) + ' (' + target.id + ')');
      dd.appendChild(ref);
    }
  };

  var backlinkFor = function () {
    var p = el('p', 'backlink');
    var back = doc.createElement('a');
    back.setAttribute('href', '#/artifacts' + catQuery(linkCat()));
    var crumbs = [];
    if (state.cat.k) crumbs.push(LABELS[state.cat.k] || state.cat.k);
    if (state.cat.s) crumbs.push(state.cat.s);
    if (state.cat.c) crumbs.push(state.cat.c);
    if (state.cat.f) crumbs.push('filter “' + state.cat.f + '”');
    if (state.cat.r && EV) crumbs.push(EV.label(state.cat.r) + ' entries');
    back.textContent = crumbs.length > 0 ? '← Results · ' + crumbs.join(' · ') : '← All artifacts';
    p.appendChild(back);
    return p;
  };

  var stepTo = function (delta) {
    var list = listed();
    var at = -1;
    for (var i = 0; i < list.length; i += 1) if (list[i].id === state.id) at = i;
    var next = at < 0 ? null : list[at + delta];
    if (next) go({ view: 'artifacts', id: next.id, cat: linkCat() });
  };

  var renderDetail = function () {
    var host = doc.getElementById('detail');
    if (!host) return;
    clear(host);
    if (host.getAttribute('data-shown') !== String(state.id)) {
      host.scrollTop = 0;
      host.setAttribute('data-shown', String(state.id));
    }

    if (state.unknown) {
      var box = el('div', 'unknown');
      box.appendChild(el('h3', 'artifact', 'No such artifact in this Product Explorer'));
      var p = el('p');
      p.appendChild(doc.createTextNode('This Product Explorer does not contain '));
      p.appendChild(el('span', 'aid', state.unknown));
      p.appendChild(
        doc.createTextNode('. The model may have changed since the link was shared, or the identifier may be mistyped.'),
      );
      box.appendChild(p);
      var ways = el('p');
      var toOverview = doc.createElement('a');
      toOverview.href = '#/';
      toOverview.textContent = 'Open the overview';
      var toList = doc.createElement('a');
      toList.href = '#/artifacts';
      toList.textContent = 'browse all artifacts';
      ways.appendChild(toOverview);
      ways.appendChild(doc.createTextNode(' or '));
      ways.appendChild(toList);
      ways.appendChild(doc.createTextNode('.'));
      box.appendChild(ways);
      host.appendChild(box);
      return;
    }

    if (!state.id) {
      host.appendChild(el('p', 'placeholder', 'Select an artifact to read it.'));
      var hint = el('p', 'note');
      hint.appendChild(doc.createTextNode('Pick one from the list, or press '));
      hint.appendChild(el('kbd', null, '/'));
      hint.appendChild(doc.createTextNode(' to search the product.'));
      host.appendChild(hint);
      return;
    }
    var a = byId[state.id];
    if (!a) return;

    var list = listed();
    var at = -1;
    for (var i = 0; i < list.length; i += 1) if (list[i].id === a.id) at = i;
    var pool = at >= 0 ? list : ARTIFACTS;
    var ofKind = [];
    for (var k = 0; k < pool.length; k += 1) if (pool[k].kind === a.kind) ofKind.push(pool[k].id);

    var bar = el('div', 'rbar');
    bar.appendChild(backlinkFor());
    var step = function (delta, label, glyph) {
      var target = at >= 0 ? list[at + delta] : null;
      var b = el('button', 'tbtn');
      b.type = 'button';
      b.setAttribute('data-step', String(delta));
      if (glyph === 'prev') b.appendChild(icon('prev'));
      b.appendChild(el('span', 'lbl', label));
      b.setAttribute('aria-label', label);
      if (glyph === 'next') b.appendChild(icon('chev'));
      if (target) b.title = label + ': ' + (target.title || target.id) + (delta < 0 ? ' (k)' : ' (j)');
      else b.disabled = true;
      bar.appendChild(b);
    };
    step(-1, 'Previous', 'prev');
    step(1, 'Next', 'next');
    bar.appendChild(el('span', 'pos', ofKind.indexOf(a.id) + 1 + ' of ' + ofKind.length + ' ' + (LABELS[a.kind] || a.kind)));
    var copyId = el('button', 'tbtn');
    copyId.type = 'button';
    copyId.setAttribute('data-copy', 'id');
    copyId.appendChild(icon('copy'));
    copyId.appendChild(el('span', 'lbl', 'Copy ID'));
    copyId.setAttribute('aria-label', 'Copy ID');
    bar.appendChild(copyId);
    var copyLink = el('button', 'tbtn');
    copyLink.type = 'button';
    copyLink.setAttribute('data-copy', 'link');
    copyLink.appendChild(icon('link'));
    copyLink.appendChild(el('span', 'lbl', 'Copy link'));
    copyLink.setAttribute('aria-label', 'Copy link');
    bar.appendChild(copyLink);
    var toFocus = doc.createElement('a');
    toFocus.className = 'tbtn';
    toFocus.href = '#/focus/' + a.id;
    toFocus.setAttribute('data-focus', a.id);
    toFocus.title = 'Open the Focus view on ' + a.id + ' (f)';
    toFocus.appendChild(icon('focus'));
    toFocus.appendChild(el('span', 'lbl', 'Focus'));
    toFocus.setAttribute('aria-label', 'Focus');
    bar.appendChild(toFocus);
    host.appendChild(bar);

    var header = doc.createElement('header');
    var idline = el('div', 'idline');
    idline.appendChild(tokenFor(a.kind));
    idline.appendChild(el('span', 'aid', a.id));
    idline.appendChild(el('span', 'kindname', a.kindName));
    idline.appendChild(badgeFor(a.status));
    header.appendChild(idline);
    header.appendChild(el('h3', 'artifact', a.title || a.id));
    if (a.meta && a.meta.length > 0) {
      var dl = el('dl', 'meta');
      for (var mi = 0; mi < a.meta.length; mi += 1) {
        dl.appendChild(el('dt', null, a.meta[mi][0]));
        var dd = el('dd');
        metaValue(dd, a.meta[mi][1]);
        dl.appendChild(dd);
      }
      header.appendChild(dl);
    }
    host.appendChild(header);
    if (lensOn() && a.kind === 'use-case') {
      var lens = el('section', 'mcard lenscard k-' + a.kind);
      lens.setAttribute('aria-label', 'Business lens: ' + (a.title || a.id));
      businessCard(lens, a);
      host.appendChild(lens);
    }

    var nOut = (outgoing[a.id] || []).length;
    var nIn = (incoming[a.id] || []).length;
    var sum = el('p', 'relsum');
    sum.appendChild(el('span', null, 'Relationships:'));
    var toOut = el('button', null, 'Declares ' + nOut);
    toOut.type = 'button';
    toOut.setAttribute('data-jump', 'rel-out');
    sum.appendChild(toOut);
    var toIn = el('button', null, 'Referenced by ' + nIn);
    toIn.type = 'button';
    toIn.setAttribute('data-jump', 'rel-in');
    sum.appendChild(toIn);
    host.appendChild(sum);

    var body = el('div', 'body');
    /* a.body is Markdown already rendered and escaped at generation time. */
    body.innerHTML = a.body;
    linkIdentifiers(body);
    host.appendChild(body);
    if (EV) EV.section(host, a);

    var rels = el('div', 'rels');
    rels.appendChild(el('h4', 'relhead', 'Relationships'));
    relationshipList(rels, 'Declares (references)', outgoing[a.id], 'out');
    relationshipList(rels, 'Referenced by (derived)', incoming[a.id], 'in');
    host.appendChild(rels);
  };

  /* ------------------------------------------------------------------ the maps */

  /* The Columns order, which is also the order the methodology explains a product in. A kind the
     model holds outside it follows, in the generator's kind order. */
  var COLUMN_ORDER = [
    'actor', 'journey', 'use-case', 'bounded-context', 'business-rule', 'domain-term',
    'functional-requirement', 'quality-requirement', 'constraint', 'structured-behaviour',
  ];
  var COLUMNS = [];
  for (var co = 0; co < COLUMN_ORDER.length; co += 1) if (ORDER.indexOf(COLUMN_ORDER[co]) >= 0) COLUMNS.push(COLUMN_ORDER[co]);
  for (var ox = 0; ox < ORDER.length; ox += 1) if (COLUMN_ORDER.indexOf(ORDER[ox]) < 0) COLUMNS.push(ORDER[ox]);
  var colOf = function (kind) {
    return COLUMNS.indexOf(kind);
  };

  /* Direct neighbours, distinct, in compiled edge order. */
  var nbrs = {};
  var nbrSeen = {};
  for (var na = 0; na < ARTIFACTS.length; na += 1) {
    nbrs[ARTIFACTS[na].id] = [];
    nbrSeen[ARTIFACTS[na].id] = {};
  }
  var addNbr = function (from, to) {
    if (!nbrs[from] || nbrSeen[from][to] || from === to) return;
    nbrSeen[from][to] = true;
    nbrs[from].push(to);
  };
  for (var ne = 0; ne < EDGES.length; ne += 1) {
    if (!byId[EDGES[ne].from] || !byId[EDGES[ne].to]) continue;
    addNbr(EDGES[ne].from, EDGES[ne].to);
    addNbr(EDGES[ne].to, EDGES[ne].from);
  }

  /*
   * Use cases and domain terms are grouped by the one bounded context the model records for each.
   * An artifact recording none, or more than one, is still drawn, in a group of its own that sorts
   * last: the grouping degrades, it never drops an artifact.
   */
  var CONTEXT_REL = { 'use-case': 'bounded-context', 'domain-term': 'defined-in' };
  var NO_CONTEXT = '￿none';
  var contextOf = {};
  for (var ca = 0; ca < ARTIFACTS.length; ca += 1) {
    var cart = ARTIFACTS[ca];
    if (!hasOwn(CONTEXT_REL, cart.kind)) continue;
    var found = [];
    var outs = outgoing[cart.id] || [];
    for (var ce = 0; ce < outs.length; ce += 1) {
      if (outs[ce].kind === CONTEXT_REL[cart.kind] && byId[outs[ce].to] && found.indexOf(outs[ce].to) < 0) found.push(outs[ce].to);
    }
    contextOf[cart.id] = found.length === 1 ? found[0] : NO_CONTEXT;
  }
  var groupKey = function (a) {
    return hasOwn(CONTEXT_REL, a.kind) ? contextOf[a.id] : '';
  };
  var contextLabel = function (key) {
    if (key === NO_CONTEXT) return 'No single context';
    return byId[key] && byId[key].title ? byId[key].title : key;
  };

  /*
   * Order inside each kind: by context group, then by the mean position of the artifact's
   * neighbours in the other columns, swept a fixed number of times in alternating directions, ties
   * broken by identifier. Pure arithmetic on the compiled graph: no clock, no randomness.
   */
  var orderByKind = {};
  (function () {
    var cmpGroup = function (a, b) {
      var x = groupKey(a);
      var y = groupKey(b);
      return x < y ? -1 : x > y ? 1 : 0;
    };
    var byIdCmp = function (a, b) {
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    };
    for (var k = 0; k < COLUMNS.length; k += 1) {
      var list = [];
      for (var i = 0; i < ARTIFACTS.length; i += 1) if (ARTIFACTS[i].kind === COLUMNS[k]) list.push(ARTIFACTS[i]);
      list.sort(function (a, b) {
        return cmpGroup(a, b) || byIdCmp(a, b);
      });
      orderByKind[COLUMNS[k]] = list;
    }
    for (var pass = 0; pass < 8; pass += 1) {
      var row = {};
      for (var c = 0; c < COLUMNS.length; c += 1) {
        var members = orderByKind[COLUMNS[c]];
        for (var r = 0; r < members.length; r += 1) row[members[r].id] = (r + 0.5) / members.length;
      }
      for (var s = 0; s < COLUMNS.length; s += 1) {
        var col = pass % 2 ? COLUMNS.length - 1 - s : s;
        var key = {};
        var current = orderByKind[COLUMNS[col]];
        for (var m = 0; m < current.length; m += 1) {
          var near = nbrs[current[m].id];
          var sum = 0;
          var count = 0;
          for (var q = 0; q < near.length; q += 1) {
            if (colOf(byId[near[q]].kind) === col) continue;
            sum += row[near[q]];
            count += 1;
          }
          key[current[m].id] = count > 0 ? sum / count : row[current[m].id];
        }
        current.sort(function (a, b) {
          return cmpGroup(a, b) || key[a.id] - key[b.id] || byIdCmp(a, b);
        });
      }
    }
  })();
  /** Consecutive artifacts of one kind that share a context group (one block when ungrouped). */
  var blocksOf = function (kind) {
    var out = [];
    var list = orderByKind[kind] || [];
    for (var i = 0; i < list.length; i += 1) {
      var g = groupKey(list[i]);
      var last = out[out.length - 1];
      if (last && last.key === g) last.list.push(list[i]);
      else out.push({ key: g, list: [list[i]] });
    }
    return out;
  };

  var svgEl = function (tag, attrs) {
    var node = doc.createElementNS(NS, tag);
    for (var key in attrs) {
      if (hasOwn(attrs, key)) node.setAttribute(key, String(attrs[key]));
    }
    return node;
  };
  /** A horizontal S-curve between the facing sides of two boxes; a loop when they share a column. */
  var curve = function (a, b) {
    var from = a.x <= b.x ? a : b;
    var to = a.x <= b.x ? b : a;
    var x1 = from.x + from.w;
    var y1 = from.y + from.h / 2;
    var x2 = to.x;
    var y2 = to.y + to.h / 2;
    if (from.x === to.x) return 'M' + x1 + ' ' + y1 + ' C' + (x1 + 70) + ' ' + y1 + ', ' + (x1 + 70) + ' ' + y2 + ', ' + x1 + ' ' + y2;
    var mid = (x1 + x2) / 2;
    return 'M' + x1 + ' ' + y1 + ' C' + mid + ' ' + y1 + ', ' + mid + ' ' + y2 + ', ' + x2 + ' ' + y2;
  };
  /** Seeded generator (mulberry32): the Focus view's background is arranged identically every time. */
  var seeded = function (seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  var maps = {};
  ['overview', 'focus', 'columns'].forEach(function (name) {
    maps[name] = { name: name, view: doc.getElementById('map-' + name), plane: null, svg: null, cam: { x: 0, y: 0, k: 1 }, w: 0, h: 0, rects: {}, els: {}, edges: [], key: null, att: null, roving: null, dragged: false };
  });
  /* A phone: maps lay themselves out for the width there, at full label size (FR-EXPLORER-PROJECTIONS). */
  var PHONE_QUERY = '(max-width: 40rem)';
  var isPhone = function () {
    return typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches;
  };
  var resetPlane = function (m, w, h) {
    clear(m.view);
    m.plane = el('div', 'plane');
    m.plane.style.width = w + 'px';
    m.plane.style.height = h + 'px';
    m.svg = svgEl('svg', { class: 'edges', width: w, height: h, 'aria-hidden': 'true', focusable: 'false' });
    m.plane.appendChild(m.svg);
    m.view.appendChild(m.plane);
    m.w = w;
    m.h = h;
    m.rects = {};
    m.els = {};
    m.edges = [];
    m.att = null;
    m.roving = null;
    m.fit = { x: 0, y: 0, w: w, h: h };
  };
  var applyCam = function (m) {
    if (m.plane) m.plane.style.transform = 'translate(' + Math.round(m.cam.x) + 'px, ' + Math.round(m.cam.y) + 'px) scale(' + Math.round(m.cam.k * 1000) / 1000 + ')';
  };
  /* With the business lens on, the card docks to the right of a wide viewport; the camera fits
     the drawing into the room it leaves. */
  var viewSize = function (m) {
    var w = m.view.clientWidth || 1200;
    var docked = state.cat.l === 'b' && w > 900 ? Math.min(416, Math.round(w * 0.4)) + 16 : 0;
    return { w: w - docked, h: m.view.clientHeight || 700 };
  };
  /* Fit the drawing to the viewport. The Columns view fits its width and starts at the top, so its
     boxes stay readable however tall the columns grow. */
  var fitMap = function (m) {
    if (!m.plane) return;
    var box = m.view.parentNode;
    if (m.name === 'overview' && box && box.style) {
      box.style.height = '';
      m.view.style.touchAction = '';
    }
    var size = viewSize(m);
    var pad = isPhone() ? 16 : 24;
    var f = m.fit;
    var kx = (size.w - 2 * pad) / Math.max(1, f.w);
    var ky = (size.h - 2 * pad - 28) / Math.max(1, f.h);
    var k;
    if (isPhone() && m.name === 'columns') {
      /* One column across the width, at the selection's column, otherwise the first. */
      k = Math.max(0.6, Math.min(1.15, (size.w - 2 * pad) / CBOX_W));
      var at = state.id && m.rects[state.id] ? m.rects[state.id].x : f.x;
      m.cam = { x: pad - at * k, y: pad + 42 - f.y * k, k: k };
    } else if (isPhone()) {
      /* Fit the width at no more than full size, from the top; the reader pans down. */
      k = Math.max(0.6, Math.min(1, kx));
      /* Below the zoom controls, so they never cover the first box. */
      m.cam = { x: Math.max(pad, (size.w - f.w * k) / 2) - f.x * k, y: pad + 42 - f.y * k, k: k };
      if (m.name === 'overview') {
        /* The stacked Overview is as tall as its drawing, so the page scrolls past it naturally;
           a vertical swipe scrolls, a sideways drag still pans. */
        if (box && box.style) box.style.height = Math.ceil(pad + 42 + f.h * k + pad) + 'px';
        m.view.style.touchAction = 'pan-y';
      }
    } else if (m.name === 'columns') {
      k = Math.max(0.45, Math.min(1, kx));
      m.cam = { x: Math.max(pad, (size.w - f.w * k) / 2) - f.x * k, y: pad + 18 - f.y * k, k: k };
    } else {
      k = Math.max(0.2, Math.min(m.name === 'focus' ? 1.25 : 1.8, kx, ky));
      m.cam = { x: (size.w - f.w * k) / 2 - f.x * k, y: pad + 22 + Math.max(0, (size.h - 2 * pad - 28 - f.h * k) / 2) - f.y * k, k: k };
    }
    m.fitK = k;
    applyCam(m);
  };
  /* On a phone the Overview lets vertical swipes scroll the page; once zoomed in, the map takes
     them back so every part of the drawing can still be panned to. */
  var syncTouch = function (m) {
    if (m.name === 'overview' && isPhone()) m.view.style.touchAction = m.cam.k > (m.fitK || 0) + 0.01 ? 'none' : 'pan-y';
  };
  var zoomAt = function (m, px, py, factor) {
    var k = Math.max(0.12, Math.min(4, m.cam.k * factor));
    var wx = (px - m.cam.x) / m.cam.k;
    var wy = (py - m.cam.y) / m.cam.k;
    m.cam.k = k;
    m.cam.x = px - wx * k;
    m.cam.y = py - wy * k;
    applyCam(m);
    syncTouch(m);
  };
  var zoomCentre = function (m, factor) {
    var size = viewSize(m);
    zoomAt(m, size.w / 2, size.h / 2, factor);
  };
  /** Pan just enough to bring a drawn rectangle into the viewport. */
  var ensureVisible = function (m, rect) {
    var size = viewSize(m);
    var margin = 32;
    var left = m.cam.x + rect.x * m.cam.k;
    var top = m.cam.y + rect.y * m.cam.k;
    var right = left + rect.w * m.cam.k;
    var bottom = top + rect.h * m.cam.k;
    var dx = 0;
    var dy = 0;
    if (left < margin) dx = margin - left;
    else if (right > size.w - margin) dx = size.w - margin - right;
    if (top < margin) dy = margin - top;
    else if (bottom > size.h - margin) dy = size.h - margin - bottom;
    if (dx || dy) {
      m.cam.x += dx;
      m.cam.y += dy;
      applyCam(m);
    }
  };

  /** One drawn, selectable artifact: a button placed on the plane, named for assistive technology. */
  var placeButton = function (m, cls, id, rect, kind) {
    var b = el('button', cls + ' k-' + kind);
    b.type = 'button';
    b.setAttribute('data-id', id);
    b.setAttribute('tabindex', '-1');
    b.style.left = rect.x + 'px';
    b.style.top = rect.y + 'px';
    b.style.width = rect.w + 'px';
    b.style.height = rect.h + 'px';
    var a = byId[id];
    var name = id + ' — ' + (a.title || id) + ' (' + (LABELS[a.kind] || a.kind) + ')';
    b.setAttribute('aria-label', name);
    b.title = name;
    m.plane.appendChild(b);
    m.rects[id] = rect;
    m.els[id] = b;
    return b;
  };
  var setRoving = function (m, id) {
    if (m.roving && m.els[m.roving]) m.els[m.roving].setAttribute('tabindex', '-1');
    m.roving = id && m.els[id] ? id : null;
    if (m.roving) m.els[m.roving].setAttribute('tabindex', '0');
  };
  /** The tab stop of a map: the selected artifact when it is drawn, otherwise the first one drawn. */
  var defaultRoving = function (m) {
    if (state.id && m.els[state.id]) return state.id;
    for (var k = 0; k < COLUMNS.length; k += 1) {
      var list = orderByKind[COLUMNS[k]];
      for (var i = 0; i < list.length; i += 1) if (m.els[list[i].id]) return list[i].id;
    }
    return null;
  };
  var focusChip = function (m, id) {
    if (!m.els[id]) return;
    setRoving(m, id);
    m.els[id].focus();
    ensureVisible(m, m.rects[id]);
  };
  /** Arrow keys move to the nearest drawn artifact in that direction. */
  var moveFocus = function (m, fromId, key) {
    var r = m.rects[fromId];
    if (!r) return;
    var cx = r.x + r.w / 2;
    var cy = r.y + r.h / 2;
    var best = null;
    var bestScore = Infinity;
    for (var id in m.rects) {
      if (!hasOwn(m.rects, id) || id === fromId || !m.els[id]) continue;
      var o = m.rects[id];
      var dx = o.x + o.w / 2 - cx;
      var dy = o.y + o.h / 2 - cy;
      var primary = key === 'ArrowRight' ? dx : key === 'ArrowLeft' ? -dx : key === 'ArrowDown' ? dy : -dy;
      var secondary = key === 'ArrowRight' || key === 'ArrowLeft' ? dy : dx;
      if (primary <= 1) continue;
      var score = primary + 2 * Math.abs(secondary);
      if (score < bestScore || (score === bestScore && id < best)) {
        best = id;
        bestScore = score;
      }
    }
    if (best) focusChip(m, best);
  };

  /* ---------------------------------------------------- plain-language verbs */

  var PLAIN_KIND = {
    actor: 'actor', journey: 'journey', 'use-case': 'use case', 'bounded-context': 'context',
    'business-rule': 'business rule', 'domain-term': 'term', 'functional-requirement': 'requirement',
    'quality-requirement': 'quality requirement', constraint: 'constraint', 'structured-behaviour': 'behaviour',
  };
  var plainKind = function (kind) {
    return PLAIN_KIND[kind] || (LABELS[kind] || kind).toLowerCase();
  };
  /** What the neighbour is to the focus, in the reader's words rather than the model's. */
  var plainVerb = function (relKind, direction, otherKind) {
    var out = direction === 'out';
    switch (relKind) {
      case 'primary-actor':
        return out ? 'used by' : 'uses this';
      case 'supporting-actors':
        return out ? 'also used by' : 'also uses this';
      case 'steps[].use-case':
        return out ? 'includes' : 'part of';
      case 'governed-by':
        return out ? 'must obey' : 'obeyed by';
      case 'applies-to':
        if (out) return 'applies to';
        return otherKind === 'business-rule' ? 'must obey' : 'must also be';
      case 'uses-terms':
        return out ? 'speaks of' : 'spoken of in';
      case 'bounded-context':
      case 'defined-in':
        return out ? 'part of' : 'contains';
      case 'derived-from':
        return out ? 'comes from' : 'must do';
      case 'illustrates':
        return out ? 'proves' : 'proved by';
      case 'verification[].scenario-ref':
        return out ? 'proved by' : 'proves';
      default:
        return relKind.replace('[].', ' ').replace(/-/g, ' ');
    }
  };
  var lensOn = function () {
    return state.cat.l === 'b';
  };

  /* --------------------------------------------------------------- the cards */

  /* The sections of one rendered body, by heading, as text. The body is the generator's escaped
     Markdown, parsed in an inert template, never attached to the document. */
  var sectionsCache = {};
  var sectionsOf = function (a) {
    if (sectionsCache[a.id]) return sectionsCache[a.id];
    var holder = doc.createElement('template');
    holder.innerHTML = a.body || '';
    var out = { first: null, by: {} };
    var current = null;
    var nodes = holder.content ? holder.content.childNodes : [];
    for (var i = 0; i < nodes.length; i += 1) {
      var node = nodes[i];
      if (node.nodeType !== 1) continue;
      var tag = node.tagName;
      var text = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^H[1-6]$/.test(tag)) {
        current = text;
        out.by[current] = out.by[current] || [];
        continue;
      }
      if (!text) continue;
      if (tag === 'UL' || tag === 'OL') {
        var items = node.querySelectorAll('li');
        for (var li = 0; li < items.length; li += 1) {
          var t = (items[li].textContent || '').replace(/\s+/g, ' ').trim();
          if (t && current) out.by[current].push('• ' + t);
        }
      } else if (current) {
        out.by[current].push(text);
      }
      if (!out.first && tag === 'P') out.first = text;
    }
    sectionsCache[a.id] = out;
    return out;
  };
  var statementOf = function (a) {
    var s = sectionsOf(a);
    var named = s.by.Rule || s.by.Statement || s.by.Definition || s.by.Requirement || s.by.Constraint || s.by.Intent || s.by.Purpose;
    return named && named.length > 0 ? named[0] : s.first;
  };

  var cardEl = doc.getElementById('mcard');
  var cardLink = function (id, text, action) {
    var link = doc.createElement('a');
    link.href = action === 'read' ? artifactHref(id) : '#/focus/' + id;
    link.textContent = text;
    if (action !== 'read') link.title = 'Focus on ' + (byId[id].title || id);
    return link;
  };
  var cardSection = function (host, label, ids, describe, empty) {
    var section = el('section', 'csec');
    section.appendChild(el('h4', null, label));
    if (ids.length === 0) {
      section.appendChild(el('p', 'none', empty || 'None recorded in the model.'));
      host.appendChild(section);
      return;
    }
    var list = el('ul');
    for (var i = 0; i < ids.length; i += 1) {
      var li = el('li');
      li.appendChild(cardLink(ids[i], byId[ids[i]].title || ids[i]));
      if (describe) describe(li, byId[ids[i]]);
      list.appendChild(li);
    }
    section.appendChild(list);
    host.appendChild(section);
  };
  /** Distinct artifacts at the other end of a relationship, filtered by kind, in title order. */
  var related = function (id, relKinds, direction, kinds) {
    var edges = direction === 'out' ? outgoing[id] || [] : incoming[id] || [];
    var out = [];
    for (var i = 0; i < edges.length; i += 1) {
      if (relKinds.indexOf(edges[i].kind) < 0) continue;
      var other = direction === 'out' ? edges[i].to : edges[i].from;
      if (!byId[other] || out.indexOf(other) >= 0) continue;
      if (kinds && kinds.indexOf(byId[other].kind) < 0) continue;
      out.push(other);
    }
    return out.sort(function (x, y) {
      var a = (byId[x].title || x).toLowerCase();
      var b = (byId[y].title || y).toLowerCase();
      return a < b ? -1 : a > b ? 1 : x < y ? -1 : 1;
    });
  };
  var union = function (a, b) {
    var out = a.slice();
    for (var i = 0; i < b.length; i += 1) if (out.indexOf(b[i]) < 0) out.push(b[i]);
    return out;
  };

  /**
   * The business card of a use case. Every sentence is quoted from the embedded data or is a list
   * of titles derived from the compiled graph; nothing is summarised, ranked or invented.
   */
  var businessCard = function (host, a) {
    var head = el('header', 'chead');
    head.appendChild(el('span', 'ckind', 'Use case'));
    head.appendChild(el('h3', 'ctitle', a.title || a.id));
    host.appendChild(head);
    var s = sectionsOf(a);
    var quoted = function (label, lines) {
      var section = el('section', 'csec');
      section.appendChild(el('h4', null, label));
      if (!lines || lines.length === 0) section.appendChild(el('p', 'none', 'Not stated in the model.'));
      for (var i = 0; i < (lines || []).length; i += 1) section.appendChild(el('p', null, lines[i]));
      host.appendChild(section);
    };
    quoted('Goal', s.by.Goal);
    quoted('Trigger', s.by.Trigger);
    var actors = related(a.id, ['primary-actor'], 'out');
    var helpers = related(a.id, ['supporting-actors'], 'out');
    cardSection(host, 'Used by', union(actors, helpers), function (li, other) {
      if (helpers.indexOf(other.id) >= 0 && actors.indexOf(other.id) < 0) li.appendChild(el('span', 'cnote', ' (also)'));
    });
    cardSection(host, 'Part of', related(a.id, ['steps[].use-case'], 'in'), null, 'Not a step of any journey.');
    var rules = union(related(a.id, ['governed-by'], 'out', ['business-rule']), related(a.id, ['applies-to'], 'in', ['business-rule']));
    cardSection(host, 'Must obey', rules, function (li, rule) {
      var statement = statementOf(rule);
      if (statement) li.appendChild(el('p', 'cquote', statement));
    });
    var requirements = related(a.id, ['derived-from'], 'in', ['functional-requirement']);
    var behaviours = related(a.id, ['illustrates'], 'in', ['structured-behaviour']);
    for (var r = 0; r < rules.length; r += 1) behaviours = union(behaviours, related(rules[r], ['illustrates'], 'in', ['structured-behaviour']));
    for (var q = 0; q < requirements.length; q += 1) {
      behaviours = union(behaviours, related(requirements[q], ['verification[].scenario-ref'], 'out', ['structured-behaviour']));
    }
    cardSection(host, 'Proved by', behaviours, function (li, sb) {
      var steps = sb.gwt || {};
      var words = [['Given', steps.given], ['When', steps.when], ['Then', steps.then]];
      var dl = el('dl', 'gwt');
      for (var w = 0; w < words.length; w += 1) {
        if (!words[w][1] || words[w][1].length === 0) continue;
        dl.appendChild(el('dt', null, words[w][0]));
        dl.appendChild(el('dd', null, words[w][1].join('; ')));
      }
      if (dl.firstChild) li.appendChild(dl);
    });
    cardSection(host, 'Must do', requirements);
    cardSection(host, 'Must also be', union(related(a.id, ['applies-to'], 'in', ['quality-requirement']), related(a.id, ['applies-to'], 'in', ['constraint'])), function (li, other) {
      li.appendChild(el('span', 'cnote', ' (' + plainKind(other.kind) + ')'));
    });
    /* The one-hop impact the generator computed with the same rule prodshape impact applies. */
    var reach = (a.q || []).filter(function (id) {
      return byId[id];
    });
    var section = el('section', 'csec');
    section.appendChild(el('h4', null, 'A change here puts in question'));
    if (reach.length === 0) section.appendChild(el('p', 'none', 'Nothing else in the model.'));
    var byKind = {};
    for (var i = 0; i < reach.length; i += 1) (byKind[byId[reach[i]].kind] = byKind[byId[reach[i]].kind] || []).push(reach[i]);
    for (var k = 0; k < COLUMNS.length; k += 1) {
      var ids = byKind[COLUMNS[k]];
      if (!ids) continue;
      var p = el('p', 'creach');
      p.appendChild(el('span', 'cnote', ids.length + ' ' + plainKind(COLUMNS[k]) + (ids.length === 1 ? '' : 's') + ': '));
      for (var j = 0; j < ids.length; j += 1) {
        if (j > 0) p.appendChild(doc.createTextNode(', '));
        p.appendChild(cardLink(ids[j], byId[ids[j]].title || ids[j]));
      }
      section.appendChild(p);
    }
    host.appendChild(section);
    var foot = el('p', 'cfoot');
    foot.appendChild(cardLink(a.id, 'Read the full use case', 'read'));
    host.appendChild(foot);
  };
  /** Any other artifact through the lens: title, plain kind and its first authored statement. */
  var plainCard = function (host, a) {
    var head = el('header', 'chead');
    var kind = plainKind(a.kind);
    head.appendChild(el('span', 'ckind', kind.charAt(0).toUpperCase() + kind.slice(1)));
    head.appendChild(el('h3', 'ctitle', a.title || a.id));
    host.appendChild(head);
    var statement = statementOf(a);
    if (statement) host.appendChild(el('p', 'cquote', statement));
    var foot = el('p', 'cfoot');
    foot.appendChild(cardLink(a.id, 'Focus', 'focus'));
    foot.appendChild(doc.createTextNode(' · '));
    foot.appendChild(cardLink(a.id, 'Read', 'read'));
    host.appendChild(foot);
  };
  /** The engineering summary: identity, status, relationship counts and the two next steps. */
  var summaryCard = function (host, a, interactive) {
    var idline = el('div', 'idline');
    idline.appendChild(tokenFor(a.kind));
    idline.appendChild(el('span', 'aid', a.id));
    idline.appendChild(badgeFor(a.status));
    host.appendChild(idline);
    host.appendChild(el('h3', 'ctitle', a.title || a.id));
    var nOut = (outgoing[a.id] || []).length;
    var nIn = (incoming[a.id] || []).length;
    host.appendChild(el('p', 'cnote', 'Declares ' + nOut + ' · referenced by ' + nIn + ' · ' + nbrs[a.id].length + ' direct neighbours'));
    if (interactive) {
      var foot = el('p', 'cfoot');
      foot.appendChild(cardLink(a.id, 'Focus', 'focus'));
      foot.appendChild(doc.createTextNode(' · '));
      foot.appendChild(cardLink(a.id, 'Read', 'read'));
      host.appendChild(foot);
    }
  };
  var fillCard = function (host, a, interactive) {
    clear(host);
    host.className = host.className.replace(/\bk-\S+/g, '').trim() + ' k-' + a.kind;
    if (lensOn() && a.kind === 'use-case') businessCard(host, a);
    else if (lensOn()) plainCard(host, a);
    else summaryCard(host, a, interactive);
  };
  /* The card follows the reader's attention, and falls back to the selection the map shows. */
  var showCard = function (m) {
    if (!cardEl) return;
    var id = m.att || (state.id && (m.els[state.id] || m.name === 'focus') ? state.id : null);
    if (!id || !byId[id] || state.view !== m.name) {
      cardEl.hidden = true;
      return;
    }
    var passive = Boolean(m.att) && m.att !== state.id;
    var key = id + '|' + passive + '|' + (state.cat.l || '');
    cardEl.hidden = false;
    if (passive) cardEl.setAttribute('data-passive', '');
    else cardEl.removeAttribute('data-passive');
    if (cardEl.getAttribute('data-key') === key) return;
    cardEl.setAttribute('data-key', key);
    cardEl.setAttribute('aria-label', (byId[id].title || id) + ' — summary');
    fillCard(cardEl, byId[id], !passive);
    /* On a phone the card can be folded to its title, so it never hides the map it describes. */
    var fold = el('button', 'iconbtn cardfold');
    fold.type = 'button';
    fold.appendChild(icon('chev'));
    var syncFold = function () {
      if (cardFolded) cardEl.setAttribute('data-folded', '');
      else cardEl.removeAttribute('data-folded');
      fold.setAttribute('aria-expanded', String(!cardFolded));
      fold.setAttribute('aria-label', cardFolded ? 'Show the whole summary' : 'Fold the summary to its title');
    };
    fold.addEventListener('click', function () {
      cardFolded = !cardFolded;
      syncFold();
    });
    cardEl.insertBefore(fold, cardEl.firstChild);
    syncFold();
  };
  var cardFolded = false;

  /* --------------------------------------------------------------- lighting */

  var lightMap = function (m) {
    if (!m.plane) return;
    var focusMode = m.name === 'focus';
    var id = m.att || (!focusMode && state.id && m.els[state.id] ? state.id : null);
    var near = null;
    if (id) {
      near = {};
      near[id] = true;
      if (focusMode) near[state.id] = true;
      else for (var n = 0; n < nbrs[id].length; n += 1) near[nbrs[id][n]] = true;
    }
    if (near) m.view.setAttribute('data-attending', '');
    else m.view.removeAttribute('data-attending');
    for (var key in m.els) {
      if (!hasOwn(m.els, key)) continue;
      var lit = Boolean(near && near[key]);
      m.els[key].classList.toggle('lit', lit);
      if (key === state.id) m.els[key].setAttribute('aria-current', 'true');
      else m.els[key].removeAttribute('aria-current');
      m.els[key].classList.toggle('sel', key === state.id && !focusMode);
    }
    if (m.name === 'overview') {
      /* The Overview draws relationship lines only for the artifact the reader attends to. */
      while (m.svg.firstChild) m.svg.removeChild(m.svg.firstChild);
      if (id) {
        var touching = (outgoing[id] || []).concat(incoming[id] || []);
        for (var t = 0; t < touching.length; t += 1) {
          var ra = m.rects[touching[t].from];
          var rb = m.rects[touching[t].to];
          if (!ra || !rb) continue;
          m.svg.appendChild(svgEl('path', { d: curve(ra, rb), class: 'lit k-' + byId[touching[t].from].kind }));
        }
      }
    } else {
      for (var e = 0; e < m.edges.length; e += 1) {
        var edge = m.edges[e];
        var on = Boolean(id) && (focusMode ? edge.id === id : edge.from === id || edge.to === id);
        edge.path.classList.toggle('lit', on);
      }
    }
    showCard(m);
  };
  var setAttention = function (m, id) {
    if (m.att === id) return;
    m.att = id;
    lightMap(m);
  };

  /* --------------------------------------------------------------- overview */

  var CHIP_W = 132;
  var CHIP_H = 26;
  var CHIP_PX = 138;
  var CHIP_PY = 32;
  var CTX_H = 18;
  var TILE_PAD = 10;
  var TILE_HEAD = 32;
  var TILE_GAP = 16;

  var buildOverviewMap = function () {
    var m = maps.overview;
    var phone = isPhone();
    var builtKey = 'built|' + (phone ? 'phone' : 'wide');
    if (!m.view || m.key === builtKey) return false;
    m.key = builtKey;
    var tiles = [];
    var area = 0;
    for (var k = 0; k < COLUMNS.length; k += 1) {
      var kind = COLUMNS[k];
      var n = orderByKind[kind].length;
      var cols = Math.max(1, Math.min(phone ? 2 : 8, Math.round(Math.sqrt(n))));
      var blocks = blocksOf(kind);
      var grouped = hasOwn(CONTEXT_REL, kind);
      var h = TILE_HEAD;
      for (var b = 0; b < blocks.length; b += 1) h += (grouped ? CTX_H : 0) + Math.ceil(blocks[b].list.length / cols) * CHIP_PY;
      h += 6;
      var w = cols * CHIP_PX - (CHIP_PX - CHIP_W) + 2 * TILE_PAD;
      w = Math.max(w, 200);
      tiles.push({ kind: kind, cols: cols, blocks: blocks, grouped: grouped, w: w, h: h });
      area += (w + TILE_GAP) * (h + TILE_GAP);
    }
    /* Tiles flow in Columns order into rows of a width chosen from their total area alone, so the
       arrangement does not depend on the viewport; the camera fits it to whatever screen it meets. */
    var widest = 0;
    for (var t0 = 0; t0 < tiles.length; t0 += 1) widest = Math.max(widest, tiles[t0].w);
    /* On a phone the row target is the widest tile, so the tiles stack in one column. */
    var target = phone ? widest : Math.max(widest, Math.sqrt(area * 3.2));
    var x = 0;
    var y = 0;
    var rowH = 0;
    var width = 0;
    for (var t = 0; t < tiles.length; t += 1) {
      if (x > 0 && x + tiles[t].w > target) {
        x = 0;
        y += rowH + TILE_GAP;
        rowH = 0;
      }
      tiles[t].x = x;
      tiles[t].y = y;
      x += tiles[t].w + TILE_GAP;
      width = Math.max(width, x - TILE_GAP);
      rowH = Math.max(rowH, tiles[t].h);
    }
    var height = y + rowH;
    /* Tiles in one row share its height, so the grid reads as one surface. */
    for (var s = 0; s < tiles.length; s += 1) {
      var rowBottom = 0;
      for (var u = 0; u < tiles.length; u += 1) if (tiles[u].y === tiles[s].y) rowBottom = Math.max(rowBottom, tiles[u].h);
      tiles[s].h = rowBottom;
    }
    resetPlane(m, width, height);
    for (var i = 0; i < tiles.length; i += 1) {
      var tile = tiles[i];
      var box = el('div', 'tile k-' + tile.kind);
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', (LABELS[tile.kind] || tile.kind) + ', ' + orderByKind[tile.kind].length);
      box.style.left = tile.x + 'px';
      box.style.top = tile.y + 'px';
      box.style.width = tile.w + 'px';
      box.style.height = tile.h + 'px';
      var head = el('div', 'tile-h');
      head.appendChild(tokenFor(tile.kind));
      head.appendChild(el('span', null, LABELS[tile.kind] || tile.kind));
      head.appendChild(el('span', 'n', orderByKind[tile.kind].length));
      box.appendChild(head);
      m.plane.appendChild(box);
      var cy = tile.y + TILE_HEAD;
      for (var bl = 0; bl < tile.blocks.length; bl += 1) {
        var block = tile.blocks[bl];
        if (tile.grouped) {
          var ctx = el('div', 'ctx', contextLabel(block.key));
          ctx.style.left = tile.x + TILE_PAD + 'px';
          ctx.style.top = cy + 'px';
          ctx.style.width = tile.w - 2 * TILE_PAD + 'px';
          m.plane.appendChild(ctx);
          cy += CTX_H;
        }
        for (var c = 0; c < block.list.length; c += 1) {
          var a = block.list[c];
          var rect = { x: tile.x + TILE_PAD + (c % tile.cols) * CHIP_PX, y: cy + Math.floor(c / tile.cols) * CHIP_PY, w: CHIP_W, h: CHIP_H };
          var chip = placeButton(m, 'mchip', a.id, rect, a.kind);
          chip.textContent = a.id.replace(/^[A-Z][A-Z0-9]*-/, '');
        }
        cy += Math.ceil(block.list.length / tile.cols) * CHIP_PY;
      }
    }
    return true;
  };

  /* ------------------------------------------------------------- focus view */

  var FBOX_W = 244;
  var FBOX_H = 64;
  var FBOX_GAP = 8;
  var FHEAD = 26;
  var FGROUP_GAP = 16;
  var CENTRE_W = 288;
  var CENTRE_H = 104;
  var SIDE_GAP = 150;
  var DENSE = 12;
  var DOT_W = 22;
  var DOT_H = 12;
  var focusTrail = [];

  /** The kinds whose disclosure the reader flipped, as the address carries them. */
  var toggledKinds = function () {
    return state.cat.x ? String(state.cat.x).split(',') : [];
  };
  var groupCollapsed = function (kind, size) {
    var flipped = toggledKinds().indexOf(kind) >= 0;
    var dense = size > DENSE;
    return flipped ? !dense : dense;
  };
  var toggleGroup = function (kind) {
    var list = toggledKinds();
    var at = list.indexOf(kind);
    if (at >= 0) list.splice(at, 1);
    else list.push(kind);
    list.sort();
    catalogChanged({ x: list.length > 0 ? list.join(',') : null });
  };

  /** The focus's neighbours, one entry per artifact, carrying every relationship that joins them. */
  var relationsOf = function (id) {
    var by = {};
    var order = [];
    var add = function (edge, direction) {
      var other = direction === 'out' ? edge.to : edge.from;
      if (!byId[other] || other === id) return;
      if (!by[other]) {
        by[other] = { id: other, links: [] };
        order.push(other);
      }
      by[other].links.push({ relKind: edge.kind, direction: direction });
    };
    var outs = outgoing[id] || [];
    var ins = incoming[id] || [];
    for (var i = 0; i < outs.length; i += 1) add(outs[i], 'out');
    for (var j = 0; j < ins.length; j += 1) add(ins[j], 'in');
    order.sort();
    return order.map(function (other) {
      return by[other];
    });
  };
  var relationLabel = function (rel) {
    var seen = [];
    for (var i = 0; i < rel.links.length; i += 1) {
      var link = rel.links[i];
      var text = lensOn()
        ? plainVerb(link.relKind, link.direction, byId[rel.id].kind)
        : link.direction === 'out'
          ? link.relKind + ' →'
          : '← ' + link.relKind;
      if (seen.indexOf(text) < 0) seen.push(text);
    }
    return seen.join(', ');
  };
  var boxContent = function (b, a, relText) {
    b.appendChild(icon(a.kind));
    if (!lensOn()) b.appendChild(el('span', 'bid', a.id));
    else b.appendChild(el('span', 'bkind', plainKind(a.kind)));
    b.appendChild(el('span', 'bt', a.title || a.id));
    if (relText) b.appendChild(el('span', 'rel', relText));
  };

  var focusGroupHead = function (m, group, hr) {
    var head = el('button', 'fgroup k-' + group.kind);
    head.type = 'button';
    head.setAttribute('data-group', group.kind);
    head.setAttribute('aria-expanded', String(!group.collapsed));
    head.setAttribute('aria-label', (group.collapsed ? 'Expand ' : 'Collapse ') + (LABELS[group.kind] || group.kind) + ', ' + group.list.length);
    head.style.left = hr.x + 'px';
    head.style.top = hr.y + 'px';
    head.style.width = hr.w + 'px';
    head.style.height = hr.h + 'px';
    var chev = el('span', 'chev');
    chev.appendChild(icon('chev'));
    head.appendChild(chev);
    head.appendChild(tokenFor(group.kind));
    head.appendChild(el('span', 'lbl', LABELS[group.kind] || group.kind));
    head.appendChild(el('span', 'n', group.list.length));
    m.plane.appendChild(head);
  };
  var focusNeighbourBox = function (m, rel, rect) {
    var na = byId[rel.id];
    var b = placeButton(m, 'fbox', rel.id, rect, na.kind);
    var relText = relationLabel(rel);
    boxContent(b, na, relText);
    var more = nbrs[rel.id].length - 1;
    if (more > 0) {
      var mo = el('span', 'more', '+' + more);
      mo.title = more + ' other direct neighbour' + (more === 1 ? '' : 's');
      b.appendChild(mo);
    }
    b.setAttribute('aria-label', (lensOn() ? '' : na.id + ' — ') + (na.title || na.id) + ' (' + (LABELS[na.kind] || na.kind) + '), ' + relText + (more > 0 ? ', ' + more + ' other neighbours' : ''));
  };
  var focusCentreBox = function (m, id, centre, rect, count) {
    var cb = placeButton(m, 'fbox centre', id, rect, centre.kind);
    boxContent(cb, centre, null);
    cb.setAttribute('aria-label', (lensOn() ? '' : id + ' — ') + (centre.title || id) + ' (' + (LABELS[centre.kind] || centre.kind) + '), the focus, ' + count + ' direct neighbours. Enter opens it in the Reader.');
  };
  var PHONE_W = 280;
  var SPINE = 14;
  var drawPhoneFocus = function (m, id, centre, rels, groups, heightOf) {
    var H = CENTRE_H + 28 + heightOf(groups);
    var ox = SPINE + 8;
    resetPlane(m, ox + PHONE_W + 8, H + 8);
    m.fit = { x: 0, y: 0, w: ox + PHONE_W + 8, h: H + 8 };
    var cRect = { x: ox, y: 0, w: PHONE_W, h: CENTRE_H };
    var placed = [];
    var gy = CENTRE_H + 28;
    for (var g = 0; g < groups.length; g += 1) {
      var group = groups[g];
      var hr = { x: ox, y: gy, w: PHONE_W, h: FHEAD };
      focusGroupHead(m, group, hr);
      gy += FHEAD + 6;
      for (var gm = 0; gm < group.list.length; gm += 1) {
        if (group.collapsed) {
          placed.push({ rel: group.list[gm], rect: hr, box: false });
          continue;
        }
        placed.push({ rel: group.list[gm], rect: { x: ox, y: gy, w: PHONE_W, h: FBOX_H }, box: true });
        gy += FBOX_H + FBOX_GAP;
      }
      gy += FGROUP_GAP;
    }
    var sx = ox - SPINE;
    var from = cRect.y + cRect.h / 2;
    for (var p = 0; p < placed.length; p += 1) {
      var other = byId[placed[p].rel.id];
      var r = placed[p].rect;
      var d = 'M ' + ox + ' ' + from + ' H ' + sx + ' V ' + (r.y + r.h / 2) + ' H ' + r.x;
      var path = svgEl('path', { d: d, class: 'k-' + other.kind });
      m.svg.appendChild(path);
      m.edges.push({ id: other.id, path: path });
    }
    for (var q = 0; q < placed.length; q += 1) if (placed[q].box) focusNeighbourBox(m, placed[q].rel, placed[q].rect);
    focusCentreBox(m, id, centre, cRect, rels.length);
    renderTrail();
  };

  var buildFocusView = function () {
    var m = maps.focus;
    var id = state.id;
    var centre = byId[id];
    if (!m.view || !centre) return false;
    var phone = isPhone();
    var key = id + '|' + (state.cat.x || '') + '|' + (state.cat.l || '') + '|' + (phone ? 'phone' : 'wide');
    if (m.key === key) return false;
    var refocused = !m.key || m.key.split('|')[0] !== id;
    m.key = key;
    if (focusTrail[focusTrail.length - 1] !== id) focusTrail.push(id);
    if (focusTrail.length > 8) focusTrail.shift();

    var rels = relationsOf(id);
    var cc = colOf(centre.kind);
    var sides = { left: [], right: [] };
    for (var k = 0; k < COLUMNS.length; k += 1) {
      var kind = COLUMNS[k];
      var members = rels.filter(function (r) {
        return byId[r.id].kind === kind;
      });
      if (members.length === 0) continue;
      (k < cc ? sides.left : sides.right).push({ kind: kind, list: members, collapsed: groupCollapsed(kind, members.length) });
    }
    if (phone) {
      /* One column: the focus on top, its groups beneath it in the Columns order, every neighbour
         joined to it by an elbow from a spine at the left. No background marks. */
      sides = { left: [], right: sides.left.concat(sides.right) };
    }
    var heightOf = function (groups) {
      var h = 0;
      for (var g = 0; g < groups.length; g += 1) h += FHEAD + 6 + (groups[g].collapsed ? 0 : groups[g].list.length * (FBOX_H + FBOX_GAP)) + FGROUP_GAP;
      return groups.length > 0 ? h - FGROUP_GAP : 0;
    };
    if (phone) {
      drawPhoneFocus(m, id, centre, rels, sides.right, heightOf);
      return refocused;
    }
    var H = Math.max(heightOf(sides.left), heightOf(sides.right), CENTRE_H + 40);
    var LX = 0;
    var CX = FBOX_W + SIDE_GAP;
    var RX = CX + CENTRE_W + SIDE_GAP;
    var W = RX + FBOX_W;

    /* The rest of the model sits in a ring of slots around the content, assigned in a seeded
       shuffle: every other artifact is placed, and placed identically every time. */
    var around = { };
    around[id] = true;
    for (var r0 = 0; r0 < rels.length; r0 += 1) around[rels[r0].id] = true;
    var rest = [];
    for (var ra = 0; ra < COLUMNS.length; ra += 1) {
      var ofKind = orderByKind[COLUMNS[ra]];
      for (var rb = 0; rb < ofKind.length; rb += 1) if (!around[ofKind[rb].id]) rest.push(ofKind[rb]);
    }
    var margin = 120;
    var slots = [];
    var cellW = DOT_W + 14;
    var cellH = DOT_H + 14;
    while (true) {
      slots = [];
      for (var sy = -margin; sy + DOT_H <= H + margin; sy += cellH) {
        for (var sx = -margin; sx + DOT_W <= W + margin; sx += cellW) {
          if (sx > -40 && sx < W + 40 - DOT_W && sy > -36 && sy < H + 36 - DOT_H) continue;
          slots.push({ x: sx, y: sy });
        }
      }
      if (slots.length >= rest.length * 2 || margin > 4000) break;
      margin += 80;
    }
    var rnd = seeded(7);
    for (var sh = slots.length - 1; sh > 0; sh -= 1) {
      var pick = Math.floor(rnd() * (sh + 1));
      var tmp = slots[sh];
      slots[sh] = slots[pick];
      slots[pick] = tmp;
    }

    resetPlane(m, W + 2 * margin, H + 2 * margin);
    var ox = margin;
    var oy = margin;
    /* The camera fits the focus and its neighbours; the background spills past the edges. */
    m.fit = { x: ox - 40, y: oy - 20, w: W + 80, h: H + 40 };
    for (var d = 0; d < rest.length && d < slots.length; d += 1) {
      placeButton(m, 'dot', rest[d].id, { x: ox + slots[d].x, y: oy + slots[d].y, w: DOT_W, h: DOT_H }, rest[d].kind);
    }

    var cRect = { x: ox + CX, y: oy + (H - CENTRE_H) / 2, w: CENTRE_W, h: CENTRE_H };
    var placed = [];
    var sideList = [['left', sides.left, ox + LX], ['right', sides.right, ox + RX]];
    for (var sd = 0; sd < sideList.length; sd += 1) {
      var groups = sideList[sd][1];
      var gx = sideList[sd][2];
      var gy = oy + (H - heightOf(groups)) / 2;
      for (var g = 0; g < groups.length; g += 1) {
        var group = groups[g];
        var hr = { x: gx, y: gy, w: FBOX_W, h: FHEAD };
        focusGroupHead(m, group, hr);
        gy += FHEAD + 6;
        for (var gm = 0; gm < group.list.length; gm += 1) {
          if (group.collapsed) {
            placed.push({ rel: group.list[gm], rect: hr, box: false });
            continue;
          }
          placed.push({ rel: group.list[gm], rect: { x: gx, y: gy, w: FBOX_W, h: FBOX_H }, box: true });
          gy += FBOX_H + FBOX_GAP;
        }
        gy += FGROUP_GAP;
      }
    }
    /* Lines first, so the boxes sit on top. A collapsed group draws one line per member to its
       heading, so the count of lines always equals the count of neighbours. */
    for (var p = 0; p < placed.length; p += 1) {
      var other = byId[placed[p].rel.id];
      var path = svgEl('path', { d: curve(placed[p].rect, cRect), class: 'k-' + other.kind });
      m.svg.appendChild(path);
      m.edges.push({ id: other.id, path: path });
    }
    for (var q = 0; q < placed.length; q += 1) if (placed[q].box) focusNeighbourBox(m, placed[q].rel, placed[q].rect);
    focusCentreBox(m, id, centre, cRect, rels.length);
    renderTrail();
    return refocused;
  };

  var renderTrail = function () {
    var host = doc.getElementById('focus-trail');
    if (!host) return;
    clear(host);
    var list = el('ol');
    var home = el('li');
    var toOverview = doc.createElement('a');
    toOverview.href = '#/overview/' + state.id;
    toOverview.textContent = 'Overview';
    home.appendChild(toOverview);
    list.appendChild(home);
    var shownTrail = focusTrail.slice(-6);
    for (var i = 0; i < shownTrail.length; i += 1) {
      var tid = shownTrail[i];
      var li = el('li');
      var label = lensOn() ? byId[tid].title || tid : tid;
      if (i === shownTrail.length - 1) {
        var here = el('span', lensOn() ? null : 'mono', label);
        here.setAttribute('aria-current', 'page');
        li.appendChild(here);
      } else {
        var link = doc.createElement('a');
        link.href = '#/focus/' + tid;
        link.textContent = label;
        if (!lensOn()) link.className = 'mono';
        li.appendChild(link);
      }
      list.appendChild(li);
    }
    host.appendChild(list);
  };

  /* ----------------------------------------------------------- columns view */

  var CBOX_W = 262;
  var CBOX_H = 48;
  var CPITCH = 58;
  var COL_PITCH = 322;
  var CTOP = 44;

  var buildColumnsView = function () {
    var m = maps.columns;
    var key = 'built|' + (state.cat.l || '') + '|' + (isPhone() ? 'phone' : 'wide');
    if (!m.view || m.key === key) return false;
    m.key = key;
    var placedAt = [];
    var labels = [];
    var height = 0;
    for (var c = 0; c < COLUMNS.length; c += 1) {
      var kind = COLUMNS[c];
      var x = c * COL_PITCH;
      var y = CTOP;
      var blocks = blocksOf(kind);
      var grouped = hasOwn(CONTEXT_REL, kind);
      for (var b = 0; b < blocks.length; b += 1) {
        if (grouped) {
          labels.push({ x: x, y: y, text: contextLabel(blocks[b].key) });
          y += CTX_H + 2;
        }
        for (var i = 0; i < blocks[b].list.length; i += 1) {
          placedAt.push({ a: blocks[b].list[i], rect: { x: x, y: y, w: CBOX_W, h: CBOX_H } });
          y += CPITCH;
        }
        if (grouped) y += 8;
      }
      height = Math.max(height, y);
    }
    resetPlane(m, Math.max(CBOX_W, (COLUMNS.length - 1) * COL_PITCH + CBOX_W), height);
    for (var h = 0; h < COLUMNS.length; h += 1) {
      var head = el('div', 'colhead k-' + COLUMNS[h]);
      head.style.left = h * COL_PITCH + 'px';
      head.style.top = '0px';
      head.style.width = CBOX_W + 'px';
      head.appendChild(tokenFor(COLUMNS[h]));
      head.appendChild(el('span', null, LABELS[COLUMNS[h]] || COLUMNS[h]));
      head.appendChild(el('span', 'n', orderByKind[COLUMNS[h]].length));
      m.plane.appendChild(head);
    }
    for (var l = 0; l < labels.length; l += 1) {
      var ctx = el('div', 'ctx', labels[l].text);
      ctx.style.left = labels[l].x + 'px';
      ctx.style.top = labels[l].y + 'px';
      ctx.style.width = CBOX_W + 'px';
      m.plane.appendChild(ctx);
    }
    var rects = {};
    for (var p = 0; p < placedAt.length; p += 1) rects[placedAt[p].a.id] = placedAt[p].rect;
    for (var e = 0; e < EDGES.length; e += 1) {
      var ra = rects[EDGES[e].from];
      var rb = rects[EDGES[e].to];
      if (!ra || !rb) continue;
      var path = svgEl('path', { d: curve(ra, rb), class: 'k-' + byId[EDGES[e].from].kind });
      m.svg.appendChild(path);
      m.edges.push({ from: EDGES[e].from, to: EDGES[e].to, path: path });
    }
    for (var q = 0; q < placedAt.length; q += 1) {
      var a = placedAt[q].a;
      var box = placeButton(m, 'fbox cbox', a.id, placedAt[q].rect, a.kind);
      boxContent(box, a, null);
    }
    return true;
  };

  /* -------------------------------------------------------------- map events */

  var activeMap = function () {
    return maps[state.view] || null;
  };
  /* The selection, or else the first artifact by identifier of the first kind in the Columns order. */
  var defaultFocusId = function () {
    if (state.id && byId[state.id]) return state.id;
    for (var k = 0; k < COLUMNS.length; k += 1) {
      for (var i = 0; i < ARTIFACTS.length; i += 1) if (ARTIFACTS[i].kind === COLUMNS[k]) return ARTIFACTS[i].id;
    }
    return null;
  };
  var focusOn = function (id) {
    if (byId[id]) go({ view: 'focus', id: id, cat: catWith(state.cat, { x: null }) });
  };
  var readArtifact = function (id) {
    if (byId[id]) go({ view: 'artifacts', id: id, cat: linkCat() });
  };
  var selectInColumns = function (id) {
    go({ view: 'columns', id: id && id !== state.id ? id : null, cat: state.cat });
  };
  /** What choosing an artifact does on each map: the Overview and the Focus view focus it; the
      Columns view selects it; the Focus view's centre opens the Reader. */
  var activate = function (m, id) {
    if (m.name === 'columns') selectInColumns(id);
    else if (m.name === 'focus' && id === state.id) readArtifact(id);
    else focusOn(id);
  };

  var wireMap = function (m) {
    var view = m.view;
    if (!view) return;
    var pointers = {};
    var count = 0;
    var start = null;
    var last = null;
    var pinch = null;
    var spread = function () {
      var ids = Object.keys(pointers);
      if (ids.length < 2) return null;
      var a = pointers[ids[0]];
      var b = pointers[ids[1]];
      return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    var move = function (ev) {
      if (!hasOwn(pointers, String(ev.pointerId))) return;
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var box = view.getBoundingClientRect();
      if (count >= 2) {
        var now = spread();
        if (pinch && now) {
          zoomAt(m, now.x - box.left, now.y - box.top, now.d / pinch.d);
          m.cam.x += now.x - pinch.x;
          m.cam.y += now.y - pinch.y;
          applyCam(m);
        }
        pinch = now;
        m.dragged = true;
        return;
      }
      if (!m.dragged && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 5) return;
      if (!m.dragged) view.setAttribute('data-dragging', '');
      m.dragged = true;
      m.cam.x += ev.clientX - last.x;
      m.cam.y += ev.clientY - last.y;
      last = { x: ev.clientX, y: ev.clientY };
      applyCam(m);
    };
    var up = function (ev) {
      if (!hasOwn(pointers, String(ev.pointerId))) return;
      delete pointers[ev.pointerId];
      count -= 1;
      pinch = count >= 2 ? spread() : null;
      if (count > 0) return;
      view.removeAttribute('data-dragging');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.setTimeout(function () {
        m.dragged = false;
      }, 0);
    };
    view.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      count += 1;
      if (count === 1) {
        start = { x: ev.clientX, y: ev.clientY };
        last = start;
        m.dragged = false;
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      } else {
        pinch = spread();
      }
    });
    view.addEventListener(
      'wheel',
      function (ev) {
        ev.preventDefault();
        var box = view.getBoundingClientRect();
        zoomAt(m, ev.clientX - box.left, ev.clientY - box.top, Math.exp(-ev.deltaY * 0.0015));
      },
      { passive: false },
    );
    var idAt = function (target) {
      var hit = target instanceof Element ? target.closest('[data-id]') : null;
      return hit && view.contains(hit) ? hit.getAttribute('data-id') : null;
    };
    view.addEventListener('mouseover', function (ev) {
      if (count === 0) setAttention(m, idAt(ev.target));
    });
    view.addEventListener('mouseleave', function () {
      if (!view.contains(doc.activeElement) || doc.activeElement === view) setAttention(m, null);
    });
    view.addEventListener('focusin', function (ev) {
      var id = idAt(ev.target);
      if (id) setRoving(m, id);
      setAttention(m, id);
    });
    view.addEventListener('focusout', function (ev) {
      if (!ev.relatedTarget || !view.contains(ev.relatedTarget)) setAttention(m, null);
    });
    view.addEventListener('click', function (ev) {
      if (m.dragged) return;
      var target = ev.target instanceof Element ? ev.target : null;
      var group = target ? target.closest('[data-group]') : null;
      if (group) {
        var kind = group.getAttribute('data-group');
        toggleGroup(kind);
        var again = view.querySelector('[data-group="' + kind + '"]');
        if (again) again.focus();
        return;
      }
      var id = idAt(target);
      if (id) activate(m, id);
      else if (m.name === 'columns' && state.id) selectInColumns(null);
    });
    view.addEventListener('dblclick', function (ev) {
      var id = idAt(ev.target);
      if (id && m.name === 'columns' && !m.dragged) focusOn(id);
    });
    view.addEventListener('keydown', function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var id = idAt(ev.target);
      var arrow = ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'ArrowUp' || ev.key === 'ArrowDown';
      if (ev.target === view) {
        if (arrow) {
          var step = 60;
          m.cam.x += ev.key === 'ArrowLeft' ? step : ev.key === 'ArrowRight' ? -step : 0;
          m.cam.y += ev.key === 'ArrowUp' ? step : ev.key === 'ArrowDown' ? -step : 0;
          applyCam(m);
          ev.preventDefault();
        } else if (ev.key === 'Enter') {
          var first = m.roving || defaultRoving(m);
          if (first) focusChip(m, first);
          ev.preventDefault();
        }
        return;
      }
      if (arrow && id) {
        moveFocus(m, id, ev.key);
        ev.preventDefault();
      } else if (ev.key === 'Enter' && id) {
        ev.preventDefault();
        activate(m, id);
      }
    });
  };
  var wireMapControls = function () {
    var controls = doc.querySelectorAll('[data-zoom]');
    for (var i = 0; i < controls.length; i += 1) {
      controls[i].addEventListener('click', function (ev) {
        var which = ev.currentTarget.getAttribute('data-zoom');
        var m = maps[ev.currentTarget.getAttribute('data-map')];
        if (!m) return;
        if (which === 'in') zoomCentre(m, 1.25);
        else if (which === 'out') zoomCentre(m, 0.8);
        else fitMap(m);
      });
    }
  };

  /** Bring the active map up to date with the page state; returns whether it was rebuilt. */
  var syncMap = function (changedView, changedId) {
    var m = activeMap();
    if (!m) {
      if (cardEl) cardEl.hidden = true;
      return;
    }
    var rebuilt = false;
    if (m.name === 'overview') rebuilt = buildOverviewMap();
    else if (m.name === 'focus') rebuilt = buildFocusView();
    else rebuilt = buildColumnsView();
    if (rebuilt || changedView) {
      fitMap(m);
      setRoving(m, defaultRoving(m));
    } else if (changedId && state.id && m.els[state.id]) {
      setRoving(m, state.id);
      ensureVisible(m, m.rects[state.id]);
    }
    if (m.name === 'focus' && cardEl) cardEl.removeAttribute('data-key');
    lightMap(m);
  };

  /* ----------------------------------------------------------- ranked search */

  /* Ranking tiers, best first. Ordering is (tier, id): identifiers are unique, so it is total. */
  var TIER_EXACT_ID = 0;
  var TIER_ID_PREFIX = 1;
  var TIER_TITLE_EXACT = 2;
  var TIER_TITLE_PART = 3;
  var TIER_BODY = 4;
  var RESULT_LIMIT = 25;
  var SNIPPET_RADIUS = 60;

  var plainText = null;

  /**
   * Plain text from one rendered body. The generator emits a small, known tag vocabulary and escapes
   * exactly four entities, so stripping tags textually is both exact and far cheaper than parsing
   * every body through the DOM.
   */
  var stripTags = function (html) {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  };
  var searchIndex = function () {
    if (plainText) return plainText;
    plainText = {};
    for (var i = 0; i < ARTIFACTS.length; i += 1) plainText[ARTIFACTS[i].id] = stripTags(ARTIFACTS[i].body);
    return plainText;
  };
  /* Build it once the page is idle, so the reader's first keystroke never waits for it. */
  var warmIndex = function () {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(function () {
        searchIndex();
      });
    } else {
      window.setTimeout(searchIndex, 200);
    }
  };

  /** Classify one artifact against the query, or null when it does not match at all. */
  var scoreArtifact = function (artifact, needle, text) {
    var id = artifact.id.toLowerCase();
    if (id === needle) return { tier: TIER_EXACT_ID };
    if (id.indexOf(needle) === 0) return { tier: TIER_ID_PREFIX };
    var title = (artifact.title || '').toLowerCase();
    if (title === needle || title.indexOf(needle) === 0) return { tier: TIER_TITLE_EXACT };
    /* A kind name is the same kind of intent as a title, so it shares that tier. */
    var kindName = (LABELS[artifact.kind] || artifact.kind).toLowerCase();
    if (kindName === needle || kindName.indexOf(needle) === 0) return { tier: TIER_TITLE_EXACT };
    if (title.indexOf(needle) > 0 || kindName.indexOf(needle) > 0) return { tier: TIER_TITLE_PART };
    if (id.indexOf(needle) > 0) return { tier: TIER_TITLE_PART };
    var body = text[artifact.id] || '';
    var at = body.toLowerCase().indexOf(needle);
    if (at >= 0) return { tier: TIER_BODY, at: at };
    return null;
  };

  /**
   * Score every artifact within the active narrowing, then sort, then cap. Capping during the scan
   * could not rank: it could not know whether a better match lay further down.
   */
  var searchAll = function (needle) {
    var text = searchIndex();
    var hits = [];
    for (var i = 0; i < ARTIFACTS.length; i += 1) {
      if (!matchesFilters(ARTIFACTS[i])) continue;
      var score = scoreArtifact(ARTIFACTS[i], needle, text);
      if (score) hits.push({ artifact: ARTIFACTS[i], tier: score.tier, at: score.at });
    }
    hits.sort(function (a, b) {
      if (a.tier !== b.tier) return a.tier - b.tier;
      return a.artifact.id < b.artifact.id ? -1 : a.artifact.id > b.artifact.id ? 1 : 0;
    });
    return hits;
  };

  /** A window of the artifact's own text around the match, trimmed at both ends when cut. */
  var snippetFor = function (id, at) {
    var body = searchIndex()[id] || '';
    var from = Math.max(0, at - SNIPPET_RADIUS);
    var to = Math.min(body.length, at + SNIPPET_RADIUS);
    return (from > 0 ? '…' : '') + body.slice(from, to) + (to < body.length ? '…' : '');
  };

  /* ---------------------------------------------------------- search dialog */

  var findEl = doc.getElementById('find');
  var input = doc.getElementById('q-body');
  var results = doc.getElementById('q-body-results');
  var status = doc.getElementById('q-body-status');
  var findOpen = false;
  var findReturn = null;
  var active = -1;
  var shown = [];

  var markActive = function () {
    var items = results.querySelectorAll('li[data-id]');
    for (var i = 0; i < items.length; i += 1) {
      if (i === active) {
        items[i].setAttribute('data-active', 'true');
        items[i].setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', items[i].id);
        if (items[i].scrollIntoView) items[i].scrollIntoView({ block: 'nearest' });
      } else {
        items[i].removeAttribute('data-active');
        items[i].setAttribute('aria-selected', 'false');
      }
    }
    if (active < 0) input.removeAttribute('aria-activedescendant');
  };

  var renderResults = function () {
    var q = input.value.trim();
    clear(results);
    active = -1;
    shown = [];
    input.removeAttribute('aria-activedescendant');
    if (!q) {
      status.textContent = filtersActive() ? 'Type to search within the narrowing below.' : '';
      return;
    }
    var hits = searchAll(q.toLowerCase());
    if (hits.length === 0) {
      status.textContent = 'Nothing matches “' + q + '”.';
      results.appendChild(el('li', 'empty', 'Nothing matches “' + q + '”.'));
      return;
    }
    shown = hits.slice(0, RESULT_LIMIT);
    /* Truncation is never silent: a reader shown only a limited subset must see the total. */
    status.textContent =
      hits.length > shown.length
        ? hits.length + ' matches · showing the top ' + shown.length
        : hits.length + (hits.length === 1 ? ' match' : ' matches');
    for (var h = 0; h < shown.length; h += 1) {
      var hit = shown[h];
      var li = el('li');
      li.id = 'q-hit-' + h;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.setAttribute('data-id', hit.artifact.id);
      var head = el('span', 'hithead');
      head.appendChild(tokenFor(hit.artifact.kind));
      var link = doc.createElement('a');
      link.href = artifactHref(hit.artifact.id);
      link.textContent = hit.artifact.title || hit.artifact.id;
      head.appendChild(link);
      head.appendChild(el('span', 'aid mono', hit.artifact.id));
      li.appendChild(head);
      /* Only a body match needs an excerpt; for the others the reason is already on screen. */
      if (hit.tier === TIER_BODY && typeof hit.at === 'number') {
        li.appendChild(el('span', 'snippet', snippetFor(hit.artifact.id, hit.at)));
      }
      results.appendChild(li);
    }
  };

  var distinctValues = function (field) {
    var seen = {};
    var out = [];
    for (var i = 0; i < ARTIFACTS.length; i += 1) {
      var v = ARTIFACTS[i][field];
      if (v && !seen[v]) {
        seen[v] = true;
        out.push(v);
      }
    }
    return out.sort();
  };
  var renderFindChips = function () {
    var host = doc.getElementById('find-chips');
    if (!host) return;
    clear(host);
    var row = function (label, key, values, text, withToken) {
      if (values.length === 0) return;
      var r = el('div', 'row');
      r.setAttribute('role', 'group');
      r.setAttribute('aria-label', label);
      r.appendChild(el('span', null, label));
      for (var i = 0; i < values.length; i += 1) {
        var chip = el('button', 'fchip');
        chip.type = 'button';
        chip.setAttribute('data-narrow', key);
        chip.setAttribute('data-value', values[i]);
        chip.setAttribute('aria-pressed', String(state.cat[key] === values[i]));
        if (withToken) chip.appendChild(tokenFor(values[i]));
        chip.appendChild(el('span', null, text(values[i])));
        r.appendChild(chip);
      }
      host.appendChild(r);
    };
    row('Kind', 'k', ORDER, function (k) {
      return LABELS[k] || k;
    }, true);
    var statuses = distinctValues('status');
    if (statuses.length > 1) {
      row('Status', 's', statuses, function (s) {
        return s;
      });
    }
    row('Context', 'c', distinctValues('context'), contextName);
    if (EV) row('Recorded results', 'r', EV.states(), EV.label);
  };

  var focusables = function (container) {
    var nodes = container.querySelectorAll('input, button:not([disabled]), a[href], [tabindex="0"]');
    var out = [];
    for (var i = 0; i < nodes.length; i += 1) if (!nodes[i].closest('[hidden]')) out.push(nodes[i]);
    return out;
  };
  var trapTab = function (ev, container) {
    if (ev.key !== 'Tab') return;
    var list = focusables(container);
    if (list.length === 0) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (ev.shiftKey && doc.activeElement === first) {
      last.focus();
      ev.preventDefault();
    } else if (!ev.shiftKey && doc.activeElement === last) {
      first.focus();
      ev.preventDefault();
    }
  };

  var openFind = function () {
    if (!findEl) return;
    if (!findOpen) {
      findReturn = doc.activeElement;
      findOpen = true;
      findEl.hidden = false;
      doc.body.setAttribute('data-find', 'open');
    }
    input.value = state.cat.q || '';
    renderFindChips();
    renderResults();
    input.focus();
  };
  /**
   * Close the dialog. A plain dismissal also drops the query from the address; a dismissal caused
   * by navigating to a result leaves the address to that navigation.
   */
  var closeFind = function (silent, keepFocus) {
    if (!findOpen) return;
    findOpen = false;
    findEl.hidden = true;
    doc.body.removeAttribute('data-find');
    if (!silent && state.cat.q) catalogChanged({ q: null });
    if (!keepFocus && findReturn && findReturn.focus && doc.body.contains(findReturn)) findReturn.focus();
    findReturn = null;
  };
  /** The address decides whether the dialog is open: a query in it means search is in progress. */
  var syncFind = function () {
    if (state.cat.q) openFind();
    else if (findOpen) closeFind(true, false);
  };

  var wireFind = function () {
    if (!findEl || !input || !results || !status) return;
    input.addEventListener('input', function () {
      renderResults();
      var q = input.value.trim() || null;
      if (q !== state.cat.q) catalogChanged({ q: q });
    });
    input.addEventListener('keydown', function (ev) {
      if (shown.length === 0) return;
      if (ev.key === 'ArrowDown') {
        active = active + 1 >= shown.length ? 0 : active + 1;
        markActive();
        ev.preventDefault();
      } else if (ev.key === 'ArrowUp') {
        active = active - 1 < 0 ? shown.length - 1 : active - 1;
        markActive();
        ev.preventDefault();
      } else if (ev.key === 'Enter' && active >= 0) {
        var id = shown[active].artifact.id;
        ev.preventDefault();
        closeFind(true, true);
        go({ view: 'artifacts', id: id, cat: linkCat() });
      }
    });
    findEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        closeFind(false, false);
        return;
      }
      trapTab(ev, findEl);
    });
    findEl.addEventListener('click', function (ev) {
      var target = ev.target instanceof Element ? ev.target : null;
      if (target === findEl) {
        closeFind(false, false);
        return;
      }
      if (!target) return;
      if (target.closest('#find-close')) {
        closeFind(false, false);
        return;
      }
      var chip = target.closest('[data-narrow]');
      if (chip) {
        var key = chip.getAttribute('data-narrow');
        var value = chip.getAttribute('data-value');
        var changes = {};
        changes[key] = state.cat[key] === value ? null : value;
        catalogChanged(changes);
        renderFindChips();
        renderResults();
        input.focus();
        return;
      }
      if (target.closest('a[href^="#/artifacts/"]')) closeFind(true, true);
    });
  };

  var keysEl = doc.getElementById('keys');
  var keysReturn = null;
  var openKeys = function () {
    if (!keysEl || !keysEl.hidden) return;
    keysReturn = doc.activeElement;
    keysEl.hidden = false;
    var close = doc.getElementById('keys-close');
    if (close) close.focus();
  };
  var closeKeys = function () {
    if (!keysEl || keysEl.hidden) return;
    keysEl.hidden = true;
    if (keysReturn && keysReturn.focus && doc.body.contains(keysReturn)) keysReturn.focus();
    keysReturn = null;
  };

  /* --------------------------------------------------------------- overview */

  var entryBuilt = false;
  var entryItem = function (list, a, count, withToken) {
    var li = el('li');
    if (withToken !== false) li.appendChild(tokenFor(a.kind));
    var link = doc.createElement('a');
    link.href = '#/artifacts/' + a.id;
    link.textContent = a.title || a.id;
    li.appendChild(link);
    if (count !== null && count !== undefined) li.appendChild(el('span', 'n', count));
    list.appendChild(li);
    return li;
  };
  var entrySection = function (host, kind, title, criterion) {
    var section = el('section');
    var h = el('h4');
    if (kind) h.appendChild(tokenFor(kind));
    h.appendChild(el('span', null, title));
    if (criterion) h.appendChild(el('span', 'crit', criterion));
    section.appendChild(h);
    host.appendChild(section);
    return section;
  };
  /** Derived ways into the model: each states the fact it counts, and none claims importance. */
  var renderEntryPoints = function () {
    var host = doc.getElementById('ov-entry');
    if (!host || entryBuilt) return;
    entryBuilt = true;
    var journeys = [];
    var contexts = [];
    for (var i = 0; i < ARTIFACTS.length; i += 1) {
      if (ARTIFACTS[i].kind === 'journey') journeys.push(ARTIFACTS[i]);
      if (ARTIFACTS[i].kind === 'bounded-context') contexts.push(ARTIFACTS[i]);
    }
    if (journeys.length > 0) {
      var js = entrySection(host, 'journey', 'Journeys', 'use cases in step order');
      var jl = el('ul');
      for (var j = 0; j < journeys.length; j += 1) {
        var li = entryItem(jl, journeys[j], null, false);
        li.style.flexWrap = 'wrap';
        var steps = [];
        /* The recorded order lives in the journey's own steps field; the compiled edges are sorted. */
        var recorded = null;
        for (var mk = 0; mk < journeys[j].meta.length; mk += 1) {
          if (journeys[j].meta[mk][0] === 'steps') recorded = String(journeys[j].meta[mk][1]);
        }
        var named = recorded ? recorded.match(ID_PATTERN) || [] : [];
        for (var s = 0; s < named.length; s += 1) {
          if (byId[named[s]] && byId[named[s]].kind === 'use-case') steps.push(byId[named[s]]);
        }
        if (steps.length > 0) {
          var ol = el('ol', 'steps');
          ol.style.flexBasis = '100%';
          for (var st = 0; st < steps.length; st += 1) {
            var sli = el('li');
            sli.appendChild(el('span', 'step', st + 1 + '.'));
            var sl = doc.createElement('a');
            sl.href = '#/artifacts/' + steps[st].id;
            sl.textContent = steps[st].title || steps[st].id;
            sli.appendChild(sl);
            ol.appendChild(sli);
          }
          li.appendChild(ol);
        }
      }
      js.appendChild(jl);
    }
    if (contexts.length > 0) {
      var cs = entrySection(host, 'bounded-context', 'Bounded contexts', 'artifacts referencing each');
      var cl = el('ul');
      for (var c = 0; c < contexts.length; c += 1) {
        var refs = incoming[contexts[c].id] || [];
        var sources = {};
        var n = 0;
        for (var r = 0; r < refs.length; r += 1) {
          if (!sources[refs[r].from]) {
            sources[refs[r].from] = true;
            n += 1;
          }
        }
        entryItem(cl, contexts[c], n, false);
      }
      cs.appendChild(cl);
    }
    if (EDGES.length > 0) {
      var degree = [];
      for (var d = 0; d < ARTIFACTS.length; d += 1) {
        var id = ARTIFACTS[d].id;
        var count = (outgoing[id] || []).length + (incoming[id] || []).length;
        if (count > 0) degree.push({ a: ARTIFACTS[d], n: count });
      }
      degree.sort(function (x, y) {
        return y.n - x.n || (x.a.id < y.a.id ? -1 : x.a.id > y.a.id ? 1 : 0);
      });
      var ms = entrySection(host, null, 'Most relationships', 'ordered by relationship count');
      var ml = el('ul');
      for (var t = 0; t < Math.min(6, degree.length); t += 1) entryItem(ml, degree[t].a, degree[t].n);
      ms.appendChild(ml);
    }
  };

  /* ------------------------------------------------------------------ render */

  var lastView = null;
  var lastId = null;
  var detailKey = null;

  var render = function () {
    applyPresentation();
    for (var v = 0; v < views.length; v += 1) {
      var section = doc.getElementById('view-' + views[v]);
      if (section) section.hidden = views[v] !== state.view;
    }
    var links = doc.querySelectorAll('nav.views a[data-view]');
    for (var l = 0; l < links.length; l += 1) {
      var target = links[l].getAttribute('data-view');
      if (target === state.view) links[l].setAttribute('aria-current', 'page');
      else links[l].removeAttribute('aria-current');
      /* Every view tab carries the one selection, so switching views never loses it. */
      var carried = target === 'focus' ? defaultFocusId() : state.id;
      links[l].setAttribute('href', hashFor({ view: target, id: carried, cat: target === 'artifacts' || target === 'focus' ? linkCat() : emptyCat() }));
    }
    doc.body.setAttribute('data-pane', state.view === 'artifacts' && (state.id || state.unknown) ? 'detail' : 'master');

    var changedView = state.view !== lastView;
    var changedId = state.id !== lastId;
    if (state.view === 'overview') renderEntryPoints();
    if (state.view === 'artifacts') {
      renderChips();
      syncList(changedId || changedView);
      renderRail();
      var key = (state.id || '') + '|' + (state.unknown || '') + '|' + catQuery(linkCat()) + '|' + (state.cat.l || '');
      if (key !== detailKey) {
        renderDetail();
        detailKey = key;
      }
    }
    syncMap(changedView, changedId);

    var current = state.id ? byId[state.id] : null;
    var viewName = { focus: 'Focus', columns: 'Columns', overview: 'Overview' }[state.view];
    doc.title =
      state.view === 'artifacts' && current
        ? current.id + ' ' + (current.title || '') + ' · ' + explorerTitle
        : state.view === 'artifacts' && state.unknown
          ? state.unknown + ' not found · ' + explorerTitle
          : state.view === 'artifacts'
            ? 'Artifacts · ' + explorerTitle
            : state.view === 'focus' && current
              ? 'Focus · ' + current.id + ' ' + (current.title || '') + ' · ' + explorerTitle
              : state.view !== 'overview' && viewName
                ? viewName + ' · ' + explorerTitle
                : explorerTitle;
    if (state.view === 'artifacts' && (changedView || changedId)) revealCurrent();

    /* Focus lands somewhere meaningful after a view or selection change, never lost. */
    if ((changedView || changedId) && !findOpen) {
      var focusTarget = null;
      if (state.view === 'artifacts' && (state.id || state.unknown)) {
        focusTarget = doc.querySelector('#detail h3.artifact');
      } else if (state.view === 'focus' && maps.focus.els[state.id]) {
        /* Refocusing keeps the keyboard on the map: the new centre takes focus. */
        focusTarget = maps.focus.els[state.id];
      } else if (state.view === 'columns' && !changedView) {
        focusTarget = null;
      } else {
        var shownSection = doc.getElementById('view-' + state.view);
        focusTarget = shownSection ? shownSection.querySelector('h2') : null;
      }
      if (focusTarget && lastView !== null) {
        if (!focusTarget.hasAttribute('data-id')) focusTarget.setAttribute('tabindex', '-1');
        focusTarget.focus();
      }
    }
    lastView = state.view;
    lastId = state.id;
  };

  /* -------------------------------------------------------------------- init */

  injectSprite();
  decorate(doc);

  doc.addEventListener(
    'click',
    function (ev) {
      var target = ev.target instanceof Element ? ev.target : null;
      if (!target) return;
      var link = target.closest('a[href^="#/"]');
      if (link && !ev.defaultPrevented && ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey) {
        link.setAttribute('href', withPresentation(link.getAttribute('href') || '#/'));
      }
    },
    true,
  );

  var clearChanges = function (which) {
    if (which === 'all') return { k: null, s: null, c: null, f: null, r: null };
    var changes = {};
    changes[which] = null;
    return changes;
  };
  var master = doc.querySelector('.master');
  if (master) {
    master.addEventListener('click', function (ev) {
      var target = ev.target instanceof Element ? ev.target : null;
      if (!target) return;
      var head = target.closest('.khead');
      if (head) {
        var kind = head.getAttribute('data-group');
        openGroups[kind] = !(head.getAttribute('aria-expanded') === 'true');
        syncList(false);
        var again = doc.querySelector('#artifact-list .khead[data-group="' + kind + '"]');
        if (again) again.focus();
        return;
      }
      var chip = target.closest('[data-clear]');
      if (chip) {
        catalogChanged(clearChanges(chip.getAttribute('data-clear')));
        return;
      }
      var railKind = target.closest('[data-rail]');
      if (railKind) {
        var rk = railKind.getAttribute('data-rail');
        openGroups[rk] = true;
        setPresentation({ m: null });
        syncList(false);
        var group = doc.querySelector('#artifact-list .kgroup[data-kind="' + rk + '"]');
        var wrap = doc.querySelector('.master .listwrap');
        if (group && wrap) wrap.scrollTop = group.offsetTop;
        var headAgain = group ? group.querySelector('.khead') : null;
        if (headAgain) headAgain.focus();
        return;
      }
      if (target.closest('#master-toggle')) toggleMaster();
    });
  }

  var detailHost = doc.getElementById('detail');
  if (detailHost) {
    detailHost.addEventListener('click', function (ev) {
      var target = ev.target instanceof Element ? ev.target : null;
      if (!target) return;
      var stepBtn = target.closest('[data-step]');
      if (stepBtn) {
        stepTo(Number(stepBtn.getAttribute('data-step')));
        return;
      }
      var copyBtn = target.closest('[data-copy]');
      if (copyBtn && state.id) {
        if (copyBtn.getAttribute('data-copy') === 'id') copyText(state.id, 'Copied ' + state.id);
        else copyText(location.href, 'Copied the link to ' + state.id);
        return;
      }
      var jump = target.closest('[data-jump]');
      if (jump) {
        var heading = doc.getElementById(jump.getAttribute('data-jump'));
        var bar = isPhone() ? detailHost.querySelector('.rbar') : null;
        if (heading) detailHost.scrollTop = Math.max(0, heading.offsetTop - 12 - (bar ? bar.offsetHeight : 0));
      }
    });

    /* On a phone a horizontal swipe across the artifact steps through the list, as the buttons do.
       A vertical scroll, a slow drag or a swipe that starts in sideways-scrolling content does not. */
    var swipe = null;
    var scrollsSideways = function (node) {
      for (var n = node; n && n !== detailHost; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 1) return true;
      }
      return false;
    };
    detailHost.addEventListener(
      'touchstart',
      function (ev) {
        swipe = null;
        if (!isPhone() || state.view !== 'artifacts' || !state.id || ev.touches.length !== 1) return;
        var target = ev.target instanceof Element ? ev.target : null;
        if (target && scrollsSideways(target)) return;
        swipe = { x: ev.touches[0].clientX, y: ev.touches[0].clientY, t: Date.now() };
      },
      { passive: true },
    );
    detailHost.addEventListener('touchend', function (ev) {
      if (!swipe || ev.changedTouches.length < 1) return;
      var dx = ev.changedTouches[0].clientX - swipe.x;
      var dy = ev.changedTouches[0].clientY - swipe.y;
      var quick = Date.now() - swipe.t < 600;
      swipe = null;
      if (quick && Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) stepTo(dx < 0 ? 1 : -1);
    });
  }

  for (var mapName in maps) if (hasOwn(maps, mapName)) wireMap(maps[mapName]);
  wireMapControls();
  if (cardEl) {
    cardEl.addEventListener('mouseenter', function () {
      var m = activeMap();
      if (m && m.att && cardEl.hasAttribute('data-passive')) setAttention(m, null);
    });
  }
  window.addEventListener('resize', function () {
    var m = activeMap();
    if (!m || !m.plane) return;
    /* Crossing the phone boundary changes the layout and redraws once; any other resize refits. */
    var want = '|' + (isPhone() ? 'phone' : 'wide');
    if (m.key && m.key.indexOf(want) < 0) syncMap(true);
    else fitMap(m);
  });

  var appearance = doc.querySelectorAll('[data-appearance-set]');
  for (var ap = 0; ap < appearance.length; ap += 1) {
    appearance[ap].addEventListener('click', function (ev) {
      var value = ev.currentTarget.getAttribute('data-appearance-set');
      setPresentation({ a: value === 'auto' ? null : value });
    });
  }
  var openers = ['find-open', 'ov-find'];
  for (var o = 0; o < openers.length; o += 1) {
    var opener = doc.getElementById(openers[o]);
    if (opener) opener.addEventListener('click', openFind);
  }
  var keysOpen = doc.getElementById('keys-open');
  if (keysOpen) keysOpen.addEventListener('click', openKeys);
  var lensToggle = doc.getElementById('lens-toggle');
  if (lensToggle) lensToggle.addEventListener('click', toggleLens);
  if (keysEl) {
    keysEl.addEventListener('click', function (ev) {
      var target = ev.target instanceof Element ? ev.target : null;
      if (target === keysEl || (target && target.closest('#keys-close'))) closeKeys();
    });
    keysEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        closeKeys();
        return;
      }
      trapTab(ev, keysEl);
    });
  }

  /* Shortcuts accelerate; every one of them also has a visible control. */
  doc.addEventListener('keydown', function (ev) {
    if (findOpen || (keysEl && !keysEl.hidden)) return;
    var t = ev.target instanceof Element ? ev.target : null;
    var typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    var mod = ev.ctrlKey || ev.metaKey;
    if (mod && !ev.altKey && (ev.key === 'k' || ev.key === 'K')) {
      ev.preventDefault();
      openFind();
      return;
    }
    if (mod && !ev.altKey && (ev.key === 'b' || ev.key === 'B')) {
      ev.preventDefault();
      toggleMaster();
      return;
    }
    if (typing || mod || ev.altKey) return;
    if (ev.key === '/') {
      ev.preventDefault();
      openFind();
    } else if (ev.key === '?') {
      ev.preventDefault();
      openKeys();
    } else if ((ev.key === 'j' || ev.key === 'k') && state.view === 'artifacts' && state.id) {
      stepTo(ev.key === 'j' ? 1 : -1);
    } else if (ev.key === 'l' || ev.key === 'L') {
      ev.preventDefault();
      toggleLens();
    } else if (ev.key === 'f' || ev.key === 'F') {
      var attended = activeMap() && activeMap().att ? activeMap().att : state.id;
      if (attended) {
        ev.preventDefault();
        focusOn(attended);
      }
    } else if (activeMap() && (ev.key === '+' || ev.key === '=' || ev.key === '-' || ev.key === '0')) {
      ev.preventDefault();
      if (ev.key === '0') fitMap(activeMap());
      else zoomCentre(activeMap(), ev.key === '-' ? 0.8 : 1.25);
    } else if (ev.key === 'Escape' && state.view === 'columns' && state.id) {
      selectInColumns(null);
    }
  });

  wireFind();
  warmIndex();

  window.addEventListener('hashchange', function () {
    if (suppress) {
      suppress = false;
      return;
    }
    fromAddress();
  });

  /* The phone menu: the views and display options open beneath the header on request and close
     once the reader has chosen, on Escape, or on a tap elsewhere. */
  var menuToggle = doc.getElementById('menu-toggle');
  var setMenu = function (open) {
    var views = doc.getElementById('site-views');
    /* Closing hides the control that has focus; hand focus back to the menu button, not the body. */
    if (!open && menuToggle && views && views.contains(doc.activeElement)) menuToggle.focus();
    if (open) doc.body.setAttribute('data-menu', 'open');
    else doc.body.removeAttribute('data-menu');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', String(open));
  };
  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      setMenu(doc.body.getAttribute('data-menu') !== 'open');
    });
    doc.addEventListener('click', function (ev) {
      if (doc.body.getAttribute('data-menu') !== 'open') return;
      var t = ev.target instanceof Element ? ev.target : null;
      if (!t || t.closest('#menu-toggle')) return;
      if (t.closest('nav.views a') || t.closest('#find-open') || !t.closest('header.site')) setMenu(false);
    });
    doc.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && doc.body.getAttribute('data-menu') === 'open') {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.addEventListener('hashchange', function () {
      setMenu(false);
    });
    var phoneQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 40rem)') : null;
    if (phoneQuery && typeof phoneQuery.addEventListener === 'function') {
      phoneQuery.addEventListener('change', function () {
        setMenu(false);
      });
    }
  }

  var noscript = doc.getElementById('needs-script');
  if (noscript && noscript.parentNode) noscript.parentNode.removeChild(noscript);

  /* A phone opened without an address starts where it can be read: the artifact catalog. The
     maps stay one tap away, and any address — including '#/' for the Overview — is honoured. */
  var phone = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 40rem)').matches;
  if (phone && (location.hash === '' || location.hash === '#')) {
    try {
      history.replaceState(null, '', '#/artifacts');
    } catch (err) {
      /* Some browsers refuse history manipulation on file:// URLs; the Overview then opens. */
    }
  }

  fromAddress();
  var launch = new URLSearchParams(window.location.search);
  if (launch.has('search')) openFind();
  else if (launch.has('keys')) openKeys();
})();
`
  .replace('    /*KIND_ICONS*/', kindIconLines)
  .trim();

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
    .sort((a, b) => a.localeCompare(b));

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
    [
      '<kbd>Enter</kbd>',
      'On a map: focus the artifact (Columns: select it; the Focus centre: read it)',
    ],
    ['<kbd>f</kbd>', 'Open the Focus view on the artifact you are on'],
    ['<kbd>+</kbd> / <kbd>-</kbd> / <kbd>0</kbd>', 'Zoom the map in, out, or fit it to the view'],
    ['<kbd>l</kbd>', 'Turn the business lens on or off'],
    ['<kbd>Esc</kbd>', 'Close search or this list; clear the Columns selection'],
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
    '</head>',
    '<body data-pane="master" data-master="open">',
    '<a class="skip" href="#main">Skip to content</a>',
    '<header class="site">',
    `<h1 title="${escapeHtml(explorerTitle)}">${escapeHtml(explorerTitle)}</h1>`,
    revisionShort,
    evidence ? evidenceHeaderMark(evidence) : '',
    '<nav class="views" id="site-views" aria-label="Explorer views">',
    '<a href="#/" data-view="overview" aria-current="page">Overview</a>',
    '<a href="#/focus" data-view="focus">Focus</a>',
    '<a href="#/columns" data-view="columns">Columns</a>',
    '<a href="#/artifacts" data-view="artifacts">Artifacts</a>',
    '</nav>',
    '<span class="spacer"></span>',
    '<button type="button" class="findbtn" id="find-open" aria-haspopup="dialog" aria-keyshortcuts="/ Control+K" data-icon="search"><span class="lbl">Search the product</span><kbd>/</kbd></button>',
    '<button type="button" class="iconbtn menubtn" id="menu-toggle" aria-expanded="false" aria-controls="site-views" aria-label="Views and display options" title="Views and display options" data-icon="menu"></button>',
    '<button type="button" class="lensbtn" id="lens-toggle" aria-pressed="false" aria-keyshortcuts="L" title="Business lens: read use cases in business language (l)" data-icon="lens"><span class="lbl">Business lens</span></button>',
    '<div class="seg" role="group" aria-label="Appearance">',
    '<button type="button" data-appearance-set="light" aria-pressed="false" aria-label="Light appearance" title="Light appearance" data-icon="sun"></button>',
    '<button type="button" data-appearance-set="dark" aria-pressed="false" aria-label="Dark appearance" title="Dark appearance" data-icon="moon"></button>',
    '<button type="button" data-appearance-set="auto" aria-pressed="true" aria-label="Follow the system appearance" title="Follow the system appearance" data-icon="auto"></button>',
    '</div>',
    '<button type="button" class="iconbtn" id="keys-open" aria-haspopup="dialog" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" data-icon="keys"></button>',
    '</header>',
    '<main id="main">',

    // ---- Overview: the opening view. Orientation, then the map the application draws from the
    // data (every artifact as a chip, no authored content), then the aggregate below it.
    '<section id="view-overview" aria-labelledby="h-overview">',
    '<div class="ovhead">',
    '<h2 class="view" id="h-overview">Overview</h2>',
    `<p class="ident">${graph.nodes.length} artifact${graph.nodes.length === 1 ? '' : 's'} · ${graph.edges.length} relationship${graph.edges.length === 1 ? '' : 's'} · ${groups.size} kind${groups.size === 1 ? '' : 's'} · ${revisionText}</p>`,
    '<p class="lead">This page is a generated, read-only projection of a product model at the',
    'revision stamped here. It is regenerated from the authored files at any time and is never',
    'authoritative. Nothing here can be edited, and nothing you do is stored.</p>',
    '<div role="search"><button type="button" class="bigfind" id="ov-find" aria-haspopup="dialog" data-icon="search"><span class="lbl">Search by identifier, title or phrase</span><kbd>/</kbd></button></div>',
    '<a class="tofacts" href="#h-facts">Counts and the kind-level aggregate ↓</a>',
    '</div>',
    mapBox(
      'overview',
      'Overview map: every artifact, by kind',
      'Drag to pan · wheel or pinch to zoom · hover or Tab onto an artifact to light its neighbours · click or Enter to focus it · arrow keys move between artifacts',
    ),
    '<div class="ovwrap">',
    '<div class="ovcol">',
    '<h3 class="block" id="h-facts">The model in numbers</h3>',
    '<dl class="metrics">',
    `<div><dt>Artifacts</dt><dd>${graph.nodes.length}</dd></div>`,
    `<div><dt>Relationships</dt><dd>${graph.edges.length}</dd></div>`,
    `<div><dt>Artifact kinds</dt><dd>${groups.size}</dd></div>`,
    '</dl>',
    evidence ? evidenceOverviewHtml(evidence) : '',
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
    '</section>',

    // ---- Focus view: one artifact among its neighbours, drawn from the data on demand.
    '<section id="view-focus" aria-labelledby="h-focus" hidden>',
    '<div class="mapbar">',
    '<h2 class="view" id="h-focus">Focus</h2>',
    '<nav class="trail" id="focus-trail" aria-label="Recently focused"></nav>',
    '</div>',
    mapBox(
      'focus',
      'Focus view: the selected artifact and its direct neighbours',
      'Hover or Tab onto a neighbour to light its relationship · click or Enter to focus it · Enter on the centre reads it · a group heading collapses or expands its kind',
    ),
    '</section>',

    // ---- Columns view: one column per kind, every relationship drawn, on demand.
    '<section id="view-columns" aria-labelledby="h-columns" hidden>',
    '<div class="mapbar">',
    '<h2 class="view" id="h-columns">Columns</h2>',
    '<p class="note">One column per kind; use cases and domain terms grouped by bounded context.</p>',
    '</div>',
    mapBox(
      'columns',
      'Columns view: every artifact in one column per kind',
      'Hover or Tab onto an artifact to light its neighbours · click or Enter selects it · double-click or f focuses it · Esc clears',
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
    `<script>\n${script}\n</script>`,
    '</body>',
    '</html>',
  ];
  return `${lines.filter((l) => l !== '').join('\n')}\n`;
}
