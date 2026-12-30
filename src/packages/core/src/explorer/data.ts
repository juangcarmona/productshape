import { compareCodePoints } from '../diagnostics.js';
import type { ProductGraph } from '../graph.js';
import { putInQuestionBy } from '../impact.js';
import { renderMarkdown } from '../markdown.js';
import type { LoadedArtifact } from '../model.js';
import { kindLabels, kindOrder, kindTokens } from './theme.js';

/** The inert data region the page renders from, including each artifact's rendered body, and the helpers that shape it. */

function metaValue(value: unknown): string {
  if (Array.isArray(value)) return value.map((item) => metaValue(item)).join(', ');
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${metaValue(v)}`)
      .join('; ');
  }
  return String(value);
}

/** Frontmatter beyond the fields the header already shows, as plain key/value text pairs. */
export function metaPairs(frontmatter: Record<string, unknown>): [string, string][] {
  const skip = new Set(['id', 'type', 'title', 'status']);
  return Object.entries(frontmatter)
    .filter(([key, value]) => !skip.has(key) && value !== undefined && value !== null)
    .filter(([, value]) => !(Array.isArray(value) && value.length === 0))
    .map(([key, value]) => [key, metaValue(value)]);
}

export function sortedByKind(artifacts: LoadedArtifact[]): Map<string, LoadedArtifact[]> {
  const groups = new Map<string, LoadedArtifact[]>();
  const known = artifacts.filter((a) => a.id && a.type);
  const extraKinds = [...new Set(known.map((a) => a.type as string))]
    .filter((t) => !kindOrder.includes(t))
    .sort();
  for (const kind of [...kindOrder, ...extraKinds]) {
    const members = known
      .filter((a) => a.type === kind)
      .sort((a, b) => compareCodePoints(a.id as string, b.id as string));
    if (members.length > 0) groups.set(kind, members);
  }
  return groups;
}

/**
 * Shift a rendered body's headings down so they nest under the detail's h3 artifact title without
 * skipping a level: h2 (the convention artifact bodies use) becomes h4, and deeper levels clamp at h6.
 */
export function shiftHeadings(html: string): string {
  // Only the tag name changes, so attributes survive; the lookahead keeps <header> and <hr> out.
  return html.replace(/<(\/?)h([1-6])(?=[\s>])/g, (_, slash: string, level: string) => {
    const shifted = Math.min(6, Number(level) + 2);
    return `<${slash}h${shifted}`;
  });
}

/** A frontmatter value as a list of text lines: a string is one line, an array one line per item. */
export function textLines(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value))
    return value.map((item) => metaValue(item)).filter((line) => line !== '');
  const line = metaValue(value);
  return line === '' ? [] : [line];
}

/** The transition a behaviour covers, as [lifecycle, transition]. */
function coveredTransition(frontmatter: Record<string, unknown>): string[] | null {
  const value = frontmatter['covers-transition'];
  if (typeof value !== 'object' || value === null) return null;
  const { lifecycle, transition } = value as Record<string, unknown>;
  return typeof lifecycle === 'string' && typeof transition === 'string'
    ? [lifecycle, transition]
    : null;
}

/** A lifecycle's states and transitions by title, in authored order. */
function lifecycleSteps(frontmatter: Record<string, unknown>): Record<string, unknown> {
  const rows = (value: unknown): Record<string, unknown>[] =>
    Array.isArray(value)
      ? value.filter((v): v is Record<string, unknown> => typeof v === 'object' && v !== null)
      : [];
  const states = rows(frontmatter['states']);
  const titleOf = new Map(states.map((s) => [s['id'], textLines(s['title'] ?? s['id']).join(' ')]));
  const named = (id: unknown): string => titleOf.get(id) ?? textLines(id).join(' ');
  return {
    states: states.map((s) => ({
      id: textLines(s['id']).join(' '),
      title: named(s['id']),
      initial: s['initial'] === true,
      terminal: s['terminal'] === true,
    })),
    transitions: rows(frontmatter['transitions']).map((t) => ({
      id: textLines(t['id']).join(' '),
      title: textLines(t['title'] ?? t['id']).join(' '),
      from: textLines(t['from']),
      to: textLines(t['to']).join(' '),
      by: textLines(t['initiated-by']),
      rules: textLines(t['governed-by']),
      cases: textLines(t['realized-by']),
      trigger: textLines(t['trigger']).join(' '),
    })),
  };
}

/**
 * The inert data region: every artifact's rendered body, metadata and status, plus every
 * relationship. `<` is escaped so the JSON can never terminate its containing script element.
 *
 * Two derived fields serve the business lens without the page re-deriving model rules: a structured
 * behaviour's given / when / then as lists of lines, and `q`, the artifacts a change to this one
 * puts in question — the same one-hop rule `prodshape impact` applies.
 */
export function explorerDataJson(
  graph: ProductGraph,
  groups: Map<string, LoadedArtifact[]>,
): string {
  const artifacts: Record<string, unknown>[] = [];
  for (const [kind, members] of groups) {
    for (const a of members) {
      const questioned = [...new Set(putInQuestionBy(graph, a.id as string).map((e) => e.id))];
      artifacts.push({
        id: a.id as string,
        kind,
        kindName: kindLabels[kind] ?? kind,
        title: a.title ?? (a.id as string),
        status: a.status ?? 'unknown',
        context:
          typeof a.frontmatter['bounded-context'] === 'string'
            ? a.frontmatter['bounded-context']
            : null,
        // A lifecycle's states and transitions are drawn from `lc`, not repeated as flat text.
        meta: metaPairs(a.frontmatter).filter(
          ([key]) => kind !== 'domain-lifecycle' || (key !== 'states' && key !== 'transitions'),
        ),
        body: shiftHeadings(renderMarkdown(a.body.trim())),
        ...(kind === 'structured-behaviour'
          ? {
              gwt: {
                given: textLines(a.frontmatter['given']),
                when: textLines(a.frontmatter['when']),
                then: textLines(a.frontmatter['then']),
              },
            }
          : {}),
        ...(kind === 'structured-behaviour' && coveredTransition(a.frontmatter)
          ? { covers: coveredTransition(a.frontmatter) }
          : {}),
        ...(kind === 'domain-lifecycle' ? { lc: lifecycleSteps(a.frontmatter) } : {}),
        q: questioned,
      });
    }
  }
  const payload = {
    kindOrder: [...groups.keys()],
    kindLabels: Object.fromEntries([...groups.keys()].map((k) => [k, kindLabels[k] ?? k])),
    kindTokens: Object.fromEntries([...groups.keys()].map((k) => [k, kindTokens[k] ?? '?'])),
    artifacts,
    edges: graph.edges.map((edge) => ({ from: edge.from, to: edge.to, kind: edge.kind })),
  };
  return JSON.stringify(payload).replaceAll('<', '\\u003c');
}
