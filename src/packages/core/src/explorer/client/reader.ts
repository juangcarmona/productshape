// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const reader = String.raw`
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
    /* One row per artifact: a relationship repeated by several transitions states how often. */
    var times = {};
    for (var c = 0; c < edges.length; c += 1) times[otherEnd(edges[c], direction)] = (times[otherEnd(edges[c], direction)] || 0) + 1;
    for (var i = 0; i < edges.length; i += 1) {
      var id = otherEnd(edges[i], direction);
      if (!times[id]) continue;
      var row = relationshipEntry(edges[i], direction);
      if (times[id] > 1) row.appendChild(el('span', 'aid', '× ' + times[id]));
      list.appendChild(row);
      times[id] = 0;
    }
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
    if (state.cat.u && CI) crumbs.push(CI.label(state.cat.u));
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

    if (a.lc) lifecycleSection(host, a);
    var body = el('div', 'body');
    /* a.body is Markdown already rendered and escaped at generation time. */
    body.innerHTML = a.body;
    linkIdentifiers(body);
    host.appendChild(body);
    if (EV) EV.section(host, a);
    if (CI) CI.section(host, a);

    var rels = el('div', 'rels');
    rels.appendChild(el('h4', 'relhead', 'Relationships'));
    relationshipList(rels, 'Declares (references)', outgoing[a.id], 'out');
    relationshipList(rels, 'Referenced by (derived)', incoming[a.id], 'in');
    host.appendChild(rels);
  };

`;
