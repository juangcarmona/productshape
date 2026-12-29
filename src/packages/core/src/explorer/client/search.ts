// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const search = String.raw`
  /* ----------------------------------------------------------- ranked search */

  /* Ranking tiers, best first. Ordering is (tier, id): identifiers are unique, so it is total. */
  var TIER_EXACT_ID = 0;
  var TIER_ID_PREFIX = 1;
  var TIER_TITLE_EXACT = 2;
  var TIER_TITLE_PART = 3;
  var TIER_BODY = 4;
  var RESULT_LIMIT = 25;
  var SNIPPET_RADIUS = 60;

  var plainText = null;

  /**
   * Plain text from one rendered body. The generator emits a small, known tag vocabulary and escapes
   * exactly four entities, so stripping tags textually is both exact and far cheaper than parsing
   * every body through the DOM.
   */
  var stripTags = function (html) {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  };
  var searchIndex = function () {
    if (plainText) return plainText;
    plainText = {};
    for (var i = 0; i < ARTIFACTS.length; i += 1) plainText[ARTIFACTS[i].id] = stripTags(ARTIFACTS[i].body);
    return plainText;
  };
  /* Build it once the page is idle, so the reader's first keystroke never waits for it. */
  var warmIndex = function () {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(function () {
        searchIndex();
      });
    } else {
      window.setTimeout(searchIndex, 200);
    }
  };

  /** Classify one artifact against the query, or null when it does not match at all. */
  var scoreArtifact = function (artifact, needle, text) {
    var id = artifact.id.toLowerCase();
    if (id === needle) return { tier: TIER_EXACT_ID };
    if (id.indexOf(needle) === 0) return { tier: TIER_ID_PREFIX };
    var title = (artifact.title || '').toLowerCase();
    if (title === needle || title.indexOf(needle) === 0) return { tier: TIER_TITLE_EXACT };
    /* A kind name is the same kind of intent as a title, so it shares that tier. */
    var kindName = (LABELS[artifact.kind] || artifact.kind).toLowerCase();
    if (kindName === needle || kindName.indexOf(needle) === 0) return { tier: TIER_TITLE_EXACT };
    if (title.indexOf(needle) > 0 || kindName.indexOf(needle) > 0) return { tier: TIER_TITLE_PART };
    if (id.indexOf(needle) > 0) return { tier: TIER_TITLE_PART };
    var body = text[artifact.id] || '';
    var at = body.toLowerCase().indexOf(needle);
    if (at >= 0) return { tier: TIER_BODY, at: at };
    return null;
  };

  /**
   * Score every artifact within the active narrowing, then sort, then cap. Capping during the scan
   * could not rank: it could not know whether a better match lay further down.
   */
  var searchAll = function (needle) {
    var text = searchIndex();
    var hits = [];
    /* Matches the status filter leaves out are counted, so a reader knows that they exist. */
    hits.hidden = 0;
    for (var i = 0; i < ARTIFACTS.length; i += 1) {
      if (!matchesNarrowing(ARTIFACTS[i])) continue;
      var score = scoreArtifact(ARTIFACTS[i], needle, text);
      if (score && !isShown(ARTIFACTS[i])) hits.hidden += 1;
      else if (score) hits.push({ artifact: ARTIFACTS[i], tier: score.tier, at: score.at });
    }
    hits.sort(function (a, b) {
      if (a.tier !== b.tier) return a.tier - b.tier;
      return a.artifact.id < b.artifact.id ? -1 : a.artifact.id > b.artifact.id ? 1 : 0;
    });
    return hits;
  };

  /** A window of the artifact's own text around the match, trimmed at both ends when cut. */
  var snippetFor = function (id, at) {
    var body = searchIndex()[id] || '';
    var from = Math.max(0, at - SNIPPET_RADIUS);
    var to = Math.min(body.length, at + SNIPPET_RADIUS);
    return (from > 0 ? '…' : '') + body.slice(from, to) + (to < body.length ? '…' : '');
  };

  /* ---------------------------------------------------------- search dialog */

  var findEl = doc.getElementById('find');
  var input = doc.getElementById('q-body');
  var results = doc.getElementById('q-body-results');
  var findStatus = doc.getElementById('q-body-status');
  var findOpen = false;
  var findReturn = null;
  var active = -1;
  var shown = [];

  var markActive = function () {
    var items = results.querySelectorAll('li[data-id]');
    for (var i = 0; i < items.length; i += 1) {
      if (i === active) {
        items[i].setAttribute('data-active', 'true');
        items[i].setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', items[i].id);
        if (items[i].scrollIntoView) items[i].scrollIntoView({ block: 'nearest' });
      } else {
        items[i].removeAttribute('data-active');
        items[i].setAttribute('aria-selected', 'false');
      }
    }
    if (active < 0) input.removeAttribute('aria-activedescendant');
  };

  var renderResults = function () {
    var q = input.value.trim();
    clear(results);
    active = -1;
    shown = [];
    input.removeAttribute('aria-activedescendant');
    if (!q) {
      findStatus.textContent = filtersActive() ? 'Type to search within the narrowing below.' : '';
      return;
    }
    var hits = searchAll(q.toLowerCase());
    var unseen = hits.hidden > 0 ? hits.hidden + (hits.length > 0 ? ' more' : '') + ' hidden by status' : '';
    if (hits.length === 0) {
      var none = 'Nothing matches “' + q + '”' + (unseen ? ' among the statuses shown · ' + unseen : '.');
      findStatus.textContent = none;
      results.appendChild(el('li', 'empty', none));
      return;
    }
    shown = hits.slice(0, RESULT_LIMIT);
    /* Truncation is never silent: a reader shown only a limited subset must see the total. */
    findStatus.textContent =
      (hits.length > shown.length
        ? hits.length + ' matches · showing the top ' + shown.length
        : hits.length + (hits.length === 1 ? ' match' : ' matches')) + (unseen ? ' · ' + unseen : '');
    for (var h = 0; h < shown.length; h += 1) {
      var hit = shown[h];
      var li = el('li');
      li.id = 'q-hit-' + h;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.setAttribute('data-id', hit.artifact.id);
      var head = el('span', 'hithead');
      head.appendChild(tokenFor(hit.artifact.kind));
      var link = doc.createElement('a');
      link.href = artifactHref(hit.artifact.id);
      link.textContent = hit.artifact.title || hit.artifact.id;
      head.appendChild(link);
      head.appendChild(el('span', 'aid mono', hit.artifact.id));
      li.appendChild(head);
      /* Only a body match needs an excerpt; for the others the reason is already on screen. */
      if (hit.tier === TIER_BODY && typeof hit.at === 'number') {
        li.appendChild(el('span', 'snippet', snippetFor(hit.artifact.id, hit.at)));
      }
      results.appendChild(li);
    }
  };

  var distinctValues = function (field) {
    var seen = {};
    var out = [];
    for (var i = 0; i < ARTIFACTS.length; i += 1) {
      var v = ARTIFACTS[i][field];
      if (v && !seen[v]) {
        seen[v] = true;
        out.push(v);
      }
    }
    return out.sort();
  };
  var renderFindChips = function () {
    var host = doc.getElementById('find-chips');
    if (!host) return;
    clear(host);
    var row = function (label, key, values, text, withToken) {
      if (values.length === 0) return;
      var r = el('div', 'row');
      r.setAttribute('role', 'group');
      r.setAttribute('aria-label', label);
      r.appendChild(el('span', null, label));
      for (var i = 0; i < values.length; i += 1) {
        var chip = el('button', 'fchip');
        chip.type = 'button';
        chip.setAttribute('data-narrow', key);
        chip.setAttribute('data-value', values[i]);
        chip.setAttribute('aria-pressed', String(state.cat[key] === values[i]));
        if (withToken) chip.appendChild(tokenFor(values[i]));
        chip.appendChild(el('span', null, text(values[i])));
        r.appendChild(chip);
      }
      host.appendChild(r);
    };
    row('Kind', 'k', ORDER, function (k) {
      return LABELS[k] || k;
    }, true);
    row('Context', 'c', distinctValues('context'), contextName);
    if (EV) row('Recorded results', 'r', EV.states(), EV.label);
    if (CI) row('Citations', 'u', CI.states(), CI.label);
  };

  var focusables = function (container) {
    var nodes = container.querySelectorAll('input, button:not([disabled]), a[href], [tabindex="0"]');
    var out = [];
    for (var i = 0; i < nodes.length; i += 1) if (!nodes[i].closest('[hidden]')) out.push(nodes[i]);
    return out;
  };
  var trapTab = function (ev, container) {
    if (ev.key !== 'Tab') return;
    var list = focusables(container);
    if (list.length === 0) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (ev.shiftKey && doc.activeElement === first) {
      last.focus();
      ev.preventDefault();
    } else if (!ev.shiftKey && doc.activeElement === last) {
      first.focus();
      ev.preventDefault();
    }
  };

  var openFind = function () {
    if (!findEl) return;
    if (!findOpen) {
      findReturn = doc.activeElement;
      findOpen = true;
      findEl.hidden = false;
      doc.body.setAttribute('data-find', 'open');
    }
    input.value = state.cat.q || '';
    renderFindChips();
    renderResults();
    input.focus();
  };
  /**
   * Close the dialog. A plain dismissal also drops the query from the address; a dismissal caused
   * by navigating to a result leaves the address to that navigation.
   */
  var closeFind = function (silent, keepFocus) {
    if (!findOpen) return;
    findOpen = false;
    findEl.hidden = true;
    doc.body.removeAttribute('data-find');
    if (!silent && state.cat.q) catalogChanged({ q: null });
    if (!keepFocus && findReturn && findReturn.focus && doc.body.contains(findReturn)) findReturn.focus();
    findReturn = null;
  };
  /** The address decides whether the dialog is open: a query in it means search is in progress. */
  var syncFind = function () {
    if (state.cat.q) openFind();
    else if (findOpen) closeFind(true, false);
  };

  var wireFind = function () {
    if (!findEl || !input || !results || !findStatus) return;
    input.addEventListener('input', function () {
      renderResults();
      var q = input.value.trim() || null;
      if (q !== state.cat.q) catalogChanged({ q: q });
    });
    input.addEventListener('keydown', function (ev) {
      if (shown.length === 0) return;
      if (ev.key === 'ArrowDown') {
        active = active + 1 >= shown.length ? 0 : active + 1;
        markActive();
        ev.preventDefault();
      } else if (ev.key === 'ArrowUp') {
        active = active - 1 < 0 ? shown.length - 1 : active - 1;
        markActive();
        ev.preventDefault();
      } else if (ev.key === 'Enter' && active >= 0) {
        var id = shown[active].artifact.id;
        ev.preventDefault();
        closeFind(true, true);
        go({ view: 'artifacts', id: id, cat: linkCat() });
      }
    });
    findEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        closeFind(false, false);
        return;
      }
      trapTab(ev, findEl);
    });
    findEl.addEventListener('click', function (ev) {
      var target = ev.target instanceof Element ? ev.target : null;
      if (target === findEl) {
        closeFind(false, false);
        return;
      }
      if (!target) return;
      if (target.closest('#find-close')) {
        closeFind(false, false);
        return;
      }
      var chip = target.closest('[data-narrow]');
      if (chip) {
        var key = chip.getAttribute('data-narrow');
        var value = chip.getAttribute('data-value');
        var changes = {};
        changes[key] = state.cat[key] === value ? null : value;
        catalogChanged(changes);
        renderFindChips();
        renderResults();
        input.focus();
        return;
      }
      if (target.closest('a[href^="#/artifacts/"]')) closeFind(true, true);
    });
  };

  var keysEl = doc.getElementById('keys');
  var keysReturn = null;
  var openKeys = function () {
    if (!keysEl || !keysEl.hidden) return;
    keysReturn = doc.activeElement;
    keysEl.hidden = false;
    var close = doc.getElementById('keys-close');
    if (close) close.focus();
  };
  var closeKeys = function () {
    if (!keysEl || keysEl.hidden) return;
    keysEl.hidden = true;
    if (keysReturn && keysReturn.focus && doc.body.contains(keysReturn)) keysReturn.focus();
    keysReturn = null;
  };

`;
