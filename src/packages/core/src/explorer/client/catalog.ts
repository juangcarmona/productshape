// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const catalog = String.raw`
  /* ------------------------------------------------------------ master list */

  var filtersActive = function () {
    return Boolean(state.cat.k || state.cat.c || state.cat.f || state.cat.r || state.cat.u);
  };
  /** Every narrowing but the status filter, which search applies on its own to count what it hides. */
  var matchesNarrowing = function (a) {
    if (state.cat.k && a.kind !== state.cat.k) return false;
    if (state.cat.c && a.context !== state.cat.c) return false;
    if (state.cat.r && !(EV && EV.has(a.id, state.cat.r))) return false;
    if (state.cat.u && !(CI && CI.has(a.id, state.cat.u))) return false;
    if (state.cat.f) {
      var needle = state.cat.f.toLowerCase();
      if (a.id.toLowerCase().indexOf(needle) < 0 && (a.title || '').toLowerCase().indexOf(needle) < 0) return false;
    }
    return true;
  };
  var matchesFilters = function (a) {
    return isShown(a) && matchesNarrowing(a);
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
    if (state.cat.c) chips.push(['c', 'Context: ' + contextName(state.cat.c)]);
    if (state.cat.f) chips.push(['f', 'Name or ID: “' + state.cat.f + '”']);
    if (state.cat.r && EV) chips.push(['r', 'Recorded results: ' + EV.label(state.cat.r) + ' entries']);
    if (state.cat.u && CI) chips.push(['u', 'Citations: ' + CI.label(state.cat.u)]);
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
    /* Its counts follow the status filter, so it is drawn again when the filter changes. */
    if (rail.getAttribute('data-statuses') !== statusKey()) {
      clear(rail);
      rail.setAttribute('data-statuses', statusKey());
      for (var k = 0; k < ORDER.length; k += 1) {
        var kind = ORDER[k];
        var count = 0;
        for (var i = 0; i < ARTIFACTS.length; i += 1) if (ARTIFACTS[i].kind === kind && isShown(ARTIFACTS[i])) count += 1;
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

`;
