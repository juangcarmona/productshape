/**
 * The citation coverage view: which product artifacts something outside the product definition
 * refers to, and which nothing does.
 *
 * Derived and read-only. A citation shows that a document refers to an artifact at a digest; it
 * does not show that behaviour is implemented, and a missing citation does not show that it is
 * not. The view exists to give a team a list of artifacts to check, so it never uses the words
 * implemented, complete or proof as a label, and never adds states into a score.
 *
 * Two kinds of reference are kept apart:
 *  - citations, which carry a digest and are verified by the citation contract;
 *  - mentions, a bare artifact ID in a source or test file the caller named. A mention has no
 *    digest, so it can never be current or stale, and it never counts as a citation.
 */
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import fg from 'fast-glob';
import { productArtifactTypesV2 } from './artifact.js';
import { buildArtifactIndex, verifyCitation, type CitationRecord } from './citations.js';
import { compareCodePoints } from './diagnostics.js';
import { mapInOrder } from './map-in-order.js';
import { toPosixRelative, type LoadedArtifact } from './model.js';

/**
 * The states, from the reference closest to the code to none at all. Each artifact has exactly one.
 *  - code: a current citation in a code or test file, usually in its sidecar;
 *  - mentioned: no such citation, but the bare ID is in a file under a named code or test path;
 *  - documents: current citations, all of them in specifications and other documents;
 *  - outdated: citations, none of them current;
 *  - uncited: none of these.
 */
export const citationStates = ['code', 'mentioned', 'documents', 'outdated', 'uncited'] as const;
export type CitationCoverageState = (typeof citationStates)[number];

export const citationStateLabels: Record<CitationCoverageState, string> = {
  code: 'Cited in code or tests',
  mentioned: 'Mentioned in code or tests',
  documents: 'Cited in documents only',
  outdated: 'Cited, out of date',
  uncited: 'Not cited',
};

/**
 * The kinds the view covers by default: those that state something the product must do or respect.
 * Actors, journeys, terms and bounded contexts describe the product around them, and a delivery
 * document has no reason to cite each one.
 */
export const defaultCitationKinds = [
  'use-case',
  'functional-requirement',
  'quality-requirement',
  'business-rule',
  'constraint',
  'structured-behaviour',
] as const;

export const citationCoverageStatement =
  'This view reports where product artifacts are cited. A citation does not show that behaviour is implemented, and a missing citation does not show that it is not.';

export type MentionGroup = 'code' | 'tests';
/** What a citing file is: code, a test, or a document such as a specification. */
export type CitationGroup = MentionGroup | 'documents';

export interface ArtifactMention {
  id: string;
  file: string;
  group: MentionGroup;
}

export type CitationStateCounts = Record<CitationCoverageState, number>;

export interface CitationRow {
  /** The file the citation speaks for: the code or test file when the citation is in a sidecar. */
  file: string;
  /** The sidecar that holds the citation, when it is not in the file itself. */
  sidecar?: string;
  status: 'current' | 'stale';
  group: CitationGroup;
}

export interface CitationCoverageArtifact {
  id: string;
  kind: string;
  title: string;
  status: string;
  state: CitationCoverageState;
  /** Citing files, one row per file and citation status. */
  citations: CitationRow[];
  /** Files under the named code and test paths that contain the ID. */
  mentions: { file: string; group: MentionGroup }[];
  /** What the artifact records about its recovery, copied as authored. */
  provenance?: { recoveredFrom?: string; source?: string };
}

export interface CitationCoverageReport {
  schema: 'prodshape/citation-coverage/v1alpha1';
  statement: string;
  statuses: string[];
  kinds: string[];
  modelRevision?: string;
  /** Whether code or test paths were named; without them nothing is Mentioned. */
  searched: { code: string[]; tests: string[] };
  notices: string[];
  /** Ordered by artifact ID in Unicode code-point order. */
  artifacts: CitationCoverageArtifact[];
  /** Counts by artifact status, then by kind. Counts only; no verdict. */
  summary: Record<
    string,
    { total: CitationStateCounts; kinds: Record<string, CitationStateCounts> }
  >;
}

export interface CitationCoverageInput {
  artifacts: LoadedArtifact[];
  /** Citations found in consumer documents. Citations inside the product root must be left out. */
  citations: readonly CitationRecord[];
  /** For each sidecar path, the files it speaks for. */
  sidecars?: ReadonlyMap<string, readonly string[]>;
  mentions?: readonly ArtifactMention[];
  searched?: { code: string[]; tests: string[] };
  statuses?: readonly string[];
  kinds?: readonly string[];
  modelRevision?: string;
}

const emptyCounts = (): CitationStateCounts => ({
  code: 0,
  mentioned: 0,
  documents: 0,
  outdated: 0,
  uncited: 0,
});

/** Parse a comma-separated `--kind` value against the artifact kinds of the specification. */
export function parseCitationKinds(value: string | undefined): { kinds: string[]; error?: string } {
  if (value === undefined) return { kinds: [...defaultCitationKinds] };
  const kinds = [
    ...new Set(
      value
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
    ),
  ];
  const known: readonly string[] = productArtifactTypesV2;
  const unknown = kinds.filter((k) => !known.includes(k));
  if (kinds.length === 0) return { kinds, error: '--kind needs at least one artifact kind' };
  if (unknown.length > 0)
    return {
      kinds,
      error: `Unknown artifact kind '${unknown[0]}'; expected ${known.join(', ')}`,
    };
  return { kinds };
}

function provenanceOf(artifact: LoadedArtifact): CitationCoverageArtifact['provenance'] {
  const raw = artifact.frontmatter.provenance;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const record = raw as Record<string, unknown>;
  const recoveredFrom = record['recovered-from'];
  const source = record.source;
  const out = {
    ...(typeof recoveredFrom === 'string' ? { recoveredFrom } : {}),
    ...(typeof source === 'string' ? { source } : {}),
  };
  return Object.keys(out).length > 0 ? out : undefined;
}

const under = (file: string, path: string) =>
  path === '.' || file === path || file.startsWith(`${path}/`);

const DOCUMENT = /\.(md|ya?ml)$/i;
const TEST_FILE =
  /(^|\/)(tests?|__tests__|e2e|specs?)\/|(^|\/)[^/]+\.(test|spec|e2e)\.[^/.]+$|Tests?\.[^/.]+$|\.feature$/;

/**
 * What a citing file is. `file` is the file the citation speaks for, so a sidecar is judged by its
 * consumer. Markdown is always a document. A named path decides for the files under it; for the
 * others a source file is a test when its path or name says so by common convention, else code.
 */
export function citationGroup(
  file: string,
  searched: { code: readonly string[]; tests: readonly string[] },
): CitationGroup {
  if (/\.md$/i.test(file)) return 'documents';
  if (searched.tests.some((path) => under(file, path))) return 'tests';
  if (DOCUMENT.test(file))
    return searched.code.some((path) => under(file, path)) ? 'code' : 'documents';
  return TEST_FILE.test(file) ? 'tests' : 'code';
}

/** One row per file a citation speaks for. */
export function citationRows(
  source: string,
  status: 'current' | 'stale',
  sidecars: ReadonlyMap<string, readonly string[]> | undefined,
  searched: { code: readonly string[]; tests: readonly string[] },
): CitationRow[] {
  const files = sidecars?.get(source);
  if (!files) return [{ file: source, status, group: citationGroup(source, searched) }];
  return files.map((file) => ({
    file,
    sidecar: source,
    status,
    group: citationGroup(file, searched),
  }));
}

export function computeCitationCoverage(input: CitationCoverageInput): CitationCoverageReport {
  const statuses = [...(input.statuses ?? ['active', 'draft'])];
  const kinds = [...(input.kinds ?? defaultCitationKinds)];
  const searched = input.searched ?? { code: [], tests: [] };
  const index = buildArtifactIndex(input.artifacts);

  const cited = new Map<string, Map<string, CitationRow>>();
  let unusable = 0;
  for (const citation of input.citations) {
    const { status } = verifyCitation(citation, index);
    if (status !== 'current' && status !== 'stale') {
      unusable++;
      continue;
    }
    const rows = cited.get(citation.id) ?? new Map<string, CitationRow>();
    for (const row of citationRows(citation.source, status, input.sidecars, searched))
      rows.set(`${row.file}\u0000${status}`, row);
    cited.set(citation.id, rows);
  }
  const mentioned = new Map<string, Map<string, { file: string; group: MentionGroup }>>();
  for (const { id, file, group } of input.mentions ?? []) {
    const rows = mentioned.get(id) ?? new Map();
    rows.set(file, { file, group });
    mentioned.set(id, rows);
  }

  const summary: CitationCoverageReport['summary'] = {};
  for (const status of statuses) summary[status] = { total: emptyCounts(), kinds: {} };
  const rows: CitationCoverageArtifact[] = [];
  for (const artifact of index.values()) {
    const { id, type, status } = artifact;
    if (!id || !type || !status || !statuses.includes(status) || !kinds.includes(type)) continue;
    const citations = [...(cited.get(id)?.values() ?? [])].sort(
      (a, b) => compareCodePoints(a.file, b.file) || compareCodePoints(a.status, b.status),
    );
    const mentions = [...(mentioned.get(id)?.values() ?? [])].sort((a, b) =>
      compareCodePoints(a.file, b.file),
    );
    const current = citations.filter((c) => c.status === 'current');
    const state: CitationCoverageState = current.some((c) => c.group !== 'documents')
      ? 'code'
      : citations.length > 0 && current.length === 0
        ? 'outdated'
        : mentions.length > 0
          ? 'mentioned'
          : current.length > 0
            ? 'documents'
            : 'uncited';
    const provenance = provenanceOf(artifact);
    const title = artifact.frontmatter.title;
    rows.push({
      id,
      kind: type,
      title: typeof title === 'string' ? title : id,
      status,
      state,
      citations,
      mentions,
      ...(provenance ? { provenance } : {}),
    });
    const group = summary[status]!;
    group.total[state]++;
    (group.kinds[type] ??= emptyCounts())[state]++;
  }
  rows.sort((a, b) => compareCodePoints(a.id, b.id));

  const notices: string[] = [];
  if (searched.code.length === 0 && searched.tests.length === 0)
    notices.push(
      'No code or test path was named, so artifact IDs were not looked for in source files. Name them with --code and --tests.',
    );
  if (unusable > 0)
    notices.push(
      `${unusable} citation${unusable === 1 ? ' is' : 's are'} tampered or unresolved and not counted. Run citations verify to list them.`,
    );

  return {
    schema: 'prodshape/citation-coverage/v1alpha1',
    statement: citationCoverageStatement,
    statuses,
    kinds,
    ...(input.modelRevision ? { modelRevision: input.modelRevision } : {}),
    searched: { code: [...searched.code], tests: [...searched.tests] },
    notices,
    artifacts: rows,
    summary,
  };
}

const ID_TOKEN = /(?<![A-Za-z0-9_-])[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+(?![A-Za-z0-9_-])/g;
/** Larger files are bundles or data, not something a person wrote an ID into. */
const MAX_MENTION_FILE_BYTES = 1024 * 1024;

/**
 * Find bare artifact IDs in the files under the named paths. Markdown and YAML are left out: the
 * citation scan already reads them. A file under both a code path and a test path is a test.
 */
export async function scanMentions(
  repoRoot: string,
  roots: { code: readonly string[]; tests: readonly string[] },
  ids: ReadonlySet<string>,
): Promise<ArtifactMention[]> {
  const files = new Map<string, MentionGroup>();
  for (const group of ['code', 'tests'] as const) {
    for (const root of roots[group]) {
      const absolute = resolve(repoRoot, root);
      const found = (await stat(absolute)).isDirectory()
        ? await fg('**/*', {
            cwd: absolute,
            absolute: true,
            dot: false,
            followSymbolicLinks: false,
            ignore: [
              '**/node_modules/**',
              '**/bin/**',
              '**/obj/**',
              '**/dist/**',
              '**/*.{md,yml,yaml}',
            ],
          })
        : [absolute];
      for (const file of found) files.set(resolve(file), group);
    }
  }
  const mentions: ArtifactMention[] = [];
  const pending = [...files.entries()].sort(([a], [b]) => compareCodePoints(a, b));
  const readOne = async ([file, group]: [string, MentionGroup]): Promise<ArtifactMention[]> => {
    if ((await stat(file)).size > MAX_MENTION_FILE_BYTES) return [];
    const text = await readFile(file, 'utf8');
    if (text.includes('\u0000')) return [];
    const here = new Set<string>();
    for (const [token] of text.matchAll(ID_TOKEN)) if (ids.has(token)) here.add(token);
    const path = toPosixRelative(repoRoot, file);
    return [...here].map((id) => ({ id, file: path, group }));
  };
  for (const found of await mapInOrder(pending, readOne)) mentions.push(...found);
  return mentions;
}

// --- Rendering ---------------------------------------------------------------

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function countsPhrase(counts: CitationStateCounts): string {
  return citationStates
    .filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${citationStateLabels[s].toLowerCase()}`)
    .join('; ');
}

const sum = (counts: CitationStateCounts) => citationStates.reduce((n, s) => n + counts[s], 0);

function hint(artifact: CitationCoverageArtifact): string {
  const from = artifact.provenance?.recoveredFrom;
  return from ? ` (recovered from ${from})` : '';
}

/** The artifacts to look at first, by state and kind; the JSON output lists every one. */
function* toCheck(report: CitationCoverageReport, status: string) {
  for (const state of ['uncited', 'outdated'] as const)
    for (const kind of report.kinds) {
      const rows = report.artifacts.filter(
        (a) => a.status === status && a.state === state && a.kind === kind,
      );
      if (rows.length > 0) yield { state, kind, rows };
    }
}

export function renderCitationCoverageText(report: CitationCoverageReport): string {
  const lines = ['Citation coverage', report.statement];
  if (report.modelRevision) lines.push(`Model revision ${report.modelRevision}`);
  for (const notice of report.notices) lines.push(`Note: ${notice}`);
  for (const status of report.statuses) {
    const group = report.summary[status]!;
    lines.push('', `${status}: ${plural(sum(group.total), 'artifact')}`);
    for (const kind of report.kinds) {
      const counts = group.kinds[kind];
      if (counts) lines.push(`  ${kind}: ${countsPhrase(counts)}`);
    }
    for (const { state, kind, rows } of toCheck(report, status)) {
      lines.push('', `  ${citationStateLabels[state]}, ${kind}:`);
      for (const row of rows) lines.push(`    ${row.id}  ${row.title}${hint(row)}`);
    }
  }
  return lines.join('\n');
}

const cell = (text: string) =>
  text.replace(/\s+/g, ' ').replace(/[\\|`*_[\]<>]/g, (c) => (c === '<' ? '&lt;' : `\\${c}`));

export function renderCitationCoverageMarkdown(report: CitationCoverageReport): string {
  const lines = ['## Citation coverage', '', report.statement];
  for (const notice of report.notices) lines.push('', `> ${notice}`);
  for (const status of report.statuses) {
    const group = report.summary[status]!;
    if (sum(group.total) === 0) {
      lines.push('', `No ${status} artifact is in this view.`);
      continue;
    }
    lines.push(
      '',
      `### ${status}`,
      '',
      `| Kind | Total | ${citationStates.map((s) => citationStateLabels[s]).join(' | ')} |`,
      `| --- | ${['total', ...citationStates].map(() => '---:').join(' | ')} |`,
    );
    for (const kind of report.kinds) {
      const c = group.kinds[kind];
      if (c) lines.push(`| ${kind} | ${sum(c)} | ${citationStates.map((s) => c[s]).join(' | ')} |`);
    }
    for (const { state, kind, rows } of toCheck(report, status)) {
      lines.push(
        '',
        `<details><summary>${citationStateLabels[state]}: ${rows.length} ${kind}</summary>`,
        '',
        ...rows.map((r) => `- \`${r.id}\` ${cell(r.title)}${hint(r)}`),
        '',
        '</details>',
      );
    }
  }
  return `${lines.join('\n')}\n`;
}
