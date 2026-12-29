// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const contextMap = String.raw`
  /* ----------------------------------------------------------- context map */

  /*
   * The bounded contexts and how they are related (FR-EXPLORER-CONTEXT-MAP), opened from the
   * Bounded Contexts region of the Overview and shown in its place; v=c in the address.
   */
  var ALL_CONTEXTS = ARTIFACTS.filter(function (a) {
    return a.kind === 'bounded-context';
  });
  var opensContextMap = function (kind) {
    return kind === 'bounded-context' && ALL_CONTEXTS.length > 1;
  };
  var contextMapOpen = function () {
    return state.view === 'overview' && state.cat.v === 'c' && ALL_CONTEXTS.length > 1;
  };
  var openContextMap = function () {
    go({ view: 'overview', id: state.id, cat: catWith(state.cat, { v: 'c', x: null }) });
  };
  var leaveContextMap = function () {
    go({ view: 'overview', id: state.id, cat: catWith(state.cat, { v: null, x: null }) });
  };
  /** Room for the button in the heading of its region, in the pixels the wide Overview lays out. */
  var CMOPEN_W = 160;
  var contextMapButton = function (head, kind) {
    if (!opensContextMap(kind)) return;
    var b = el('button', 'tbtn cmopen');
    b.type = 'button';
    b.title = 'Open the context map';
    b.appendChild(icon('map'));
    b.appendChild(el('span', null, 'Context map'));
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      openContextMap();
    });
    /* The map around it pans on drag, focuses on double click and moves on keys; the button does not. */
    ['pointerdown', 'dblclick'].forEach(function (type) {
      b.addEventListener(type, function (ev) {
        ev.stopPropagation();
      });
    });
    b.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key.indexOf('Arrow') === 0) ev.stopPropagation();
    });
    head.appendChild(b);
  };

  /**
   * What the map draws for the statuses shown. An artifact names a context when a relationship of
   * its own leads to it. A relationship links two contexts when one end names the first and not the
   * second, and the other end the second and not the first.
   */
  var contextGraph = function () {
    var names = {};
    var links = {};
    var i;
    for (i = 0; i < ARTIFACTS.length; i += 1) names[ARTIFACTS[i].id] = [];
    for (i = 0; i < EDGES.length; i += 1) {
      var e = EDGES[i];
      if (!idShown(e.from) || !idShown(e.to) || byId[e.to].kind !== 'bounded-context') continue;
      if (names[e.from].indexOf(e.to) < 0) names[e.from].push(e.to);
    }
    for (i = 0; i < EDGES.length; i += 1) {
      var edge = EDGES[i];
      if (!idShown(edge.from) || !idShown(edge.to)) continue;
      var from = names[edge.from];
      var to = names[edge.to];
      for (var a = 0; a < from.length; a += 1) {
        for (var b = 0; b < to.length; b += 1) {
          if (from[a] === to[b] || to.indexOf(from[a]) >= 0 || from.indexOf(to[b]) >= 0) continue;
          var key = from[a] < to[b] ? from[a] + '|' + to[b] : to[b] + '|' + from[a];
          (links[key] = links[key] || []).push(edge);
        }
      }
    }
    var ids = ALL_CONTEXTS.filter(isShown)
      .map(function (c) {
        return c.id;
      })
      .sort();
    return { names: names, links: links, keys: Object.keys(links).sort(), ring: ringOrder(ids, Object.keys(links)) };
  };
  /** Contexts in a ring, by identifier, then swapped in pairs for as long as that shortens the lines. */
  var ringOrder = function (ids, keys) {
    var ring = ids.slice();
    var pairs = keys.map(function (k) {
      return k.split('|');
    });
    var cost = function () {
      var at = {};
      for (var i = 0; i < ring.length; i += 1) at[ring[i]] = i;
      var sum = 0;
      for (var p = 0; p < pairs.length; p += 1) {
        var d = Math.abs(at[pairs[p][0]] - at[pairs[p][1]]);
        d = Math.min(d, ring.length - d);
        sum += d * d;
      }
      return sum;
    };
    var best = cost();
    for (var pass = 0; pass < 6; pass += 1) {
      var better = false;
      for (var a = 0; a < ring.length; a += 1) {
        for (var b = a + 1; b < ring.length; b += 1) {
          var held = ring[a];
          ring[a] = ring[b];
          ring[b] = held;
          var now = cost();
          if (now < best) {
            best = now;
            better = true;
          } else {
            ring[b] = ring[a];
            ring[a] = held;
          }
        }
      }
      if (!better) break;
    }
    return ring;
  };

  var CM_W = 232;
  var CM_H = 150;
  var CM_GAP = 14;
  var CM_LIST_W = 340;
  /** The centre of every context, clockwise: a top row, the right side, a bottom row, the left side. */
  var ringPlaces = function (ring, W, H) {
    var n = ring.length;
    var top = Math.max(1, Math.min(Math.floor(W / (CM_W + CM_GAP)), Math.ceil(n * 0.32)));
    var bottom = Math.min(top, n - top);
    var right = Math.ceil((n - top - bottom) / 2);
    var left = n - top - bottom - right;
    var along = function (i, of) {
      return (W * (i + 0.5)) / of;
    };
    var down = function (i, of) {
      return CM_H + ((H - 2 * CM_H) * (i + 0.5)) / of;
    };
    var at = {};
    for (var i = 0; i < n; i += 1) {
      if (i < top) at[ring[i]] = { x: along(i, top), y: CM_H / 2 + 2 };
      else if (i < top + right) at[ring[i]] = { x: W - CM_W / 2 - 2, y: down(i - top, right) };
      else if (i < top + right + bottom) at[ring[i]] = { x: along(bottom - 1 - (i - top - right), bottom), y: H - CM_H / 2 - 2 };
      else at[ring[i]] = { x: CM_W / 2 + 2, y: down(left - 1 - (i - top - right - bottom), left) };
    }
    return { at: at, side: Math.max(left, right) };
  };
  /** Lines bend through the middle; within one row or one side, far enough to clear its boxes. */
  var bendOf = function (a, b, W, H) {
    var mx = (a.x + b.x) / 2;
    var my = (a.y + b.y) / 2;
    var pull = Math.abs(a.y - b.y) < 2 ? 1 + Math.abs(a.x - b.x) / W : 0.55;
    var across = W / 2 - mx;
    var inwards = Math.abs(across) * 0.55;
    /* The curve reaches half as far as its bend, so twice the distance that clears half a box. */
    if (Math.abs(a.x - b.x) < CM_W * 0.75) inwards = Math.min(Math.max(inwards, CM_W + 120), Math.abs(across) * 1.2);
    return { x: mx + (across < 0 ? -inwards : inwards), y: my + (H / 2 - my) * pull };
  };

  var cmHost = doc.getElementById('context-map');
  var cmKey = null;
  var cmLink = null;
  var cmWasOpen = false;
  var cmReturn = 0;
  var cmLight = null;
  /* What the summary card needs to know of a map to present the context under attention. */
  var cmCard = { name: 'overview', att: null, els: {} };
  for (var cmc = 0; cmc < ALL_CONTEXTS.length; cmc += 1) cmCard.els[ALL_CONTEXTS[cmc].id] = true;

  /** One bar of counts by state, stated in full as text; never a score. */
  var contextBar = function (host, name, states, tally, prefix, labelOf, what) {
    var total = 0;
    var said = [];
    var line = el('span', 'cmbt');
    line.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < states.length; i += 1) {
      var n = tally[states[i]] || 0;
      if (n === 0) continue;
      total += n;
      said.push(n + ' ' + labelOf(states[i]).toLowerCase());
      var part = el('i', prefix + states[i]);
      part.style.flexGrow = String(n);
      line.appendChild(part);
    }
    var row = el('span', 'cmbar');
    var label = el('span', 'cmbl', name);
    label.setAttribute('aria-hidden', 'true');
    row.appendChild(label);
    row.appendChild(line);
    row.title = name + ': ' + (total > 0 ? total + ' ' + what + ': ' + said.join(', ') : 'no ' + what);
    row.appendChild(el('span', 'sr-only', '. ' + row.title));
    host.appendChild(row);
  };
  var contextBox = function (graph, id) {
    var b = el('button', 'fbox cmbox k-bounded-context' + (state.id === id ? ' sel' : ''));
    b.type = 'button';
    b.setAttribute('data-ctx', id);
    if (state.id === id) b.setAttribute('aria-current', 'true');
    b.appendChild(icon('bounded-context'));
    var body = el('span', 'cmtext');
    body.appendChild(el('span', 'bid', id));
    body.appendChild(el('span', 'bt', byId[id].title || id));
    var naming = [];
    var byKind = {};
    for (var i = 0; i < ARTIFACTS.length; i += 1) {
      if (graph.names[ARTIFACTS[i].id].indexOf(id) < 0) continue;
      naming.push(ARTIFACTS[i].id);
      byKind[ARTIFACTS[i].kind] = (byKind[ARTIFACTS[i].kind] || 0) + 1;
    }
    var counts = el('span', 'cmcounts');
    for (var c = 0; c < COLUMNS.length; c += 1) {
      if (!byKind[COLUMNS[c]]) continue;
      var one = el('span', 'cmcount');
      one.title = (LABELS[COLUMNS[c]] || COLUMNS[c]) + ': ' + byKind[COLUMNS[c]];
      one.appendChild(tokenFor(COLUMNS[c]));
      one.appendChild(doc.createTextNode(' ' + byKind[COLUMNS[c]]));
      counts.appendChild(one);
    }
    body.appendChild(counts);
    var selected = EV ? EV.inContext(id, idShown) : null;
    if (selected) contextBar(body, 'Coverage', EV.urgency(), selected.states, 'ev-', EV.label, 'verification entries');
    if (CI) {
      var covered = naming.slice();
      for (var s = 0; selected && s < selected.ids.length; s += 1) if (covered.indexOf(selected.ids[s]) < 0) covered.push(selected.ids[s]);
      contextBar(body, 'Citations', CI.states(), CI.tally(covered), 'ci-', CI.label, 'artifacts');
    }
    b.appendChild(body);
    return b;
  };
  /** The relationships one line counts, each with its type and direction. */
  var linkList = function (graph, key, closable) {
    var ends = key.split('|');
    var list = el('section', 'cmlist');
    list.setAttribute('aria-label', 'Relationships between ' + byId[ends[0]].title + ' and ' + byId[ends[1]].title);
    var head = el('div', 'cmlh');
    head.appendChild(el('h3', null, byId[ends[0]].title + ' · ' + byId[ends[1]].title));
    head.appendChild(el('span', 'pill', graph.links[key].length));
    if (closable) {
      var x = el('button', 'iconbtn');
      x.type = 'button';
      x.setAttribute('data-cm-close', '');
      x.setAttribute('aria-label', 'Close the list of relationships');
      x.appendChild(icon('close'));
      head.appendChild(x);
    }
    list.appendChild(head);
    var ul = el('ul');
    var end = function (id) {
      var line = el('span', 'cmend');
      line.appendChild(tokenFor(byId[id].kind));
      var a = doc.createElement('a');
      a.href = artifactHref(id);
      a.textContent = byId[id].title || id;
      line.appendChild(a);
      return line;
    };
    for (var i = 0; i < graph.links[key].length; i += 1) {
      var edge = graph.links[key][i];
      var li = el('li');
      li.appendChild(end(edge.from));
      li.appendChild(el('span', 'cmrel', edge.kind + ' →'));
      li.appendChild(end(edge.to));
      ul.appendChild(li);
    }
    list.appendChild(ul);
    return list;
  };
  /** The legends the overlay switches already carry, shown together because both bars always are. */
  var contextLegend = function () {
    var host = el('span', 'cmlegend');
    var legends = [['.evlegend', 'Coverage'], ['.cilegend', 'Citations']];
    for (var i = 0; i < legends.length; i += 1) {
      var from = doc.querySelector('#view-columns ' + legends[i][0]);
      if (!from) continue;
      host.appendChild(el('b', null, legends[i][1]));
      host.appendChild(from.cloneNode(true));
    }
    return host.firstChild ? host : null;
  };

  var drawContextMap = function () {
    var phone = isPhone();
    var view = doc.getElementById('view-overview');
    var W = Math.max(phone ? 200 : 760, (view.clientWidth || 1200) - 40);
    var room = (view.clientHeight || 800) - 142;
    var key = [W, room, phone, cmLink, state.id, state.cat.l, statusKey()].join('/');
    if (key === cmKey) return;
    cmKey = key;
    var graph = contextGraph();
    if (cmLink && !graph.links[cmLink]) cmLink = null;
    var held = cmHost.contains(doc.activeElement) ? doc.activeElement : null;
    var heldBy = held ? (held.hasAttribute('data-ctx') ? 'data-ctx' : held.hasAttribute('data-link') ? 'data-link' : null) : null;
    var heldValue = heldBy ? held.getAttribute(heldBy) : null;
    var heldClose = Boolean(held && held.hasAttribute('data-cm-close'));
    clear(cmHost);

    var bar = el('div', 'mapbar');
    var back = el('button', 'linkbtn', '← Overview');
    back.type = 'button';
    back.setAttribute('data-cm-back', '');
    bar.appendChild(back);
    bar.appendChild(el('h3', 'cmtitle', 'Context map'));
    var legend = contextLegend();
    if (legend) bar.appendChild(legend);
    cmHost.appendChild(bar);
    var hint = 'Hover or Tab onto a context to light its links. Click to select, double-click to focus. Click a number to list its relationships.';
    cmLight = function () {};
    if (graph.ring.length === 0) {
      cmHost.appendChild(el('p', 'cmnone', 'No bounded context has a status that is shown.'));
      return;
    }

    var places = ringPlaces(graph.ring, W, room);
    /* The sides never overlap: the drawing grows, and the page scrolls, when they need more room. */
    var H = Math.max(room, 480, 2 * CM_H + places.side * (CM_H + CM_GAP));
    if (H !== room) places = ringPlaces(graph.ring, W, H);
    var at = places.at;
    var body = el('div', 'cmbody');
    var stage = el('div', 'cmstage');
    var boxes = {};
    var lines = {};
    var tags = {};
    var i;
    if (!phone) {
      stage.style.width = W + 'px';
      stage.style.height = H + 'px';
      var svg = svgEl('svg', { class: 'cmlines', width: W, height: H, 'aria-hidden': 'true', focusable: 'false' });
      stage.appendChild(svg);
    }
    for (i = 0; i < graph.ring.length; i += 1) {
      var id = graph.ring[i];
      boxes[id] = contextBox(graph, id);
      if (!phone) {
        boxes[id].style.left = at[id].x - CM_W / 2 + 'px';
        boxes[id].style.top = at[id].y - CM_H / 2 + 'px';
      }
      stage.appendChild(boxes[id]);
    }
    var taken = [];
    /** A place on the line for its number, clear of the boxes and of the numbers already placed. */
    var spotOn = function (a, c, b) {
      var tries = [0.5, 0.46, 0.54, 0.42, 0.58, 0.38, 0.62, 0.34, 0.66, 0.3, 0.7, 0.26, 0.74, 0.22, 0.78, 0.18, 0.82];
      /* With no free place left, a number over another line's number beats one hidden by a box. */
      var clear = null;
      var first = null;
      for (var t = 0; t < tries.length; t += 1) {
        var u = 1 - tries[t];
        var q = { x: u * u * a.x + 2 * u * tries[t] * c.x + tries[t] * tries[t] * b.x, y: u * u * a.y + 2 * u * tries[t] * c.y + tries[t] * tries[t] * b.y };
        first = first || q;
        var free = true;
        for (var r = 0; free && r < graph.ring.length; r += 1) {
          var p = at[graph.ring[r]];
          free = Math.abs(p.x - q.x) > CM_W / 2 + 17 || Math.abs(p.y - q.y) > CM_H / 2 + 14;
        }
        if (!free) continue;
        clear = clear || q;
        for (var o = 0; free && o < taken.length; o += 1) free = Math.abs(taken[o].x - q.x) > 32 || Math.abs(taken[o].y - q.y) > 26;
        if (free) return q;
      }
      return clear || first;
    };
    for (i = 0; !phone && i < graph.keys.length; i += 1) {
      var link = graph.keys[i];
      var ends = link.split('|');
      var bend = bendOf(at[ends[0]], at[ends[1]], W, H);
      lines[link] = svgEl('path', { d: 'M' + at[ends[0]].x + ' ' + at[ends[0]].y + ' Q' + bend.x + ' ' + bend.y + ' ' + at[ends[1]].x + ' ' + at[ends[1]].y });
      svg.appendChild(lines[link]);
      var spot = spotOn(at[ends[0]], bend, at[ends[1]]);
      taken.push(spot);
      var tag = el('button', 'cmn', graph.links[link].length);
      tag.type = 'button';
      tag.setAttribute('data-link', link);
      tag.setAttribute('aria-expanded', String(cmLink === link));
      tag.title = graph.links[link].length + (graph.links[link].length === 1 ? ' relationship' : ' relationships') + ' between ' + byId[ends[0]].title + ' and ' + byId[ends[1]].title;
      tag.setAttribute('aria-label', tag.title);
      tag.style.left = spot.x + 'px';
      tag.style.top = spot.y + 'px';
      tags[link] = tag;
      stage.appendChild(tag);
    }
    /** Light one context with what it is joined to, or one line with its two ends; dim the rest. */
    cmLight = function (contextId, linkKey) {
      var on = {};
      var lit = {};
      var k;
      for (k = 0; k < graph.keys.length; k += 1) {
        var pair = graph.keys[k].split('|');
        if (linkKey ? graph.keys[k] !== linkKey : pair.indexOf(contextId) < 0) continue;
        lit[graph.keys[k]] = true;
        on[pair[0]] = true;
        on[pair[1]] = true;
      }
      if (!linkKey && contextId && boxes[contextId]) on[contextId] = true;
      if (Object.keys(on).length > 0) stage.setAttribute('data-attending', '');
      else stage.removeAttribute('data-attending');
      for (k = 0; k < graph.ring.length; k += 1) boxes[graph.ring[k]].classList.toggle('lit', Boolean(on[graph.ring[k]]));
      for (k = 0; !phone && k < graph.keys.length; k += 1) {
        lines[graph.keys[k]].classList.toggle('lit', Boolean(lit[graph.keys[k]]));
        tags[graph.keys[k]].classList.toggle('lit', Boolean(lit[graph.keys[k]]));
      }
    };

    if (cmLink && !phone) {
      /* The list takes room beside the map: the same drawing shrinks, so no context changes place. */
      var scale = Math.max(0.5, (W - CM_LIST_W) / W);
      var frame = el('div', 'cmframe');
      frame.style.width = Math.round(W * scale) + 'px';
      frame.style.height = H + 'px';
      stage.style.transform = 'scale(' + Math.round(scale * 1000) / 1000 + ')';
      frame.appendChild(stage);
      body.appendChild(frame);
      body.appendChild(linkList(graph, cmLink, true));
    } else {
      body.appendChild(stage);
      for (i = 0; phone && i < graph.keys.length; i += 1) body.appendChild(linkList(graph, graph.keys[i], false));
    }
    cmHost.appendChild(body);
    cmHost.appendChild(el('p', 'maphint', hint));
    cmLight(state.id, cmLink);
    /* Redrawing keeps the keyboard where it was; closing a list returns it to the list's number. */
    if (heldBy === 'data-ctx' && boxes[heldValue]) boxes[heldValue].focus();
    else if (heldBy === 'data-link' && tags[heldValue]) tags[heldValue].focus();
    else if (heldClose && cmClosed && tags[cmClosed]) tags[cmClosed].focus();
  };
  var cmClosed = null;
  var showLink = function (key) {
    cmClosed = cmLink;
    cmLink = key;
    drawContextMap();
  };
  /** Escape closes the list first and then the map. */
  var escapeContextMap = function () {
    if (cmLink) showLink(null);
    else leaveContextMap();
  };

  var wireContextMap = function () {
    if (!cmHost) return;
    var hit = function (ev, name) {
      return ev.target instanceof Element ? ev.target.closest('[' + name + ']') : null;
    };
    var attend = function (ev) {
      var context = hit(ev, 'data-ctx');
      var number = hit(ev, 'data-link');
      cmCard.att = context ? context.getAttribute('data-ctx') : null;
      if (!cmLight) return;
      if (number) cmLight(null, number.getAttribute('data-link'));
      else if (context) cmLight(cmCard.att, null);
      else cmLight(state.id, cmLink);
      showCard(cmCard);
    };
    var settle = function () {
      cmCard.att = null;
      if (cmLight) cmLight(state.id, cmLink);
      if (contextMapOpen()) showCard(cmCard);
    };
    cmHost.addEventListener('mouseover', attend);
    cmHost.addEventListener('mouseleave', settle);
    cmHost.addEventListener('focusin', attend);
    cmHost.addEventListener('focusout', function (ev) {
      if (!ev.relatedTarget || !cmHost.contains(ev.relatedTarget)) settle();
    });
    cmHost.addEventListener('click', function (ev) {
      if (hit(ev, 'data-cm-back')) return leaveContextMap();
      if (hit(ev, 'data-cm-close')) return showLink(null);
      var number = hit(ev, 'data-link');
      if (number) return showLink(cmLink === number.getAttribute('data-link') ? null : number.getAttribute('data-link'));
      var context = hit(ev, 'data-ctx');
      if (context) {
        /* The second click of a double-click belongs to the double-click. */
        if (ev.detail > 1) return undefined;
        cmLink = null;
        if (context.getAttribute('data-ctx') === state.id) openPanel();
        else stayOn(context.getAttribute('data-ctx'));
        return undefined;
      }
      if (!hit(ev, 'href') && ev.target instanceof Element && ev.target.closest('.cmstage')) {
        if (cmLink) showLink(null);
        else if (state.id) stayOn(null);
      }
      return undefined;
    });
    cmHost.addEventListener('dblclick', function (ev) {
      var context = hit(ev, 'data-ctx');
      if (context) focusOn(context.getAttribute('data-ctx'));
    });
  };

  /** Swap the Overview for the context map and back. Returns whether the context map is shown. */
  var syncContextMap = function () {
    var section = doc.getElementById('view-overview');
    if (!cmHost || !section) return false;
    var open = contextMapOpen();
    if (open && !cmWasOpen) cmReturn = section.scrollTop;
    section.classList.toggle('cmon', open);
    cmHost.hidden = !open;
    if (!open) {
      cmKey = null;
      cmLink = null;
      return false;
    }
    /* The Overview map is measured from its own box, which is hidden now: draw it again on return. */
    maps.overview.key = null;
    cmCard.att = null;
    drawContextMap();
    showCard(cmCard);
    if (!cmWasOpen) {
      section.scrollTop = 0;
      var title = cmHost.querySelector('.cmtitle');
      if (title && lastView !== null) {
        title.setAttribute('tabindex', '-1');
        title.focus();
      }
    }
    cmWasOpen = true;
    return true;
  };
  /** Once the Overview is drawn again, the reader is where they left it, on the button they used. */
  var returnFromContextMap = function () {
    if (!cmWasOpen) return;
    cmWasOpen = false;
    if (state.view !== 'overview') return;
    doc.getElementById('view-overview').scrollTop = cmReturn;
    var b = doc.querySelector('#map-overview .cmopen');
    if (b && !findOpen) b.focus({ preventScroll: true });
  };

`;
