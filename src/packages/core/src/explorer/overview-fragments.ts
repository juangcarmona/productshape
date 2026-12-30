import { compareCodePoints } from '../diagnostics.js';
import type { ProductGraph } from '../graph.js';
import { escapeHtml } from '../markdown.js';
import { kindLabels, kindTokens } from './theme.js';

/**
 * Server-rendered fragments of the Overview, the view the page opens on: kind tokens, the kind-level
 * aggregate, its grid and map boxes. The Overview's client code is in client/overview-map.ts and
 * client/overview-entry-points.ts.
 */

export function token(kind: string): string {
  return `<span class="token k-${escapeHtml(kind)}" data-kind="${escapeHtml(kind)}" title="${escapeHtml(kindLabels[kind] ?? kind)}">${escapeHtml(kindTokens[kind] ?? '?')}</span>`;
}

export interface AggregateRow {
  from: string;
  relKind: string;
  to: string;
  count: number;
}

/** Aggregate the relationships by source kind, relationship type and target kind, with counts. */
export function kindAggregate(graph: ProductGraph): AggregateRow[] {
  const kindOf = new Map(graph.nodes.map((n) => [n.id, n.type]));
  // Keyed by the triple joined with U+0000, which kind and relationship names do not contain, so two
  // different triples never share a key. Written as an escape so the source stays plain text.
  const counts = new Map<string, AggregateRow>();
  for (const edge of graph.edges) {
    const from = kindOf.get(edge.from);
    const to = kindOf.get(edge.to);
    if (!from || !to) continue;
    const key = [from, edge.kind, to].join('\u0000');
    const entry = counts.get(key);
    if (entry) entry.count += 1;
    else counts.set(key, { from, relKind: edge.kind, to, count: 1 });
  }
  return [...counts.entries()].sort((a, b) => compareCodePoints(a[0], b[0])).map(([, row]) => row);
}

export function kindAggregateRows(rows: AggregateRow[]): string[] {
  return rows.map(({ from, relKind, to, count }) =>
    [
      '<tr>',
      `<td>${token(from)} ${escapeHtml(kindLabels[from] ?? from)}</td>`,
      `<td class="rel">${escapeHtml(relKind)}</td>`,
      `<td>${token(to)} ${escapeHtml(kindLabels[to] ?? to)}</td>`,
      `<td class="n">${count}</td>`,
      '</tr>',
    ].join(''),
  );
}

/**
 * The same aggregate as a source-kind by target-kind grid. Bounded by the kinds present, so it
 * belongs in the opening document; each non-empty cell opens the catalog on its source kind.
 */
export function kindGrid(rows: AggregateRow[], kinds: string[]): string {
  const cells = new Map<string, number>();
  for (const row of rows) {
    const key = `${row.from}>${row.to}`;
    cells.set(key, (cells.get(key) ?? 0) + row.count);
  }
  const from = kinds.filter((k) => rows.some((r) => r.from === k));
  const to = kinds.filter((k) => rows.some((r) => r.to === k));
  const max = Math.max(1, ...cells.values());
  const head = to
    .map(
      (k) =>
        `<th scope="col" title="${escapeHtml(kindLabels[k] ?? k)}">${token(k)}<span class="sr-only"> ${escapeHtml(kindLabels[k] ?? k)}</span></th>`,
    )
    .join('');
  const body = from
    .map((f) => {
      const tds = to
        .map((t) => {
          const n = cells.get(`${f}>${t}`);
          if (!n) {
            return '<td class="z"><span aria-hidden="true">·</span><span class="sr-only">none</span></td>';
          }
          const label = `${n} relationship${n === 1 ? '' : 's'} from ${kindLabels[f] ?? f} to ${kindLabels[t] ?? t}`;
          const weight = Math.round(8 + (n / max) * 52);
          return `<td><a href="#/artifacts?k=${encodeURIComponent(f)}" style="--p:${weight}%" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">${n}</a></td>`;
        })
        .join('');
      return `<tr><th scope="row">${token(f)}${escapeHtml(kindLabels[f] ?? f)}</th>${tds}</tr>`;
    })
    .join('\n');
  return [
    '<div class="gridwrap">',
    '<table class="kgrid" aria-labelledby="h-grid">',
    '<caption>Relationships from each row kind to each column kind. Open a cell to list the row kind’s artifacts.</caption>',
    `<thead><tr><th scope="col" class="corner">from ↓ to →</th>${head}</tr></thead>`,
    '<tbody>',
    body,
    '</tbody>',
    '</table>',
    '</div>',
  ].join('\n');
}

/**
 * The frame of one map view: an empty, focusable viewport the application draws into, its zoom
 * controls and a line stating its gestures. Bounded markup: the drawing itself comes from the data.
 */
export function mapBox(name: string, label: string, hint: string): string {
  return [
    '<div class="mapbox">',
    `<div class="mapview" id="map-${name}" tabindex="0" role="group" aria-roledescription="map" aria-label="${escapeHtml(label)}" aria-describedby="maphint-${name}"></div>`,
    `<p class="maphint" id="maphint-${name}">${escapeHtml(hint)}</p>`,
    `<div class="mapctl" role="group" aria-label="${escapeHtml(label)} zoom">`,
    `<button type="button" class="tbtn" data-zoom="in" data-map="${name}" aria-label="Zoom in (+)" title="Zoom in (+)">+</button>`,
    `<button type="button" class="tbtn" data-zoom="out" data-map="${name}" aria-label="Zoom out (-)" title="Zoom out (-)">−</button>`,
    `<button type="button" class="tbtn" data-zoom="fit" data-map="${name}" aria-label="Fit the map to the view (0)" title="Fit the map to the view (0)">Fit</button>`,
    '</div>',
    '</div>',
  ].join('\n');
}
