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
    link.href = action === 'read' ? artifactHref(id) : '#/focus/' + id;
    link.textContent = text;
    if (action !== 'read') link.title = 'Focus on ' + (byId[id].title || id);
    return link;
  };
  var cardSection = function (host, label, ids, describe, empty) {
    var section = el('section', 'csec');
    section.appendChild(el('h4', null, label));
    if (ids.length === 0) {
      section.appendChild(el('p', 'none', empty || 'None recorded in the model.'));
      host.appendChild(section);
      return;
    }
    var list = el('ul');
    for (var i = 0; i < ids.length; i += 1) {
      var li = el('li');
      li.appendChild(cardLink(ids[i], byId[ids[i]].title || ids[i]));
      if (describe) describe(li, byId[ids[i]]);
      list.appendChild(li);
    }
    section.appendChild(list);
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
    var head = el('header', 'chead');
    head.appendChild(el('span', 'ckind', 'Use case'));
    head.appendChild(el('h3', 'ctitle', a.title || a.id));
    host.appendChild(head);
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
    cardSection(host, 'Proved by', behaviours, function (li, sb) {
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
    var foot = el('p', 'cfoot');
    foot.appendChild(cardLink(a.id, 'Read the full use case', 'read'));
    host.appendChild(foot);
  };
  /** Any other artifact through the lens: title, plain kind and its first authored statement. */
  var plainCard = function (host, a) {
    var head = el('header', 'chead');
    var kind = plainKind(a.kind);
    head.appendChild(el('span', 'ckind', kind.charAt(0).toUpperCase() + kind.slice(1)));
    head.appendChild(el('h3', 'ctitle', a.title || a.id));
    host.appendChild(head);
    var statement = statementOf(a);
    if (statement) host.appendChild(el('p', 'cquote', statement));
    var foot = el('p', 'cfoot');
    foot.appendChild(cardLink(a.id, 'Focus', 'focus'));
    foot.appendChild(doc.createTextNode(' · '));
    foot.appendChild(cardLink(a.id, 'Read', 'read'));
    host.appendChild(foot);
  };
  /** The engineering summary: identity, status, relationship counts and the two next steps. */
  var summaryCard = function (host, a, interactive) {
    var idline = el('div', 'idline');
    idline.appendChild(tokenFor(a.kind));
    idline.appendChild(el('span', 'aid', a.id));
    idline.appendChild(badgeFor(a.status));
    host.appendChild(idline);
    host.appendChild(el('h3', 'ctitle', a.title || a.id));
    var nOut = (outgoing[a.id] || []).length;
    var nIn = (incoming[a.id] || []).length;
    host.appendChild(el('p', 'cnote', 'Declares ' + nOut + ' · referenced by ' + nIn + ' · ' + nbrs[a.id].length + ' direct neighbours'));
    if (interactive) {
      var foot = el('p', 'cfoot');
      if (state.view !== 'focus') {
        foot.appendChild(cardLink(a.id, 'Focus', 'focus'));
        foot.appendChild(doc.createTextNode(' · '));
      }
      foot.appendChild(cardLink(a.id, 'Read', 'read'));
      host.appendChild(foot);
    }
  };
  var fillCard = function (host, a, interactive) {
    clear(host);
    host.className = host.className.replace(/\bk-\S+/g, '').trim() + ' k-' + a.kind;
    if (lensOn() && a.kind === 'use-case') businessCard(host, a);
    else if (lensOn()) plainCard(host, a);
    else summaryCard(host, a, interactive);
  };
  /* The card follows the reader's attention, and falls back to the selection the map shows. */
  var showCard = function (m) {
    if (!cardEl) return;
    var id = m.att || (state.id && (m.els[state.id] || m.name === 'focus') ? state.id : null);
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

`;
