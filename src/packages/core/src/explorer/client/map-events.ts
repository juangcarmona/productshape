// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const mapEvents = String.raw`
  /* -------------------------------------------------------------- map events */

  var activeMap = function () {
    return maps[state.view] || null;
  };
  /* The selection, or else the first artifact by identifier of the first kind in the Columns order. */
  var defaultFocusId = function () {
    if (state.id && byId[state.id]) return state.id;
    for (var k = 0; k < COLUMNS.length; k += 1) {
      for (var i = 0; i < ARTIFACTS.length; i += 1) if (ARTIFACTS[i].kind === COLUMNS[k] && isShown(ARTIFACTS[i])) return ARTIFACTS[i].id;
    }
    return null;
  };
  var focusOn = function (id) {
    if (byId[id]) go({ view: 'focus', id: id, cat: catWith(state.cat, { v: null, x: null }) });
  };
  /* Choosing an artifact never changes the view: every surface selects in place. */
  var stayOn = function (id) {
    if (id && !byId[id]) return;
    if (id === state.id) return;
    go({ view: state.view, id: id, cat: state.view === 'artifacts' ? linkCat() : catWith(state.cat, { x: null }) });
  };
  var openPanel = function () {
    if (!state.cat.l) setPresentation({ l: panelMode });
  };
  /** Choosing an artifact selects it; choosing the selected one opens the panel on it. */
  var activate = function (m, id) {
    if (id === state.id) openPanel();
    else stayOn(id);
  };

  var wireMap = function (m) {
    var view = m.view;
    if (!view) return;
    var pointers = {};
    var count = 0;
    var start = null;
    var last = null;
    var pinch = null;
    var spread = function () {
      var ids = Object.keys(pointers);
      if (ids.length < 2) return null;
      var a = pointers[ids[0]];
      var b = pointers[ids[1]];
      return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    var move = function (ev) {
      if (!hasOwn(pointers, String(ev.pointerId))) return;
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var box = view.getBoundingClientRect();
      if (count >= 2) {
        var now = spread();
        if (pinch && now) {
          zoomAt(m, now.x - box.left, now.y - box.top, now.d / pinch.d);
          m.cam.x += now.x - pinch.x;
          m.cam.y += now.y - pinch.y;
          applyCam(m);
        }
        pinch = now;
        m.dragged = true;
        return;
      }
      if (!m.dragged && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 5) return;
      if (!m.dragged) view.setAttribute('data-dragging', '');
      m.dragged = true;
      m.cam.x += ev.clientX - last.x;
      m.cam.y += ev.clientY - last.y;
      last = { x: ev.clientX, y: ev.clientY };
      applyCam(m);
    };
    var up = function (ev) {
      if (!hasOwn(pointers, String(ev.pointerId))) return;
      delete pointers[ev.pointerId];
      count -= 1;
      pinch = count >= 2 ? spread() : null;
      if (count > 0) return;
      view.removeAttribute('data-dragging');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.setTimeout(function () {
        m.dragged = false;
      }, 0);
    };
    view.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      count += 1;
      if (count === 1) {
        start = { x: ev.clientX, y: ev.clientY };
        last = start;
        m.dragged = false;
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      } else {
        pinch = spread();
      }
    });
    view.addEventListener(
      'wheel',
      function (ev) {
        /* A plain wheel scrolls the page past the Overview and pans the other maps; Ctrl or Cmd zooms. */
        if (!ev.ctrlKey && !ev.metaKey) {
          if (m.name === 'overview') return;
          ev.preventDefault();
          m.cam.x -= ev.shiftKey ? ev.deltaY : ev.deltaX;
          m.cam.y -= ev.shiftKey ? 0 : ev.deltaY;
          applyCam(m);
          return;
        }
        ev.preventDefault();
        var box = view.getBoundingClientRect();
        zoomAt(m, ev.clientX - box.left, ev.clientY - box.top, Math.exp(-ev.deltaY * 0.0015));
      },
      { passive: false },
    );
    var idAt = function (target) {
      var hit = target instanceof Element ? target.closest('[data-id]') : null;
      return hit && view.contains(hit) ? hit.getAttribute('data-id') : null;
    };
    view.addEventListener('mouseover', function (ev) {
      if (count === 0) setAttention(m, idAt(ev.target));
    });
    view.addEventListener('mouseleave', function () {
      if (!view.contains(doc.activeElement) || doc.activeElement === view) setAttention(m, null);
    });
    view.addEventListener('focusin', function (ev) {
      var id = idAt(ev.target);
      if (id) setRoving(m, id);
      setAttention(m, id);
    });
    view.addEventListener('focusout', function (ev) {
      if (!ev.relatedTarget || !view.contains(ev.relatedTarget)) setAttention(m, null);
    });
    view.addEventListener('click', function (ev) {
      if (m.dragged) return;
      var target = ev.target instanceof Element ? ev.target : null;
      var group = target ? target.closest('[data-group]') : null;
      if (group) {
        var kind = group.getAttribute('data-group');
        toggleGroup(kind);
        var again = view.querySelector('[data-group="' + kind + '"]');
        if (again) again.focus();
        return;
      }
      var id = idAt(target);
      /* The second click of a double-click belongs to the double-click. */
      if (id && ev.detail < 2) activate(m, id);
      else if (!id && m.name !== 'focus' && state.id) stayOn(null);
    });
    view.addEventListener('dblclick', function (ev) {
      var id = idAt(ev.target);
      if (id && m.name !== 'focus' && !m.dragged) focusOn(id);
    });
    view.addEventListener('keydown', function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var id = idAt(ev.target);
      var arrow = ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'ArrowUp' || ev.key === 'ArrowDown';
      if (ev.target === view) {
        if (arrow) {
          var step = 60;
          m.cam.x += ev.key === 'ArrowLeft' ? step : ev.key === 'ArrowRight' ? -step : 0;
          m.cam.y += ev.key === 'ArrowUp' ? step : ev.key === 'ArrowDown' ? -step : 0;
          applyCam(m);
          ev.preventDefault();
        } else if (ev.key === 'Enter') {
          var first = m.roving || defaultRoving(m);
          if (first) focusChip(m, first);
          ev.preventDefault();
        }
        return;
      }
      if (arrow && id) {
        moveFocus(m, id, ev.key);
        ev.preventDefault();
      } else if (ev.key === 'Enter' && id) {
        ev.preventDefault();
        activate(m, id);
      }
    });
  };
  var wireMapControls = function () {
    var controls = doc.querySelectorAll('[data-zoom]');
    for (var i = 0; i < controls.length; i += 1) {
      controls[i].addEventListener('click', function (ev) {
        var which = ev.currentTarget.getAttribute('data-zoom');
        var m = maps[ev.currentTarget.getAttribute('data-map')];
        if (!m) return;
        if (which === 'in') zoomCentre(m, 1.25);
        else if (which === 'out') zoomCentre(m, 0.8);
        else fitMap(m);
      });
    }
  };

  /** Bring the active map up to date with the page state; returns whether it was rebuilt. */
  var syncMap = function (changedView, changedId) {
    var m = activeMap();
    var contexts = syncContextMap();
    if (contexts) return;
    if (!m) {
      if (cardEl) cardEl.hidden = true;
      returnFromContextMap();
      return;
    }
    var rebuilt = false;
    var held = m.name === 'columns' && m.plane && !changedView ? m.cam : null;
    if (m.name === 'overview') rebuilt = drawShown(buildOverviewMap, m.name);
    else if (m.name === 'focus') rebuilt = drawShown(buildFocusView, m.name);
    else rebuilt = drawShown(buildColumnsView, m.name);
    if (rebuilt || changedView) {
      fitMap(m, true);
      if (held) {
        m.cam = held;
        applyCam(m);
      }
      if (m.name !== 'focus' && state.id && m.els[state.id]) ensureVisible(m, m.rects[state.id]);
      setRoving(m, defaultRoving(m));
    } else if (changedId && state.id && m.els[state.id]) {
      setRoving(m, state.id);
      ensureVisible(m, m.rects[state.id]);
    }
    if (m.name === 'focus' && cardEl) cardEl.removeAttribute('data-key');
    lightMap(m);
    returnFromContextMap();
  };

`;
