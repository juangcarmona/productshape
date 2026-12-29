// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const overviewMap = String.raw`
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
        var drawn = {};
        for (var t = 0; t < touching.length; t += 1) {
          var ra = m.rects[touching[t].from];
          var rb = m.rects[touching[t].to];
          if (!ra || !rb) continue;
          var pair = touching[t].from + ' ' + touching[t].to;
          if (hasOwn(drawn, pair)) continue;
          drawn[pair] = true;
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

  /* Kinds fill rows edge to edge in Columns order. Every split into rows is tried; the shortest
     drawing whose chips keep their full label size wins, the first one on a tie. */
  var W_CHIP_H = 30;
  var W_CHIP_PY = 36;
  var W_HEAD = 40;
  var W_MIN = 155;
  var drawWideOverview = function (m) {
    var W = Math.max(480, viewSize(m).w - 48);
    var tileH = function (kind, cols) {
      var blocks = blocksOf(kind);
      var h = W_HEAD + 8;
      for (var b = 0; b < blocks.length; b += 1) h += (hasOwn(CONTEXT_REL, kind) ? 22 : 0) + Math.ceil(blocks[b].list.length / cols) * W_CHIP_PY;
      return h;
    };
    var rowOf = function (i, j) {
      var t = j - i;
      var total = Math.floor((W + 16 - 30 * t) / W_MIN);
      if (total < t) return null;
      var pitch = (W + 16 - 30 * t) / total;
      var cols = [];
      var used = 0;
      for (var a = i; a < j; a += 1) {
        var need = Math.max(1, Math.ceil(((LABELS[COLUMNS[a]] || COLUMNS[a]).length * 7.6 + 90 + (opensContextMap(COLUMNS[a]) ? CMOPEN_W : 0)) / pitch));
        cols.push(need);
        used += need;
      }
      if (used > total) return null;
      while (used < total) {
        var pick = -1;
        var tall = -1;
        for (var c = 0; c < t; c += 1) {
          var n = orderByKind[COLUMNS[i + c]].length;
          var h = tileH(COLUMNS[i + c], cols[c]) + (cols[c] >= n ? -10000 * cols[c] : 0);
          if (pick < 0 || h > tall) { pick = c; tall = h; }
        }
        cols[pick] += 1;
        used += 1;
      }
      var height = 0;
      var waste = 0;
      for (var d = 0; d < t; d += 1) {
        height = Math.max(height, tileH(COLUMNS[i + d], cols[d]));
        waste += Math.max(0, cols[d] - orderByKind[COLUMNS[i + d]].length);
      }
      return { i: i, cols: cols, pitch: pitch, h: height, cost: height + 16 + waste * 12 };
    };
    var best = [{ cost: 0, rows: [] }];
    for (var j = 1; j <= COLUMNS.length; j += 1) {
      best[j] = null;
      for (var i = 0; i < j; i += 1) {
        var row = best[i] && rowOf(i, j);
        if (row && (!best[j] || best[i].cost + row.cost < best[j].cost)) best[j] = { cost: best[i].cost + row.cost, rows: best[i].rows.concat([row]) };
      }
    }
    var rows = (best[COLUMNS.length] || { rows: [] }).rows;
    var height = 0;
    for (var r = 0; r < rows.length; r += 1) height += rows[r].h + 16;
    resetPlane(m, W, Math.max(1, height - 16));
    var y = 0;
    for (var q = 0; q < rows.length; q += 1) {
      var x = 0;
      for (var k = 0; k < rows[q].cols.length; k += 1) {
        var kind = COLUMNS[rows[q].i + k];
        var cols = rows[q].cols[k];
        var w = cols * rows[q].pitch + 14;
        var box = el('div', 'tile k-' + kind);
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', (LABELS[kind] || kind) + ', ' + orderByKind[kind].length);
        box.style.left = x + 'px';
        box.style.top = y + 'px';
        box.style.width = w + 'px';
        box.style.height = rows[q].h + 'px';
        var head = el('div', 'tile-h');
        head.appendChild(tokenFor(kind));
        head.appendChild(el('span', null, LABELS[kind] || kind));
        head.appendChild(el('span', 'n', orderByKind[kind].length));
        contextMapButton(head, kind);
        box.appendChild(head);
        m.plane.appendChild(box);
        var blocks = blocksOf(kind);
        var cy = y + W_HEAD;
        for (var b = 0; b < blocks.length; b += 1) {
          if (hasOwn(CONTEXT_REL, kind)) {
            var ctx = el('div', 'ctx', contextLabel(blocks[b].key));
            ctx.style.left = x + 10 + 'px';
            ctx.style.top = cy + 'px';
            ctx.style.maxWidth = w - 20 + 'px';
            m.plane.appendChild(ctx);
            cy += 22;
          }
          for (var c = 0; c < blocks[b].list.length; c += 1) {
            var a = blocks[b].list[c];
            var chip = placeButton(m, 'mchip', a.id, { x: x + 10 + (c % cols) * rows[q].pitch, y: cy + Math.floor(c / cols) * W_CHIP_PY, w: rows[q].pitch - 6, h: W_CHIP_H }, a.kind);
            chip.insertBefore(doc.createTextNode(a.id.replace(/^[A-Z][A-Z0-9]*-/, '')), chip.firstChild);
          }
          cy += Math.ceil(blocks[b].list.length / cols) * W_CHIP_PY;
        }
        x += w + 16;
      }
      y += rows[q].h + 16;
    }
    return true;
  };

  var buildOverviewMap = function () {
    var m = maps.overview;
    var phone = isPhone();
    var builtKey = 'built|' + statusKey() + '|' + (phone ? 'phone' : 'wide|' + viewSize(m).w);
    if (!m.view || m.key === builtKey) return false;
    m.key = builtKey;
    if (!phone) return drawWideOverview(m);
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
      contextMapButton(head, tile.kind);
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
          chip.insertBefore(doc.createTextNode(a.id.replace(/^[A-Z][A-Z0-9]*-/, '')), chip.firstChild);
        }
        cy += Math.ceil(block.list.length / tile.cols) * CHIP_PY;
      }
    }
    return true;
  };

`;
