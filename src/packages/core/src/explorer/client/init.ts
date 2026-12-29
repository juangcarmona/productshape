// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const init = String.raw`
  /* ------------------------------------------------------------------ render */

  var lastView = null;
  var lastId = null;
  var detailKey = null;

  var render = function () {
    applyPresentation();
    renderStatusFilter();
    renderSummaryLine();
    renderHiddenNeighbours();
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
      links[l].setAttribute('href', hashFor({ view: target, id: carried, cat: target === 'artifacts' || target === 'focus' ? linkCat() : catWith(emptyCat(), { t: state.cat.t }) }));
    }
    doc.body.setAttribute('data-pane', state.view === 'artifacts' && (state.id || state.unknown) ? 'detail' : 'master');

    var fromPanel = Boolean(panelEl) && panelEl.contains(doc.activeElement);
    renderPanel();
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
              : contextMapOpen()
                ? 'Context map · ' + explorerTitle
                : state.view !== 'overview' && viewName
                ? viewName + ' · ' + explorerTitle
                : explorerTitle;
    if (state.view === 'artifacts' && (changedView || changedId)) revealCurrent();

    /* Focus lands somewhere meaningful after a view or selection change, never lost. */
    if ((changedView || changedId) && !findOpen && !(fromPanel && !changedView)) {
      var focusTarget = null;
      if (state.view === 'artifacts' && (state.id || state.unknown)) {
        focusTarget = doc.querySelector('#detail h3.artifact');
      } else if (state.view === 'focus' && maps.focus.els[state.id]) {
        /* Refocusing keeps the keyboard on the map: the new centre takes focus. */
        focusTarget = maps.focus.els[state.id];
      } else if ((state.view === 'columns' || state.view === 'overview') && !changedView) {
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
    if (which === 'all') return { k: null, c: null, f: null, r: null, u: null };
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
  wireStatusFilter();
  wireContextMap();
  if (cardEl) {
    cardEl.addEventListener('mouseenter', function () {
      var m = activeMap();
      if (m && m.att && cardEl.hasAttribute('data-passive')) setAttention(m, null);
    });
  }
  window.addEventListener('resize', function () {
    placeStatusFilter();
    if (contextMapOpen()) {
      drawContextMap();
      return;
    }
    var m = activeMap();
    if (!m || !m.plane) return;
    /* Crossing the phone boundary changes the layout and redraws once; any other resize refits. */
    var want = '|' + (isPhone() ? 'phone' : 'wide');
    if (m.name !== 'columns' || (m.key && m.key.indexOf(want) < 0)) syncMap(true);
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
  var coverageToggles = doc.querySelectorAll('[data-coverage-toggle]');
  for (var ct = 0; ct < coverageToggles.length; ct += 1) coverageToggles[ct].addEventListener('click', toggleOverlay('c'));
  var citationToggles = doc.querySelectorAll('[data-citations-toggle]');
  for (var cg = 0; cg < citationToggles.length; cg += 1) citationToggles[cg].addEventListener('click', toggleOverlay('u'));
  /* The header mark and the summary line lead to a section of the Overview. An address names a view
     or an artifact, so the section is reached by opening the Overview and scrolling to it. */
  var sectionLinks = doc.querySelectorAll('a[href="#h-recorded"], a[href="#h-citations"]');
  for (var sl = 0; sl < sectionLinks.length; sl += 1) {
    sectionLinks[sl].addEventListener('click', function (ev) {
      var heading = doc.getElementById(ev.currentTarget.getAttribute('href').slice(1));
      if (!heading) return;
      ev.preventDefault();
      var reach = function () {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
        if (heading.scrollIntoView) heading.scrollIntoView({ block: 'start' });
      };
      if (state.view === 'overview') {
        reach();
        return;
      }
      /* The Overview is drawn when the address changes; this listener runs after the one that does it. */
      window.addEventListener('hashchange', reach, { once: true });
      go({ view: 'overview', id: null, cat: emptyCat() });
    });
  }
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
    } else if (activeMap() && !contextMapOpen() && (ev.key === '+' || ev.key === '=' || ev.key === '-' || ev.key === '0')) {
      ev.preventDefault();
      if (ev.key === '0') fitMap(activeMap());
      else zoomCentre(activeMap(), ev.key === '-' ? 0.8 : 1.25);
    } else if (ev.key === 'Escape' && contextMapOpen()) {
      escapeContextMap();
    } else if (ev.key === 'Escape' && (state.view === 'columns' || state.view === 'overview') && state.id) {
      stayOn(null);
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
`;
