// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const focus = String.raw`
  /* ------------------------------------------------------------- focus view */

  var FBOX_W = 244;
  var FBOX_H = 64;
  var FBOX_GAP = 8;
  var FHEAD = 26;
  var FGROUP_GAP = 16;
  var CENTRE_W = 288;
  var CENTRE_H = 104;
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
    cb.setAttribute('aria-label', (lensOn() ? '' : id + ' — ') + (centre.title || id) + ' (' + (LABELS[centre.kind] || centre.kind) + '), the focus, ' + count + ' direct neighbours. Enter opens its details.');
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
    var key = id + '|' + statusKey() + '|' + (state.cat.x || '') + '|' + (state.cat.l || '') + '|' + (phone ? 'phone' : 'wide|' + viewSize(m).w + 'x' + viewSize(m).h);
    if (m.key === key) return false;
    var refocused = !m.key || m.key.split('|')[0] !== id;
    m.key = key;
    if (focusTrail[focusTrail.length - 1] !== id) focusTrail.push(id);
    if (focusTrail.length > 8) focusTrail.shift();

    var rels = relationsOf(id).filter(function (r) {
      return idShown(r.id);
    });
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
    var heightOf = function (groups, n) {
      n = n || 1;
      var h = 0;
      for (var g = 0; g < groups.length; g += 1) h += FHEAD + 6 + (groups[g].collapsed ? 0 : Math.ceil(groups[g].list.length / n) * (FBOX_H + FBOX_GAP)) + FGROUP_GAP;
      return groups.length > 0 ? h - FGROUP_GAP : 0;
    };
    if (phone) {
      drawPhoneFocus(m, id, centre, rels, sides.right, heightOf);
      return refocused;
    }
    var room = viewSize(m);
    var tight = room.w < 1000;
    var FBOX_W = tight ? 216 : 244;
    var CENTRE_W = tight ? 232 : 288;
    var gap = tight ? 56 : 96;
    var sideW = function (n) {
      return n * FBOX_W + (n - 1) * FBOX_GAP;
    };
    /* A side with no neighbours takes no room, so the drawing stays centred. */
    var leftOn = sides.left.length > 0;
    var rightOn = sides.right.length > 0;
    var sideCols = null;
    for (var nl = 1; nl <= 3; nl += 1) {
      for (var nr = 1; nr <= 3; nr += 1) {
        var tryH = Math.max(heightOf(sides.left, nl), heightOf(sides.right, nr), CENTRE_H + 40);
        var tryW = (leftOn ? sideW(nl) + gap : 0) + CENTRE_W + (rightOn ? sideW(nr) + gap : 0);
        var tryK = (room.w - 48) / (tryW + 48);
        /* Width decides what can be read; height only what needs the wheel. */
        tryK = tryK < 0.8 ? tryK - 1 : Math.min(1.1, Math.max(0.8, (room.h - 60) / (tryH + 24)), tryK) - Math.max(0, (tryH * 0.8) / room.h - 1) * 0.3;
        if (!sideCols || tryK > sideCols.k + 0.02) sideCols = { k: tryK, l: nl, r: nr, h: tryH };
      }
    }
    var H = sideCols.h;
    var LX = 0;
    var CX = leftOn ? sideW(sideCols.l) + gap : 0;
    var RX = CX + CENTRE_W + gap;
    var W = rightOn ? RX + sideW(sideCols.r) : CX + CENTRE_W;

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
    m.fit = { x: ox - 24, y: oy - 12, w: W + 48, h: H + 24 };
    for (var d = 0; d < rest.length && d < slots.length; d += 1) {
      placeButton(m, 'dot', rest[d].id, { x: ox + slots[d].x, y: oy + slots[d].y, w: DOT_W, h: DOT_H }, rest[d].kind);
    }

    var cRect = { x: ox + CX, y: oy + (H - CENTRE_H) / 2, w: CENTRE_W, h: CENTRE_H };
    var placed = [];
    var sideList = [['left', sides.left, ox + LX, sideCols.l], ['right', sides.right, ox + RX, sideCols.r]];
    for (var sd = 0; sd < sideList.length; sd += 1) {
      var groups = sideList[sd][1];
      var gx = sideList[sd][2];
      var sn = sideList[sd][3];
      var gy = oy + (H - heightOf(groups, sn)) / 2;
      for (var g = 0; g < groups.length; g += 1) {
        var group = groups[g];
        var hr = { x: gx, y: gy, w: sideW(sn), h: FHEAD };
        focusGroupHead(m, group, hr);
        gy += FHEAD + 6;
        for (var gm = 0; gm < group.list.length; gm += 1) {
          if (group.collapsed) {
            placed.push({ rel: group.list[gm], rect: hr, box: false });
            continue;
          }
          placed.push({ rel: group.list[gm], rect: { x: gx + (gm % sn) * (FBOX_W + FBOX_GAP), y: gy + Math.floor(gm / sn) * (FBOX_H + FBOX_GAP), w: FBOX_W, h: FBOX_H }, box: true });
        }
        if (!group.collapsed) gy += Math.ceil(group.list.length / sn) * (FBOX_H + FBOX_GAP);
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

`;
