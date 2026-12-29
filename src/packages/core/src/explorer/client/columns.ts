// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const columns = String.raw`
  /* ----------------------------------------------------------- columns view */

  var CBOX_W = 262;
  var CBOX_H = 48;
  var CPITCH = 58;
  var COL_PITCH = 322;
  var CTOP = 44;

  var buildColumnsView = function () {
    var m = maps.columns;
    var key = 'built|' + statusKey() + '|' + (state.cat.l || '') + '|' + (isPhone() ? 'phone' : 'wide');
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
    var drawn = {};
    for (var e = 0; e < EDGES.length; e += 1) {
      var pair = EDGES[e].from + ' ' + EDGES[e].to;
      if (hasOwn(drawn, pair)) continue;
      drawn[pair] = true;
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

`;
