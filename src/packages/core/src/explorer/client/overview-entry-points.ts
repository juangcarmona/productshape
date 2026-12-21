// Part of the Product Explorer client script; see ./index.ts for how the parts are joined.
export const overviewEntryPoints = String.raw`
  /* --------------------------------------------------------------- overview */

  var entryBuilt = false;
  var entryItem = function (list, a, count, withToken) {
    var li = el('li');
    if (withToken !== false) li.appendChild(tokenFor(a.kind));
    var link = doc.createElement('a');
    link.href = '#/artifacts/' + a.id;
    link.textContent = a.title || a.id;
    li.appendChild(link);
    if (count !== null && count !== undefined) li.appendChild(el('span', 'n', count));
    list.appendChild(li);
    return li;
  };
  var entrySection = function (host, kind, title, criterion) {
    var section = el('section');
    var h = el('h4');
    if (kind) h.appendChild(tokenFor(kind));
    h.appendChild(el('span', null, title));
    if (criterion) h.appendChild(el('span', 'crit', criterion));
    section.appendChild(h);
    host.appendChild(section);
    return section;
  };
  /** Derived ways into the model: each states the fact it counts, and none claims importance. */
  var renderEntryPoints = function () {
    var host = doc.getElementById('ov-entry');
    if (!host || entryBuilt) return;
    entryBuilt = true;
    var journeys = [];
    var contexts = [];
    for (var i = 0; i < ARTIFACTS.length; i += 1) {
      if (ARTIFACTS[i].kind === 'journey') journeys.push(ARTIFACTS[i]);
      if (ARTIFACTS[i].kind === 'bounded-context') contexts.push(ARTIFACTS[i]);
    }
    if (journeys.length > 0) {
      var js = entrySection(host, 'journey', 'Journeys', 'use cases in step order');
      var jl = el('ul');
      for (var j = 0; j < journeys.length; j += 1) {
        var li = entryItem(jl, journeys[j], null, false);
        li.style.flexWrap = 'wrap';
        var steps = [];
        /* The recorded order lives in the journey's own steps field; the compiled edges are sorted. */
        var recorded = null;
        for (var mk = 0; mk < journeys[j].meta.length; mk += 1) {
          if (journeys[j].meta[mk][0] === 'steps') recorded = String(journeys[j].meta[mk][1]);
        }
        var named = recorded ? recorded.match(ID_PATTERN) || [] : [];
        for (var s = 0; s < named.length; s += 1) {
          if (byId[named[s]] && byId[named[s]].kind === 'use-case') steps.push(byId[named[s]]);
        }
        if (steps.length > 0) {
          var ol = el('ol', 'steps');
          ol.style.flexBasis = '100%';
          for (var st = 0; st < steps.length; st += 1) {
            var sli = el('li');
            sli.appendChild(el('span', 'step', st + 1 + '.'));
            var sl = doc.createElement('a');
            sl.href = '#/artifacts/' + steps[st].id;
            sl.textContent = steps[st].title || steps[st].id;
            sli.appendChild(sl);
            ol.appendChild(sli);
          }
          li.appendChild(ol);
        }
      }
      js.appendChild(jl);
    }
    if (contexts.length > 0) {
      var cs = entrySection(host, 'bounded-context', 'Bounded contexts', 'artifacts referencing each');
      var cl = el('ul');
      for (var c = 0; c < contexts.length; c += 1) {
        var refs = incoming[contexts[c].id] || [];
        var sources = {};
        var n = 0;
        for (var r = 0; r < refs.length; r += 1) {
          if (!sources[refs[r].from]) {
            sources[refs[r].from] = true;
            n += 1;
          }
        }
        entryItem(cl, contexts[c], n, false);
      }
      cs.appendChild(cl);
    }
    if (EDGES.length > 0) {
      var degree = [];
      for (var d = 0; d < ARTIFACTS.length; d += 1) {
        var id = ARTIFACTS[d].id;
        var count = (outgoing[id] || []).length + (incoming[id] || []).length;
        if (count > 0) degree.push({ a: ARTIFACTS[d], n: count });
      }
      degree.sort(function (x, y) {
        return y.n - x.n || (x.a.id < y.a.id ? -1 : x.a.id > y.a.id ? 1 : 0);
      });
      var ms = entrySection(host, null, 'Most relationships', 'ordered by relationship count');
      var ml = el('ul');
      for (var t = 0; t < Math.min(6, degree.length); t += 1) entryItem(ml, degree[t].a, degree[t].n);
      ms.appendChild(ml);
    }
  };

`;
