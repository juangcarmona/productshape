// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const routing = String.raw`
  /* ---------------------------------------------------------------- routing */

  var views = ['overview', 'focus', 'columns', 'artifacts'];

  /*
   * Everything the reader can share lives in the address, in a fixed serialization order so identical
   * states produce identical addresses: v = the context map, open in place of the Overview, t = the
   * statuses shown when they are not the default, k = kind, c = bounded context, f = name/ID filter
   * (inbound from earlier pages), q = search query while the search dialog is open, x = the Focus
   * view groups whose disclosure the reader flipped, a = chosen appearance, m = collapsed master
   * area, l = the business lens, r = the recorded-results filter (only on a page generated with evidence),
   * u = the citation filter (only on a page generated with citations) and o = the map overlay that
   * is on: c = coverage, u = citations. An earlier page's s = one status is read as t.
   */
  var CAT_KEYS = ['v', 't', 'k', 'c', 'f', 'r', 'u', 'q', 'x', 'a', 'm', 'l', 'o'];
  var PRESENTATION = ['a', 'm', 'l', 'o'];
  var emptyCat = function () {
    return { v: null, t: null, k: null, c: null, f: null, r: null, u: null, q: null, x: null, a: null, m: null, l: null, o: null };
  };
  var catWith = function (base, changes) {
    var cat = emptyCat();
    for (var i = 0; i < CAT_KEYS.length; i += 1) {
      var key = CAT_KEYS[i];
      cat[key] = base && base[key] ? base[key] : null;
      if (changes && hasOwn(changes, key)) cat[key] = changes[key] || null;
    }
    return cat;
  };
  var catQuery = function (cat) {
    if (!cat) return '';
    var parts = [];
    for (var i = 0; i < CAT_KEYS.length; i += 1) {
      var key = CAT_KEYS[i];
      if (cat[key]) parts.push(key + '=' + encodeURIComponent(cat[key]));
    }
    return parts.length > 0 ? '?' + parts.join('&') : '';
  };
  var catParse = function (query) {
    var cat = emptyCat();
    if (!query) return cat;
    var pairs = query.split('&');
    for (var i = 0; i < pairs.length; i += 1) {
      var eq = pairs[i].indexOf('=');
      if (eq < 1) continue;
      var key = pairs[i].slice(0, eq);
      if (CAT_KEYS.indexOf(key) < 0 && key !== 's') continue;
      try {
        cat[key] = decodeURIComponent(pairs[i].slice(eq + 1)) || null;
      } catch (err) {
        /* An undecodable value is treated as absent rather than crashing the address. */
      }
    }
    if (cat.v !== 'c') cat.v = null;
    /* An entry point or an earlier address that names one status shows that status alone. */
    if (cat.s || cat.t) cat.t = statusParam((cat.t || cat.s).split(','));
    delete cat.s;
    if (cat.a !== 'light' && cat.a !== 'dark') cat.a = null;
    if (cat.m !== 'rail') cat.m = null;
    if (cat.l !== 'b' && cat.l !== 'm') cat.l = null;
    if (cat.r && !(EV && EV.valid(cat.r))) cat.r = null;
    if (cat.u && !(CI && CI.valid(cat.u))) cat.u = null;
    if (!(cat.o === 'c' && EV) && !(cat.o === 'u' && CI)) cat.o = null;
    if (cat.x && !/^[a-z-]+(,[a-z-]+)*$/.test(cat.x)) cat.x = null;
    return cat;
  };

  var parseHash = function (raw) {
    var hash = (raw || '').replace(/^#/, '');
    var q = hash.indexOf('?');
    var cat = emptyCat();
    if (q >= 0) {
      cat = catParse(hash.slice(q + 1));
      hash = hash.slice(0, q);
    }
    if (hash === '' || hash === '/') return { view: 'overview', id: null, legacy: false, cat: cat };
    var routed = /^\/(overview|focus|columns|artifacts)(?:\/(.+))?$/.exec(hash);
    if (routed) {
      var routedId = null;
      try {
        routedId = routed[2] ? decodeURIComponent(routed[2]) : null;
      } catch (err) {
        routedId = routed[2];
      }
      return { view: routed[1], id: routedId, legacy: false, cat: cat };
    }
    /* Routes earlier Product Explorer pages (formerly Product Snapshots) produced for their projections resolve in place: a focused
       projection becomes the Focus view, the others the Overview. */
    var focused = /^\/graph\/focus\/(.+)$/.exec(hash);
    if (focused) {
      return { view: 'focus', id: decodeURIComponent(focused[1]), legacy: false, cat: cat, stale: true };
    }
    if (hash === '/graph' || hash === '/graph/layers' || hash === '/graph/focus') {
      return { view: 'overview', id: null, legacy: false, cat: cat, stale: true };
    }
    /* Legacy fragment produced by earlier Product Explorer pages (formerly Product Snapshots): a bare artifact identifier. Permanent. */
    if (/^[A-Z][A-Z0-9]*(-[A-Z0-9]+)+$/.test(hash)) {
      return { view: 'artifacts', id: hash, legacy: true, cat: cat };
    }
    return { view: 'artifacts', id: null, legacy: false, bad: hash, cat: cat };
  };

  /* Which address keys each view carries: the Catalog's discovery travels with the Reader and the
     Focus view, so returning to the list resumes it; disclosure belongs to the Focus view only. */
  var onlyKeys = function (cat, keys) {
    var out = emptyCat();
    for (var i = 0; i < keys.length; i += 1) out[keys[i]] = cat[keys[i]] || null;
    return out;
  };
  var hashFor = function (next) {
    var path = next.id ? '/' + next.id : '';
    if (next.view === 'artifacts') return '#/artifacts' + path + catQuery(catWith(next.cat, { v: null, x: null }));
    if (next.view === 'focus') return '#/focus' + path + catQuery(catWith(next.cat, { v: null }));
    if (next.view === 'columns') return '#/columns' + path + catQuery(onlyKeys(next.cat, ['t', 'q', 'a', 'm', 'l', 'o']));
    return (next.id ? '#/overview' + path : '#/') + catQuery(onlyKeys(next.cat, ['v', 't', 'q', 'a', 'm', 'l', 'o']));
  };

  var state = { view: 'overview', id: null, cat: emptyCat(), unknown: null };
  var suppress = false;

  /** The discovery an artifact link carries: the filters, never the open dialog or disclosure. */
  var linkCat = function () {
    return catWith(state.cat, { v: null, q: null, x: null, a: null, m: null, l: null, o: null });
  };
  var artifactHref = function (id) {
    return '#/artifacts/' + id + catQuery(linkCat());
  };

  /**
   * The single owner of state transitions. Every surface calls this; none mutates state. The
   * reader's presentation choices ride along on every transition unless one of them is the change.
   */
  var go = function (next, mode, keepPresentation) {
    var cat = catWith(next.cat, {});
    if (keepPresentation !== false) {
      for (var p = 0; p < PRESENTATION.length; p += 1) cat[PRESENTATION[p]] = state.cat[PRESENTATION[p]];
      /* The status filter stays as it is from view to view, unless the target names its own. */
      if (!cat.t) cat.t = state.cat.t;
    }
    var resolved = { view: next.view, id: next.id || null, cat: cat, unknown: next.unknown || null };
    var target = hashFor(resolved);
    if (mode === 'replace') {
      var replaced = false;
      try {
        history.replaceState(null, '', target);
        replaced = true;
      } catch (err) {
        /* Some browsers refuse history manipulation on file:// URLs. */
      }
      if (!replaced && location.hash !== target) {
        suppress = true;
        location.hash = target;
      }
      state = resolved;
      render();
      return;
    }
    if (location.hash === target) {
      state = resolved;
      render();
      return;
    }
    location.hash = target;
  };

  var fromAddress = function () {
    var parsed = parseHash(location.hash);
    var unknown = null;
    if (parsed.id && !byId[parsed.id]) unknown = parsed.id;
    if (parsed.bad) unknown = parsed.bad;
    if ((parsed.legacy || parsed.stale) && !unknown) {
      /* Resolve, then normalize in place so no redundant history entry is created. */
      state.cat = catWith(state.cat, { a: parsed.cat.a, m: parsed.cat.m, l: parsed.cat.l });
      go({ view: parsed.view, id: parsed.id, cat: parsed.cat }, 'replace');
      syncFind();
      return;
    }
    if (parsed.view === 'focus' && !parsed.id && !unknown) {
      /* The Focus view always has a focus: the current selection, or the first artifact drawn. */
      var chosen = defaultFocusId();
      if (chosen) {
        state.cat = catWith(state.cat, { a: parsed.cat.a, m: parsed.cat.m, l: parsed.cat.l });
        go({ view: 'focus', id: chosen, cat: parsed.cat }, 'replace');
        syncFind();
        return;
      }
    }
    if (unknown) parsed.view = 'artifacts';
    state = { view: parsed.view, id: unknown ? null : parsed.id, cat: parsed.cat, unknown: unknown };
    render();
    syncFind();
  };

  /* Presentation choices are added to every same-document link at the moment it is followed, so
     links built earlier — including the ones in the generated markup — never drop or revert them. */
  var withPresentation = function (href) {
    var q = href.indexOf('?');
    var path = q >= 0 ? href.slice(0, q) : href;
    var cat = catWith(catParse(q >= 0 ? href.slice(q + 1) : ''), { a: state.cat.a, m: state.cat.m, l: state.cat.l });
    if (!/[?&][st]=/.test(href)) cat.t = state.cat.t;
    if (path === '#/' || path === '#') cat = onlyKeys(cat, ['t', 'q', 'a', 'm', 'l']);
    return path + catQuery(cat);
  };

`;
