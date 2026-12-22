// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const cards = String.raw`
  /* --------------------------------------------------------------- the cards */

  /* The sections of one rendered body, by heading, as text. The body is the generator's escaped
     Markdown, parsed in an inert template, never attached to the document. */
  var sectionsCache = {};
  var sectionsOf = function (a) {
    if (sectionsCache[a.id]) return sectionsCache[a.id];
    var holder = doc.createElement('template');
    holder.innerHTML = a.body || '';
    var out = { first: null, by: {} };
    var current = null;
    var nodes = holder.content ? holder.content.childNodes : [];
    for (var i = 0; i < nodes.length; i += 1) {
      var node = nodes[i];
      if (node.nodeType !== 1) continue;
      var tag = node.tagName;
      var text = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^H[1-6]$/.test(tag)) {
        current = text;
        out.by[current] = out.by[current] || [];
        continue;
      }
      if (!text) continue;
      if (tag === 'UL' || tag === 'OL') {
        var items = node.querySelectorAll('li');
        for (var li = 0; li < items.length; li += 1) {
          var t = (items[li].textContent || '').replace(/\s+/g, ' ').trim();
          if (t && current) out.by[current].push('• ' + t);
        }
      } else if (current) {
        out.by[current].push(text);
      }
      if (!out.first && tag === 'P') out.first = text;
    }
    sectionsCache[a.id] = out;
    return out;
  };
  var statementOf = function (a) {
    var s = sectionsOf(a);
    var named = s.by.Rule || s.by.Statement || s.by.Definition || s.by.Requirement || s.by.Constraint || s.by.Intent || s.by.Purpose;
    return named && named.length > 0 ? named[0] : s.first;
  };

  var cardEl = doc.getElementById('mcard');
  var cardLink = function (id, text, action) {
    var link = doc.createElement('a');
    /* A named artifact is selected in the view the reader is in. */
    link.href = action === 'read' ? artifactHref(id) : '#/' + (action === 'focus' ? 'focus' : state.view) + '/' + id;
    link.textContent = text;
    return link;
  };
  var cardSection = function (host, label, ids, describe, empty) {
    var section = el('section', 'csec');
    var h = el('h4', null, label);
    if (ids.length > 1) h.appendChild(el('span', 'n', ids.length));
    section.appendChild(h);
    if (ids.length === 0) {
      section.appendChild(el('p', 'none', empty || 'None recorded in the model.'));
      host.appendChild(section);
      return;
    }
    var listOf = function (some) {
      var list = el('ul');
      for (var i = 0; i < some.length; i += 1) {
        var li = el('li', 'k-' + byId[some[i]].kind);
        li.appendChild(icon(byId[some[i]].kind));
        var text = el('div');
        text.appendChild(cardLink(some[i], byId[some[i]].title || some[i]));
        if (describe) describe(text, byId[some[i]]);
        li.appendChild(text);
        list.appendChild(li);
      }
      return list;
    };
    section.appendChild(listOf(ids.slice(0, 8)));
    if (ids.length > 8) {
      var more = el('details', 'cmore');
      more.appendChild(el('summary', null, 'Show ' + (ids.length - 8) + ' more'));
      more.appendChild(listOf(ids.slice(8)));
      section.appendChild(more);
    }
    host.appendChild(section);
  };
  /** Distinct artifacts at the other end of a relationship, filtered by kind, in title order. */
  var related = function (id, relKinds, direction, kinds) {
    var edges = direction === 'out' ? outgoing[id] || [] : incoming[id] || [];
    var out = [];
    for (var i = 0; i < edges.length; i += 1) {
      if (relKinds.indexOf(edges[i].kind) < 0) continue;
      var other = direction === 'out' ? edges[i].to : edges[i].from;
      if (!byId[other] || out.indexOf(other) >= 0) continue;
      if (kinds && kinds.indexOf(byId[other].kind) < 0) continue;
      out.push(other);
    }
    return out.sort(function (x, y) {
      var a = (byId[x].title || x).toLowerCase();
      var b = (byId[y].title || y).toLowerCase();
      return a < b ? -1 : a > b ? 1 : x < y ? -1 : 1;
    });
  };
  var union = function (a, b) {
    var out = a.slice();
    for (var i = 0; i < b.length; i += 1) if (out.indexOf(b[i]) < 0) out.push(b[i]);
    return out;
  };

  /**
   * The business card of a use case. Every sentence is quoted from the embedded data or is a list
   * of titles derived from the compiled graph; nothing is summarised, ranked or invented.
   */
  var businessCard = function (host, a) {
    var s = sectionsOf(a);
    var quoted = function (label, lines) {
      var section = el('section', 'csec');
      section.appendChild(el('h4', null, label));
      if (!lines || lines.length === 0) section.appendChild(el('p', 'none', 'Not stated in the model.'));
      for (var i = 0; i < (lines || []).length; i += 1) section.appendChild(el('p', null, lines[i]));
      host.appendChild(section);
    };
    quoted('Goal', s.by.Goal);
    quoted('Trigger', s.by.Trigger);
    var actors = related(a.id, ['primary-actor'], 'out');
    var helpers = related(a.id, ['supporting-actors'], 'out');
    cardSection(host, 'Used by', union(actors, helpers), function (li, other) {
      if (helpers.indexOf(other.id) >= 0 && actors.indexOf(other.id) < 0) li.appendChild(el('span', 'cnote', ' (also)'));
    });
    cardSection(host, 'Part of', related(a.id, ['steps[].use-case'], 'in'), null, 'Not a step of any journey.');
    var rules = union(related(a.id, ['governed-by'], 'out', ['business-rule']), related(a.id, ['applies-to'], 'in', ['business-rule']));
    cardSection(host, 'Must obey', rules, function (li, rule) {
      var statement = statementOf(rule);
      if (statement) li.appendChild(el('p', 'cquote', statement));
    });
    var requirements = related(a.id, ['derived-from'], 'in', ['functional-requirement']);
    var behaviours = related(a.id, ['illustrates'], 'in', ['structured-behaviour']);
    for (var r = 0; r < rules.length; r += 1) behaviours = union(behaviours, related(rules[r], ['illustrates'], 'in', ['structured-behaviour']));
    for (var q = 0; q < requirements.length; q += 1) {
      behaviours = union(behaviours, related(requirements[q], ['verification[].scenario-ref'], 'out', ['structured-behaviour']));
    }
    cardSection(host, 'Illustrated by', behaviours, function (li, sb) {
      var steps = sb.gwt || {};
      var words = [['Given', steps.given], ['When', steps.when], ['Then', steps.then]];
      var dl = el('dl', 'gwt');
      for (var w = 0; w < words.length; w += 1) {
        if (!words[w][1] || words[w][1].length === 0) continue;
        dl.appendChild(el('dt', null, words[w][0]));
        dl.appendChild(el('dd', null, words[w][1].join('; ')));
      }
      if (dl.firstChild) li.appendChild(dl);
    });
    cardSection(host, 'Must do', requirements);
    cardSection(host, 'Must also be', union(related(a.id, ['applies-to'], 'in', ['quality-requirement']), related(a.id, ['applies-to'], 'in', ['constraint'])), function (li, other) {
      li.appendChild(el('span', 'cnote', ' (' + plainKind(other.kind) + ')'));
    });
    /* The one-hop impact the generator computed with the same rule prodshape impact applies. */
    impactSection(host, a);
  };
  var impactSection = function (host, a) {
    var reach = (a.q || []).filter(function (id) {
      return byId[id];
    });
    var section = el('section', 'csec');
    section.appendChild(el('h4', null, 'A change here puts in question'));
    if (reach.length === 0) section.appendChild(el('p', 'none', 'Nothing else in the model.'));
    var byKind = {};
    for (var i = 0; i < reach.length; i += 1) (byKind[byId[reach[i]].kind] = byKind[byId[reach[i]].kind] || []).push(reach[i]);
    for (var k = 0; k < COLUMNS.length; k += 1) {
      var ids = byKind[COLUMNS[k]];
      if (!ids) continue;
      var p = el('p', 'creach');
      p.appendChild(el('span', 'cnote', ids.length + ' ' + plainKind(COLUMNS[k]) + (ids.length === 1 ? '' : 's') + ': '));
      for (var j = 0; j < ids.length; j += 1) {
        if (j > 0) p.appendChild(doc.createTextNode(', '));
        p.appendChild(cardLink(ids[j], byId[ids[j]].title || ids[j]));
      }
      section.appendChild(p);
    }
    host.appendChild(section);
  };
  /** The engineering summary: identity, status, relationship counts and the two next steps. */
  var summaryCard = function (host, a, interactive) {
    var idline = el('div', 'idline');
    idline.appendChild(tokenFor(a.kind));
    if (!lensOn()) idline.appendChild(el('span', 'aid', a.id));
    idline.appendChild(badgeFor(a.status));
    host.appendChild(idline);
    host.appendChild(el('h3', 'ctitle', a.title || a.id));
    var nOut = (outgoing[a.id] || []).length;
    var nIn = (incoming[a.id] || []).length;
    host.appendChild(el('p', 'cnote', 'Declares ' + nOut + ' · referenced by ' + nIn + ' · ' + nbrs[a.id].length + ' direct neighbours'));
    if (interactive) {
      var foot = el('p', 'cfoot');
      var open = el('button', 'linkbtn', 'Details');
      open.type = 'button';
      open.addEventListener('click', openPanel);
      foot.appendChild(open);
      if (state.view !== 'focus') {
        foot.appendChild(doc.createTextNode(' · '));
        foot.appendChild(cardLink(a.id, 'Focus', 'focus'));
      }
      host.appendChild(foot);
    }
  };
  var fillCard = function (host, a, interactive) {
    clear(host);
    host.className = host.className.replace(/\bk-\S+/g, '').trim() + ' k-' + a.kind;
    summaryCard(host, a, interactive);
  };
  /* The card follows the reader's attention, and falls back to the selection the map shows. */
  var showCard = function (m) {
    if (!cardEl) return;
    var id = m.att || (!state.cat.l && state.id && (m.els[state.id] || m.name === 'focus') ? state.id : null);
    if (!id || !byId[id] || state.view !== m.name) {
      cardEl.hidden = true;
      return;
    }
    var passive = Boolean(m.att) && m.att !== state.id;
    var key = id + '|' + passive + '|' + (state.cat.l || '');
    cardEl.hidden = false;
    if (passive) cardEl.setAttribute('data-passive', '');
    else cardEl.removeAttribute('data-passive');
    if (cardEl.getAttribute('data-key') === key) return;
    cardEl.setAttribute('data-key', key);
    cardEl.setAttribute('aria-label', (byId[id].title || id) + ' — summary');
    fillCard(cardEl, byId[id], !passive);
    /* On a phone the card can be folded to its title, so it never hides the map it describes. */
    var fold = el('button', 'iconbtn cardfold');
    fold.type = 'button';
    fold.appendChild(icon('chev'));
    var syncFold = function () {
      if (cardFolded) cardEl.setAttribute('data-folded', '');
      else cardEl.removeAttribute('data-folded');
      fold.setAttribute('aria-expanded', String(!cardFolded));
      fold.setAttribute('aria-label', cardFolded ? 'Show the whole summary' : 'Fold the summary to its title');
    };
    fold.addEventListener('click', function () {
      cardFolded = !cardFolded;
      syncFold();
    });
    cardEl.insertBefore(fold, cardEl.firstChild);
    syncFold();
  };
  var cardFolded = false;

  /* --------------------------------------------------------------- the panel */

  var gwtList = function (a) {
    var steps = a.gwt || {};
    var words = [['Given', steps.given], ['When', steps.when], ['Then', steps.then]];
    var dl = el('dl', 'gwt');
    for (var w = 0; w < words.length; w += 1) {
      if (!words[w][1] || words[w][1].length === 0) continue;
      dl.appendChild(el('dt', null, words[w][0]));
      dl.appendChild(el('dd', null, words[w][1].join('; ')));
    }
    return dl.firstChild ? dl : null;
  };
  /* The heading over a neighbour, read from the selected artifact outwards. */
  var headingVerb = function (link, otherKind) {
    if (link.direction === 'in' && link.relKind === 'primary-actor') return 'uses';
    if (link.direction === 'in' && link.relKind === 'supporting-actors') return 'also uses';
    return plainVerb(link.relKind, link.direction, otherKind);
  };
  /** Any artifact in plain words: what it says, then everything it relates to, by plain verb. */
  var plainPanel = function (host, a, beside) {
    var statement = statementOf(a);
    if (statement) host.appendChild(el('p', 'cstate', statement));
    var steps = gwtList(a);
    if (steps) {
      var scene = el('section', 'csec');
      scene.appendChild(el('h4', null, 'How it goes'));
      scene.appendChild(steps);
      host.appendChild(scene);
    }
    if (a.lc) {
      if (!beside) lifecycleSection(host, a);
    }
    var rels = relationsOf(a.id);
    var groups = [];
    var at = {};
    for (var k = 0; k < COLUMNS.length; k += 1) {
      for (var r = 0; r < rels.length; r += 1) {
        if (byId[rels[r].id].kind !== COLUMNS[k]) continue;
        for (var l = 0; l < rels[r].links.length; l += 1) {
          var verb = headingVerb(rels[r].links[l], COLUMNS[k]);
          if (!hasOwn(at, verb)) {
            at[verb] = groups.length;
            groups.push({ verb: verb, ids: [] });
          }
          if (groups[at[verb]].ids.indexOf(rels[r].id) < 0) groups[at[verb]].ids.push(rels[r].id);
        }
      }
    }
    for (var g = 0; g < groups.length; g += 1) {
      cardSection(host, groups[g].verb.charAt(0).toUpperCase() + groups[g].verb.slice(1), groups[g].ids, function (li, other) {
        var said = other.kind === 'business-rule' || other.kind === 'domain-term' || other.kind === 'constraint' ? statementOf(other) : null;
        if (said) li.appendChild(el('p', 'cquote', said));
      });
    }
    if (groups.length === 0) cardSection(host, 'Relates to', [], null, 'It relates to nothing else in the model.');
    if (a.kind === 'structured-behaviour') {
      /* A behaviour illustrates a rule or a requirement; the use cases sit one step behind those. */
      var via = {};
      var reached = [];
      var shown = related(a.id, ['illustrates'], 'out').concat(related(a.id, ['verification[].scenario-ref'], 'in'));
      for (var p = 0; p < shown.length; p += 1) {
        var cases = union(related(shown[p], ['governed-by'], 'in', ['use-case']), related(shown[p], ['applies-to', 'derived-from'], 'out', ['use-case']));
        for (var c = 0; c < cases.length; c += 1) {
          if (!via[cases[c]]) {
            via[cases[c]] = [];
            reached.push(cases[c]);
          }
          if (via[cases[c]].indexOf(shown[p]) < 0) via[cases[c]].push(shown[p]);
        }
      }
      cardSection(host, 'Use cases behind it', reached, function (li, other) {
        li.appendChild(el('p', 'cnote', 'through ' + via[other.id].map(function (x) { return byId[x].title || x; }).join(', ')));
      }, 'What it illustrates belongs to no use case.');
    }
    if (a.q && a.q.length > 0) impactSection(host, a);
  };
  /** The same artifact in the model's own words: metadata, typed relationships, identifiers. */
  var modelPanel = function (host, a) {
    if (a.meta && a.meta.length > 0) {
      var dl = el('dl', 'pmeta');
      for (var i = 0; i < a.meta.length; i += 1) {
        /* Relationship metadata is listed once, below, with its direction. */
        var parts = String(a.meta[i][1]).split(/,\s*/);
        var known = true;
        for (var q = 0; q < parts.length; q += 1) if (!byId[parts[q]]) known = false;
        if (known) continue;
        dl.appendChild(el('dt', null, a.meta[i][0]));
        var dd = el('dd');
        metaValue(dd, a.meta[i][1]);
        dl.appendChild(dd);
      }
      if (dl.firstChild) host.appendChild(dl);
    }
    if (a.lc && state.view !== 'artifacts') lifecycleSection(host, a);
    var rels = el('div', 'rels');
    relationshipList(rels, 'Declares', outgoing[a.id], 'out');
    relationshipList(rels, 'Referenced by', incoming[a.id], 'in');
    var ids = rels.querySelectorAll('[id]');
    for (var r = 0; r < ids.length; r += 1) ids[r].id = 'panel-' + ids[r].id;
    host.appendChild(rels);
  };

  var panelEl = doc.getElementById('panel');
  var panelKey = null;
  var definitionOpen = false;
  var renderPanel = function () {
    if (!panelEl) return;
    panelEl.hidden = !state.cat.l;
    if (!state.cat.l) {
      panelKey = null;
      return;
    }
    panelMode = state.cat.l;
    var key = [state.id, state.unknown, state.cat.l, state.view].join('|');
    if (key === panelKey) return;
    var same = panelKey && panelKey.split('|')[0] === String(state.id);
    var top = panelEl.scrollTop;
    var had = panelEl.contains(doc.activeElement) ? doc.activeElement : null;
    var hadMode = had ? had.getAttribute('data-mode') : null;
    panelKey = key;
    clear(panelEl);
    var bar = el('div', 'pbar');
    var modes = el('div', 'seg');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'Words used');
    [['b', 'Business', 'Plain words, no identifiers'], ['m', 'Model', 'Identifiers and relationship types']].forEach(function (choice) {
      var b = el('button', null, choice[1]);
      b.type = 'button';
      b.title = choice[2];
      b.setAttribute('data-mode', choice[0]);
      b.setAttribute('aria-pressed', String(state.cat.l === choice[0]));
      modes.appendChild(b);
    });
    bar.appendChild(modes);
    var close = el('button', 'iconbtn');
    close.type = 'button';
    close.setAttribute('data-close', '');
    close.setAttribute('aria-label', 'Close panel');
    close.title = 'Close panel (l)';
    close.appendChild(icon('close'));
    bar.appendChild(close);
    panelEl.appendChild(bar);
    var body = el('div', 'pbody');
    panelEl.appendChild(body);
    var a = state.id ? byId[state.id] : null;
    if (!a) {
      body.appendChild(el('h3', 'ptitle', 'Nothing selected'));
      body.appendChild(el('p', 'cnote', state.view === 'artifacts' ? 'Choose an artifact from the list.' : 'Click an artifact on the map to see what it says and what it relates to.'));
    } else {
      var business = state.cat.l === 'b';
      var beside = state.view === 'artifacts';
      var idline = el('div', 'idline k-' + a.kind);
      idline.appendChild(tokenFor(a.kind));
      var kind = plainKind(a.kind);
      if (business) idline.appendChild(el('span', 'ckind', kind.charAt(0).toUpperCase() + kind.slice(1)));
      else idline.appendChild(el('span', 'aid mono', a.id));
      idline.appendChild(badgeFor(a.status));
      body.appendChild(idline);
      body.appendChild(el('h3', 'ptitle', a.title || a.id));
      var acts = el('p', 'pacts');
      var act = function (href, name, label) {
        var link = doc.createElement('a');
        link.className = 'tbtn';
        link.href = href;
        link.setAttribute('data-leave', '');
        link.appendChild(icon(name));
        link.appendChild(doc.createTextNode(label));
        acts.appendChild(link);
      };
      if (state.view !== 'focus') act('#/focus/' + a.id, 'focus', 'Focus');
      if (!beside) act(artifactHref(a.id), 'list', 'Open in Artifacts');
      body.appendChild(acts);
      if (!business) modelPanel(body, a);
      else if (a.kind === 'use-case') businessCard(body, a);
      else plainPanel(body, a, beside);
      if (!beside) {
        var full = el('details', 'pfull');
        full.open = definitionOpen;
        full.appendChild(el('summary', null, 'Full definition'));
        var text = el('div', 'body');
        /* a.body is Markdown already rendered and escaped at generation time. */
        text.innerHTML = a.body;
        linkIdentifiers(text);
        full.appendChild(text);
        full.addEventListener('toggle', function () {
          definitionOpen = full.open;
        });
        body.appendChild(full);
      }
    }
    panelEl.scrollTop = same ? top : 0;
    if (had) {
      var back = hadMode ? panelEl.querySelector('[data-mode="' + hadMode + '"]') : panelEl.querySelector('.ptitle');
      if (back) {
        if (!hadMode) back.setAttribute('tabindex', '-1');
        back.focus();
      }
    }
  };
  if (panelEl) {
    panelEl.addEventListener('click', function (ev) {
      var t = ev.target instanceof Element ? ev.target : null;
      if (!t) return;
      var mode = t.closest('[data-mode]');
      if (mode) {
        setPresentation({ l: mode.getAttribute('data-mode') });
        return;
      }
      if (t.closest('[data-close]')) {
        toggleLens();
        var opener = doc.getElementById('lens-toggle');
        if (opener) opener.focus();
        return;
      }
      /* A related artifact is selected where the reader already is. */
      var link = t.closest('a[href^="#/"]');
      if (!link || link.hasAttribute('data-leave') || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var hit = /^#\/[a-z]+\/([^?]+)/.exec(link.getAttribute('href'));
      if (!hit) return;
      ev.preventDefault();
      stayOn(decodeURIComponent(hit[1]));
    });
    /* Pointing at a related artifact lights it on the map without changing the selection. */
    var lightFrom = function (ev) {
      var m = activeMap();
      var link = ev.target instanceof Element ? ev.target.closest('.pbody a[href^="#/"]:not([data-leave])') : null;
      var hit = link ? /^#\/[a-z]+\/([^?]+)/.exec(link.getAttribute('href')) : null;
      if (m && m.plane) setAttention(m, hit && m.els[hit[1]] ? hit[1] : null);
    };
    panelEl.addEventListener('mouseover', lightFrom);
    panelEl.addEventListener('mouseleave', function () {
      var m = activeMap();
      if (m && m.plane) setAttention(m, null);
    });
  }

`;
