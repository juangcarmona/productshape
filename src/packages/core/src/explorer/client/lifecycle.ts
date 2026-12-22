// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const lifecycle = String.raw`
  /* ------------------------------------------------------ the state diagram */

  /*
   * States stand in one column in authored order; transitions run between them. A step to the next
   * state goes straight down; every other step takes a lane beside the column, down on the left, up
   * and same-state on the right. Lanes are assigned so no two lines overlap, whatever the lifecycle.
   * The numbers join each line to its entry in the list; they state no order.
   */
  var LANE = 34;
  var BADGE = 24;
  var drawLifecycle = function (a, width) {
    var lc = a.lc;
    var at = {};
    for (var i = 0; i < lc.states.length; i += 1) at[lc.states[i].id] = i;
    var bundles = [];
    var seen = {};
    for (var t = 0; t < lc.transitions.length; t += 1) {
      var tr = lc.transitions[t];
      for (var f = 0; f < tr.from.length; f += 1) {
        if (!hasOwn(at, tr.from[f]) || !hasOwn(at, tr.to)) continue;
        var key = tr.from[f] + '>' + tr.to;
        if (!hasOwn(seen, key)) {
          seen[key] = bundles.length;
          bundles.push({ a: at[tr.from[f]], b: at[tr.to], list: [] });
        }
        if (bundles[seen[key]].list.indexOf(t) < 0) bundles[seen[key]].list.push(t);
      }
    }
    /* Heights first: a state is tall enough for its own loop, a gap for the steps that cross it. */
    var gap = [];
    var loops = [];
    for (var g = 0; g < lc.states.length; g += 1) {
      gap.push(56);
      loops.push(0);
    }
    var lanes = { left: [], right: [] };
    for (var b = 0; b < bundles.length; b += 1) {
      var bu = bundles[b];
      bu.side = bu.a === bu.b ? 'loop' : bu.b === bu.a + 1 ? 'mid' : bu.b > bu.a ? 'left' : 'right';
      if (bu.side === 'loop') loops[bu.a] = bu.list.length;
      else if (bu.side === 'mid') gap[bu.a] = Math.max(gap[bu.a], 40 + Math.ceil(bu.list.length / 4) * BADGE);
      else {
        var low = Math.min(bu.a, bu.b);
        gap[low] = Math.max(gap[low], bu.list.length * BADGE + 8);
      }
    }
    /* Lane numbers: the shortest reach sits closest to the states. */
    var assign = function (side, base) {
      var mine = bundles.filter(function (x) { return x.side === side; });
      mine.sort(function (x, y) { return Math.abs(x.a - x.b) - Math.abs(y.a - y.b) || Math.min(x.a, x.b) - Math.min(y.a, y.b); });
      var most = base;
      for (var m = 0; m < mine.length; m += 1) {
        var lo = Math.min(mine[m].a, mine[m].b);
        var hi = Math.max(mine[m].a, mine[m].b);
        var lane = base;
        while (lanes[side].some(function (o) { return o.lane === lane && !(o.hi <= lo || o.lo >= hi); })) lane += 1;
        mine[m].lane = lane;
        lanes[side].push({ lane: lane, lo: lo, hi: hi });
        most = Math.max(most, lane + 1);
      }
      return most;
    };
    var hasLoop = loops.some(function (n) { return n > 0; });
    var leftN = assign('left', 0);
    var rightN = assign('right', hasLoop ? 1 : 0);
    var nx = leftN * LANE + (leftN ? 14 : 2);
    var rightW = rightN * LANE + (rightN ? 14 : 2);
    var nw = Math.max(132, Math.min(300, width - nx - rightW));
    var W = nx + nw + rightW;
    var boxes = [];
    var y = 2;
    for (var n = 0; n < lc.states.length; n += 1) {
      var st = lc.states[n];
      var lines = Math.ceil((st.title.length * 8.6) / (nw - 26));
      var h = Math.max(20 + lines * 19 + (st.initial || st.terminal ? 17 : 0) + (lensOn() ? 0 : 17), loops[n] * BADGE + 26, 46);
      boxes.push({ y: y, h: h });
      y += h + (n < lc.states.length - 1 ? gap[n] : 2);
    }
    var fig = el('div', 'lcfig');
    fig.style.width = W + 'px';
    fig.style.height = y + 'px';
    var svg = svgEl('svg', { width: W, height: y, 'aria-hidden': 'true', focusable: 'false' });
    fig.appendChild(svg);
    for (var s = 0; s < lc.states.length; s += 1) {
      var state0 = lc.states[s];
      var node = el('div', 'lcstate' + (state0.terminal ? ' end' : ''));
      node.setAttribute('data-state', String(s));
      node.style.left = nx + 'px';
      node.style.top = boxes[s].y + 'px';
      node.style.width = nw + 'px';
      node.style.height = boxes[s].h + 'px';
      if (state0.initial || state0.terminal) node.appendChild(el('span', 'lcmark', state0.initial ? '● Starts here' : '◉ Ends here'));
      node.appendChild(el('strong', null, state0.title));
      if (!lensOn()) node.appendChild(el('span', 'aid mono', state0.id));
      fig.appendChild(node);
    }
    var used = { left: [], right: [] };
    var port = function (index, side) {
      /* Lines meeting one side of a state arrive at separate heights. */
      var c = (used[side][index] = (used[side][index] || 0) + 1);
      return boxes[index].y + 9 + (c - 1) * 9;
    };
    var foot = function (index, side) {
      var c = (used[side]['f' + index] = (used[side]['f' + index] || 0) + 1);
      return boxes[index].y + boxes[index].h - 9 - (c - 1) * 9;
    };
    var ordered = bundles.slice().sort(function (p, q) { return (q.lane || 0) - (p.lane || 0); });
    for (var e = 0; e < ordered.length; e += 1) {
      var edge = ordered[e];
      var A = boxes[edge.a];
      var B = boxes[edge.b];
      var d;
      var tip;
      var bx;
      var by;
      if (edge.side === 'mid') {
        var mx = nx + nw / 2;
        d = 'M' + mx + ' ' + (A.y + A.h) + ' V' + (B.y - 7);
        tip = 'M' + mx + ' ' + (B.y - 1) + ' l-5 -9 h10 z';
        bx = mx;
        by = (A.y + A.h + B.y) / 2 - 3;
      } else {
        var right = edge.side !== 'left';
        var dir = right ? 1 : -1;
        var x0 = right ? nx + nw : nx;
        var lx = x0 + dir * (14 + (edge.lane || 0) * LANE + (edge.side === 'loop' ? 4 : 10));
        var y1;
        var y2;
        if (edge.side === 'loop') {
          var half = Math.max(12, edge.list.length * BADGE / 2 + 2);
          y1 = A.y + A.h / 2 - half;
          y2 = A.y + A.h / 2 + half;
        } else if (edge.b > edge.a) {
          y1 = foot(edge.a, 'left');
          y2 = port(edge.b, 'left');
        } else {
          y1 = port(edge.a, 'right');
          y2 = foot(edge.b, 'right');
        }
        var v = y2 > y1 ? 1 : -1;
        d = 'M' + x0 + ' ' + y1 + ' H' + (lx - dir * 9) + ' Q' + lx + ' ' + y1 + ' ' + lx + ' ' + (y1 + v * 9) + ' V' + (y2 - v * 9) + ' Q' + lx + ' ' + y2 + ' ' + (lx - dir * 9) + ' ' + y2 + ' H' + (x0 + dir * 7);
        tip = 'M' + (x0 + dir) + ' ' + y2 + ' l' + dir * 9 + ' -5 v10 z';
        bx = lx;
        by = (y1 + y2) / 2;
      }
      var g1 = svgEl('g', { 'data-t': ' ' + edge.list.join(' ') + ' ', 'data-a': edge.a, 'data-b': edge.b });
      g1.appendChild(svgEl('path', { d: d, class: 'lcline' }));
      g1.appendChild(svgEl('path', { d: tip, class: 'lctip' }));
      svg.appendChild(g1);
      for (var k = 0; k < edge.list.length; k += 1) {
        var no = edge.list[k];
        var badge = el('button', 'lcno', no + 1);
        badge.type = 'button';
        badge.setAttribute('data-n', String(no));
        badge.title = lc.transitions[no].title;
        badge.setAttribute('aria-label', no + 1 + ': ' + lc.transitions[no].title + ', from ' + lc.states[edge.a].title + ' to ' + lc.states[edge.b].title);
        var inRow = edge.side === 'mid' ? Math.min(4, edge.list.length - Math.floor(k / 4) * 4) : 1;
        var px = edge.side === 'mid' ? bx + ((k % 4) - (inRow - 1) / 2) * BADGE : bx;
        var rows = edge.side === 'mid' ? Math.ceil(edge.list.length / 4) : edge.list.length;
        var py = by + ((edge.side === 'mid' ? Math.floor(k / 4) : k) - (rows - 1) / 2) * BADGE;
        badge.style.left = px - 10 + 'px';
        badge.style.top = py - 10 + 'px';
        fig.appendChild(badge);
      }
    }
    return fig;
  };

  var stateTitle = function (lc, id) {
    for (var i = 0; i < lc.states.length; i += 1) if (lc.states[i].id === id) return lc.states[i].title;
    return id;
  };
  /** The diagram and, joined to it by number, every transition with what starts, limits and illustrates it. */
  var lifecycleSection = function (host, a) {
    var lc = a.lc;
    var section = el('section', 'csec lcsec k-' + a.kind);
    section.appendChild(el('h4', null, 'States and transitions'));
    var wrap = el('div', 'lcwrap');
    section.appendChild(wrap);
    host.appendChild(section);
    var holder = el('div', 'lcscroll');
    wrap.appendChild(holder);
    var beside = section.clientWidth >= 620;
    holder.appendChild(drawLifecycle(a, beside ? 330 : Math.max(260, section.clientWidth || 340)));
    if (beside) section.classList.add('wide');
    var list = el('ol', 'lclist');
    var examples = {};
    for (var p = 0; p < ARTIFACTS.length; p += 1) {
      var c = ARTIFACTS[p].covers;
      if (c && c[0] === a.id) (examples[c[1]] = examples[c[1]] || []).push(ARTIFACTS[p].id);
    }
    var fact = function (dl, label, ids, empty) {
      if (ids.length === 0 && !empty) return;
      dl.appendChild(el('dt', null, label));
      var dd = el('dd');
      if (ids.length === 0) dd.appendChild(el('span', 'none', empty));
      for (var i = 0; i < ids.length; i += 1) {
        if (i > 0) dd.appendChild(doc.createTextNode(', '));
        if (!byId[ids[i]]) dd.appendChild(doc.createTextNode(ids[i]));
        else {
          var link = doc.createElement('a');
          link.href = artifactHref(ids[i]);
          link.textContent = byId[ids[i]].title || ids[i];
          dd.appendChild(link);
        }
      }
      dl.appendChild(dd);
    };
    for (var t = 0; t < lc.transitions.length; t += 1) {
      var tr = lc.transitions[t];
      var li = el('li');
      li.setAttribute('data-n', String(t));
      var d = el('details');
      var sum = el('summary');
      sum.appendChild(el('span', 'lcno', t + 1));
      var words = el('span', 'lcwords');
      words.appendChild(el('strong', null, tr.title));
      words.appendChild(el('span', 'cnote', tr.from.map(function (id) { return stateTitle(lc, id); }).join(' or ') + ' → ' + (tr.from.length === 1 && tr.from[0] === tr.to ? 'stays the same' : stateTitle(lc, tr.to))));
      if (!lensOn()) words.appendChild(el('span', 'aid mono', tr.id));
      sum.appendChild(words);
      d.appendChild(sum);
      var dl = el('dl');
      if (tr.trigger) {
        dl.appendChild(el('dt', null, 'When'));
        dl.appendChild(el('dd', null, tr.trigger));
      }
      fact(dl, 'Moved by', tr.by);
      fact(dl, 'Must obey', tr.rules);
      fact(dl, 'Happens in', tr.cases);
      fact(dl, 'Illustrated by', examples[tr.id] || [], 'No behaviour in this model.');
      d.appendChild(dl);
      li.appendChild(d);
      list.appendChild(li);
    }
    wrap.appendChild(list);

    var light = function (match, states) {
      section.classList.toggle('lit', Boolean(match));
      var gs = section.querySelectorAll('.lcfig g');
      var near = states || {};
      for (var i = 0; i < gs.length; i += 1) {
        var on = Boolean(match) && match(gs[i]);
        gs[i].classList.toggle('on', on);
        if (on) near[gs[i].getAttribute('data-a')] = near[gs[i].getAttribute('data-b')] = true;
      }
      var nodes = section.querySelectorAll('.lcstate');
      for (var n = 0; n < nodes.length; n += 1) nodes[n].classList.toggle('on', Boolean(near[nodes[n].getAttribute('data-state')]));
      var numbered = section.querySelectorAll('[data-n]');
      for (var b = 0; b < numbered.length; b += 1) {
        var no = numbered[b].getAttribute('data-n');
        var lit = false;
        for (var j = 0; j < gs.length; j += 1) if (gs[j].classList.contains('on') && gs[j].getAttribute('data-t').indexOf(' ' + no + ' ') >= 0 && (!match.n || match.n === no)) lit = true;
        numbered[b].classList.toggle('on', lit);
      }
    };
    var follow = function (ev) {
      var hit = ev.target instanceof Element ? ev.target.closest('[data-n], [data-state]') : null;
      if (!hit) {
        light(null);
        return;
      }
      var m;
      if (hit.hasAttribute('data-n')) {
        var n = hit.getAttribute('data-n');
        m = function (g) { return g.getAttribute('data-t').indexOf(' ' + n + ' ') >= 0; };
        m.n = n;
        light(m);
      } else {
        var s = hit.getAttribute('data-state');
        m = function (g) { return g.getAttribute('data-a') === s; };
        var self = {};
        self[s] = true;
        light(m, self);
      }
    };
    section.addEventListener('mouseover', follow);
    section.addEventListener('focusin', follow);
    section.addEventListener('mouseleave', function () { light(null); });
    section.addEventListener('focusout', function (ev) { if (!ev.relatedTarget || !section.contains(ev.relatedTarget)) light(null); });
    section.addEventListener('click', function (ev) {
      var badge = ev.target instanceof Element ? ev.target.closest('button.lcno') : null;
      if (!badge) return;
      var entry = section.querySelector('li[data-n="' + badge.getAttribute('data-n') + '"] details');
      entry.open = true;
      entry.querySelector('summary').focus({ preventScroll: true });
      if (entry.scrollIntoView) entry.scrollIntoView({ block: 'nearest' });
    });
  };

`;
