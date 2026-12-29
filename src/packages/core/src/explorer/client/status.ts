// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const status = String.raw`
  /* --------------------------------------------------------- status filter */

  /*
   * One filter for the whole page (FR-EXPLORER-STATUS). The address carries it as t, a list of the
   * statuses shown, only when it differs from the default: active and draft shown, the rest hidden
   * with their number stated. The Reader and the side panel ignore it.
   */
  var STATUS_ORDER = ['active', 'draft', 'deprecated', 'retired'];
  var statusCount = {};
  for (var sa = 0; sa < ARTIFACTS.length; sa += 1) statusCount[ARTIFACTS[sa].status] = (statusCount[ARTIFACTS[sa].status] || 0) + 1;
  var STATUSES = STATUS_ORDER.filter(function (s) {
    return hasOwn(statusCount, s);
  });
  var DEFAULT_STATUSES = STATUSES.filter(function (s) {
    return s === 'active' || s === 'draft';
  });
  if (DEFAULT_STATUSES.length === 0) DEFAULT_STATUSES = STATUSES;

  /** A list of statuses as the address carries it: known ones, in order, null for the default. */
  var statusParam = function (list) {
    var known = STATUSES.filter(function (s) {
      return list.indexOf(s) >= 0;
    }).join(',');
    return known === '' || known === DEFAULT_STATUSES.join(',') ? null : known;
  };
  var shownStatuses = function () {
    return state.cat.t ? state.cat.t.split(',') : DEFAULT_STATUSES;
  };
  var statusKey = function () {
    return shownStatuses().join(',');
  };
  /** Whether the filter shows this artifact. A status outside the known ones is never hidden. */
  var isShown = function (a) {
    return STATUSES.indexOf(a.status) < 0 || shownStatuses().indexOf(a.status) >= 0;
  };
  var idShown = function (id) {
    return Boolean(byId[id]) && isShown(byId[id]);
  };

  var setStatuses = function (list) {
    go({ view: state.view, id: state.id, cat: catWith(state.cat, { t: statusParam(list) }), unknown: state.unknown }, 'replace', false);
  };

  var statusHost = doc.getElementById('status-filter');
  var statusHome = statusHost ? statusHost.parentNode : null;
  /* The header has no room for it on a phone, where it takes a row of its own beneath. */
  var placeStatusFilter = function () {
    if (!statusHost || !statusHome) return;
    var header = doc.querySelector('header.site');
    if (isPhone()) {
      if (statusHost.parentNode === statusHome) header.parentNode.insertBefore(statusHost, header.nextSibling);
    } else if (statusHost.parentNode !== statusHome) statusHome.appendChild(statusHost);
  };
  var renderStatusFilter = function () {
    var pill = doc.querySelector('nav.views a[data-view="artifacts"] .pill');
    if (pill) pill.textContent = String(ARTIFACTS.filter(isShown).length);
    if (!statusHost || STATUSES.length < 2) return;
    placeStatusFilter();
    var held = statusHost.contains(doc.activeElement) ? doc.activeElement.getAttribute('data-status') : null;
    var on = shownStatuses();
    clear(statusHost);
    statusHost.hidden = false;
    statusHost.appendChild(el('span', 'stl', 'Status'));
    for (var i = 0; i < STATUSES.length; i += 1) {
      var name = STATUSES[i];
      var count = statusCount[name];
      var shown = on.indexOf(name) >= 0;
      var last = shown && on.length === 1;
      var b = el('button', 'fchip');
      b.type = 'button';
      b.setAttribute('data-status', name);
      b.setAttribute('aria-pressed', String(shown));
      b.appendChild(el('span', 'stn', name));
      b.appendChild(el('span', 'stc', shown ? count : count + ' hidden'));
      b.setAttribute('aria-label', name + ', ' + count + (count === 1 ? ' artifact' : ' artifacts') + (shown ? '' : ', hidden'));
      b.title = last ? 'At least one status stays on' : (shown ? 'Hide ' : 'Show ') + 'the ' + count + ' ' + name + (count === 1 ? ' artifact' : ' artifacts');
      /* Kept focusable, so a reader on the keyboard can still learn why it does nothing. */
      if (last) b.setAttribute('aria-disabled', 'true');
      statusHost.appendChild(b);
      if (held === name) b.focus();
    }
  };
  var wireStatusFilter = function () {
    if (!statusHost) return;
    statusHost.addEventListener('click', function (ev) {
      var target = ev.target instanceof Element ? ev.target.closest('[data-status]') : null;
      if (!target || target.getAttribute('aria-disabled') === 'true') return;
      var name = target.getAttribute('data-status');
      var on = shownStatuses();
      setStatuses(
        on.indexOf(name) >= 0
          ? on.filter(function (s) {
              return s !== name;
            })
          : on.concat([name]),
      );
    });
  };

  /** The counts above the Overview count what the filter shows, like everything beneath them. */
  var renderSummaryLine = function () {
    var links = doc.querySelectorAll('#view-overview .ovsum .sumgroup a');
    for (var i = 0; i < links.length; i += 1) {
      var found = /[?&]([ru])=([a-z-]+)/.exec(links[i].getAttribute('href') || '');
      var number = links[i].querySelector('b');
      var layer = found ? (found[1] === 'r' ? EV : CI) : null;
      if (number && layer) number.textContent = String(layer.count(found[2], idShown));
    }
  };

  /** How many neighbours of the focus the filter leaves out of the Focus view. */
  var renderHiddenNeighbours = function () {
    var host = doc.getElementById('focus-hidden');
    if (!host) return;
    var n = 0;
    if (state.view === 'focus' && state.id) {
      for (var i = 0; i < nbrs[state.id].length; i += 1) if (!idShown(nbrs[state.id][i])) n += 1;
    }
    host.textContent = n > 0 ? n + (n === 1 ? ' neighbour' : ' neighbours') + ' hidden by status' : '';
  };

  /**
   * Draw a map with the shown artifacts only, in the order the whole model gives them. The Focus
   * view keeps every column, because the side a kind sits on follows from its place among them all.
   */
  var drawShown = function (draw, name) {
    var wholeOrder = orderByKind;
    var wholeColumns = COLUMNS;
    var kept = {};
    for (var i = 0; i < COLUMNS.length; i += 1) kept[COLUMNS[i]] = wholeOrder[COLUMNS[i]].filter(isShown);
    orderByKind = kept;
    if (name !== 'focus') {
      COLUMNS = wholeColumns.filter(function (kind) {
        /* The region that opens the context map stays, even with none of its artifacts shown. */
        return kept[kind].length > 0 || (name === 'overview' && opensContextMap(kind));
      });
    }
    try {
      return draw();
    } finally {
      orderByKind = wholeOrder;
      COLUMNS = wholeColumns;
    }
  };

`;
