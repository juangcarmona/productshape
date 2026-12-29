// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const maps = String.raw`
  /* ------------------------------------------------------------------ the maps */

  /* The Columns order, which is also the order the methodology explains a product in. A kind the
     model holds outside it follows, in the generator's kind order. */
  var COLUMN_ORDER = [
    'actor', 'journey', 'use-case', 'bounded-context', 'business-rule', 'domain-term', 'domain-lifecycle',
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
    return { w: w, h: m.view.clientHeight || 700 };
  };
  /* Fit the drawing to the viewport. The Columns view fits its width and starts at the top, so its
     boxes stay readable however tall the columns grow. */
  var fitMap = function (m, opening) {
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
    } else if (m.name === 'overview') {
      k = Math.min(1, kx);
      m.cam = { x: pad, y: 16, k: k };
      if (box && box.style) box.style.height = Math.ceil(f.h * k + 32) + 'px';
      m.view.style.touchAction = 'pan-y';
    } else if (m.name === 'columns') {
      /* Open at a size that can be read and pan sideways; the Fit control shows every column. */
      k = Math.max(opening ? 0.88 : 0.2, Math.min(1, kx));
      m.cam = { x: Math.max(pad, (size.w - f.w * k) / 2) - f.x * k, y: 16 - f.y * k, k: k };
    } else {
      k = Math.max(opening ? Math.min(0.82, kx) : 0.2, Math.min(1.25, kx, ky));
      if (f.h * k > size.h - 32 && opening && state.id && m.rects[state.id]) {
        /* Taller than the view at a readable size: open on the focus and let the wheel reach the rest. */
        m.cam = { x: (size.w - f.w * k) / 2 - f.x * k, y: size.h / 2 - (m.rects[state.id].y + m.rects[state.id].h / 2) * k, k: k };
        m.fitK = k;
        applyCam(m);
        return;
      }
      m.cam = { x: (size.w - f.w * k) / 2 - f.x * k, y: pad + 22 + Math.max(0, (size.h - 2 * pad - 28 - f.h * k) / 2) - f.y * k, k: k };
    }
    m.fitK = k;
    applyCam(m);
  };
  /* On a phone the Overview lets vertical swipes scroll the page; once zoomed in, the map takes
     them back so every part of the drawing can still be panned to. */
  var syncTouch = function (m) {
    if (m.name === 'overview') m.view.style.touchAction = m.cam.k > (m.fitK || 0) + 0.01 ? 'none' : 'pan-y';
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
    if (m.name === 'overview' && Math.abs(m.cam.k - (m.fitK || 1)) < 0.01) {
      for (var id in m.rects) if (m.rects[id] === rect && m.els[id].scrollIntoView) m.els[id].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return;
    }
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
    if (EV) EV.mark(b, id, m.name, idShown);
    if (CI) CI.mark(b, id, m.name);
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
    'business-rule': 'business rule', 'domain-term': 'term', 'domain-lifecycle': 'lifecycle', 'functional-requirement': 'requirement',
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
      case 'subject':
        return out ? 'is the life of' : 'lives through';
      case 'transitions[].initiated-by':
        return out ? 'moved by' : 'moves';
      case 'transitions[].governed-by':
        return out ? 'must obey' : 'obeyed by';
      case 'transitions[].realized-by':
        return out ? 'happens in' : 'carries out';
      case 'covers-transition.lifecycle':
        return out ? 'illustrates' : 'illustrated by';
      case 'illustrates':
        return out ? 'illustrates' : 'illustrated by';
      case 'verification[].scenario-ref':
        return out ? 'illustrated by' : 'illustrates';
      default:
        return relKind.replace('[].', ' ').replace(/-/g, ' ');
    }
  };
  var lensOn = function () {
    return state.cat.l === 'b';
  };

`;
