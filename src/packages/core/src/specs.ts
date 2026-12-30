/**
 * Permanent specs beside a product model (FR-SPECS-SINGLE-SOURCE, FR-SPECS-RETIRE).
 *
 * A framework integration says which specs a repository holds and how one divides into parts.
 * This module knows no framework: it keeps the list of specs that may still exist, checks the
 * repository against it, and records where each part of a retired spec went.
 *
 * It never judges whether a spec and the model mean the same. A person or an assistant records
 * that answer; this module checks that what the record names exists.
 */
import { parse, stringify } from 'yaml';
import { compareCodePoints } from './diagnostics.js';
import { contentDigest, normalizeToLf } from './digest.js';

/**
 * - `permanent`: an accepted spec, kept as a description of the product.
 * - `finished`: the spec of delivery work whose tasks are all done.
 * - `unfinished`: the spec of delivery work that is still open, or that has no tasks yet.
 */
export type SpecState = 'permanent' | 'finished' | 'unfinished';

/** One spec: the smallest thing a person retires, usually a directory. */
export interface SpecUnit {
  /** The integration that found it, e.g. `openspec`. */
  framework: string;
  /** Its name inside the framework. */
  name: string;
  /** Directory or file, repository-relative (POSIX). */
  path: string;
  /** Its Markdown documents, repository-relative (POSIX), sorted. */
  documents: string[];
  state: SpecState;
}

/** The unambiguous name of a spec, used as its key in every record. */
export const specKey = (unit: Pick<SpecUnit, 'framework' | 'name'>): string =>
  `${unit.framework}:${unit.name}`;

// --- Text --------------------------------------------------------------------

/**
 * The text of a spec document without what must keep following the model: citations (with the
 * canonical text they embed), scope declarations and drift markers. Blank lines are collapsed so
 * that removing a marker leaves the same text as never having had it.
 */
export function specText(content: string): string {
  return normalizeToLf(content)
    .replace(
      /<!--\s*pdac:cite\s(?:(?!-->)[\s\S])*-->(?:(?!pdac:cite)[\s\S])*?<!--\s*\/pdac:cite\s*-->/g,
      '',
    )
    .replace(
      /<!--\s*(?:pdac:cite\s|\/pdac:cite|pdac-scope:|pdac-drift\b)(?:(?!-->)[\s\S])*-->/g,
      '',
    )
    .replace(/\{pdac:cite\s[^}\n]*\}/g, '')
    .replace(/^---\n([\s\S]*?)\n---(?=\n|$)/, (_all, front: string) => {
      const kept = front.split('\n').filter((line) => !/^\s*pdac-scope(?:-reason)?\s*:/.test(line));
      return kept.some((line) => line.trim() !== '') ? `---\n${kept.join('\n')}\n---` : '';
    })
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line !== '')
    .join('\n');
}

export const specDigest = (content: string): string => contentDigest(specText(content));

// --- Parts -------------------------------------------------------------------

/** One part of a spec: a scenario, or the text around the scenarios. */
export interface SpecPart {
  /** Stable while the text is: `R2`, `R2.S1`, `T`; other documents prefix their path. */
  id: string;
  document: string;
  /** One-based line where the part starts. */
  line: number;
  title: string;
  text: string;
  digest: string;
}

/** What a line of a spec document starts, or undefined when it continues the current part. */
export type SpecLineKind =
  { kind: 'requirement' | 'scenario'; title: string } | { kind: 'text' } | undefined;

/** Read one line; `section` is the last heading above it. */
export type SpecLineReader = (line: string, section: string) => SpecLineKind;

/** Sections of a document without a known structure, such as a design or a plan. */
const readSections: SpecLineReader = (line) => {
  const heading = /^##\s+(.+)$/.exec(line);
  return heading ? { kind: 'requirement', title: heading[1]!.trim() } : undefined;
};

function splitWith(content: string, read: SpecLineReader): Omit<SpecPart, 'document' | 'digest'>[] {
  type Draft = { id: string; line: number; title: string; lines: string[] };
  // Text outside every requirement is one part, wherever it appears in the document.
  const loose: Draft = { id: 'T', line: 0, title: 'Text outside the requirements', lines: [] };
  const parts: Draft[] = [];
  let current = loose;
  let requirements = 0;
  let scenarios = 0;
  let section = '';
  let fenced = false;
  normalizeToLf(content)
    .split('\n')
    .forEach((line, at) => {
      const isFence = /^\s*(?:```|~~~)/.test(line);
      const kind = fenced || isFence ? undefined : read(line, section);
      if (isFence) fenced = !fenced;
      else if (!fenced && /^#{1,6}\s/.test(line)) section = line.replace(/^#+\s+/, '').trim();
      if (kind?.kind === 'text') current = loose;
      else if (kind?.kind === 'requirement') {
        requirements += 1;
        scenarios = 0;
        current = { id: `R${requirements}`, line: at + 1, title: kind.title, lines: [] };
        parts.push(current);
      } else if (kind?.kind === 'scenario' && requirements > 0) {
        scenarios += 1;
        current = {
          id: `R${requirements}.S${scenarios}`,
          line: at + 1,
          title: kind.title,
          lines: [],
        };
        parts.push(current);
      }
      if (current === loose && loose.line === 0 && line.trim() !== '') loose.line = at + 1;
      current.lines.push(line);
    });
  const hasProse = specText(loose.lines.join('\n'))
    .split('\n')
    .some((line) => line !== '' && !/^#{1,6}\s/.test(line));
  return (hasProse ? [loose, ...parts] : parts).map(({ lines, ...part }) => ({
    ...part,
    text: lines.join('\n').trim(),
  }));
}

/**
 * Divide one document into parts. Every line belongs to exactly one part, so nothing in a spec
 * can be lost without somebody having recorded where it went. A document without the structure
 * its framework uses is divided by its sections.
 */
export function divideSpecDocument(
  unit: SpecUnit,
  document: string,
  content: string,
  read: SpecLineReader,
): SpecPart[] {
  let parts = splitWith(content, read);
  if (!parts.some((part) => part.id !== 'T')) parts = splitWith(content, readSections);
  const inUnit = document.startsWith(`${unit.path}/`)
    ? document.slice(unit.path.length + 1)
    : document;
  const prefix = inUnit === 'spec.md' || unit.documents.length === 1 ? '' : `${inUnit}#`;
  return parts.map((part) => ({
    ...part,
    id: `${prefix}${part.id}`,
    document,
    digest: specDigest(part.text),
  }));
}

// --- The list of specs that may still exist ----------------------------------

export const SPEC_LIST_PATH = '.product/specs.yaml';
const SPEC_LIST_SCHEMA = 'productshape/spec-list/v1';

/** Spec key to document path to digest of its text. */
export type SpecList = Record<string, Record<string, string>>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readYaml(content: string, path: string, schema: string): Record<string, unknown> {
  let data: unknown;
  try {
    data = parse(content);
  } catch (error) {
    throw new Error(`${path} is not valid YAML: ${(error as Error).message}`, { cause: error });
  }
  if (!isRecord(data) || data.schema !== schema) {
    throw new Error(`${path} must be a mapping with schema '${schema}'`);
  }
  return data;
}

export function parseSpecList(content: string, path = SPEC_LIST_PATH): SpecList {
  const { specs } = readYaml(content, path, SPEC_LIST_SCHEMA);
  const valid =
    isRecord(specs) &&
    Object.values(specs).every(
      (documents) =>
        isRecord(documents) &&
        Object.values(documents).every(
          (digest) => typeof digest === 'string' && /^sha256:[0-9a-f]{64}$/.test(digest),
        ),
    );
  if (!valid) throw new Error(`${path}: 'specs' must map each spec to its documents and digests`);
  return specs as SpecList;
}

const sorted = <T>(record: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(record).sort(([a], [b]) => compareCodePoints(a, b)));

export function renderSpecList(list: SpecList): string {
  const specs = sorted(
    Object.fromEntries(Object.entries(list).map(([key, documents]) => [key, sorted(documents)])),
  );
  return (
    '# The permanent specs this repository still keeps. The product model is the source of truth,\n' +
    '# so this list only gets shorter: `prodshape specs check` refuses new specs and changed text.\n' +
    '# Retire one with the retire-spec skill, or see `prodshape specs next`.\n' +
    stringify({ schema: SPEC_LIST_SCHEMA, specs }, { lineWidth: 0 })
  );
}

/** A spec with the content of its documents. */
export interface LoadedSpec {
  unit: SpecUnit;
  contents: Record<string, string>;
}

/** The list of the specs that exist now. Drafts of unfinished work are free to change. */
export function listSpecs(specs: LoadedSpec[]): SpecList {
  return Object.fromEntries(
    specs
      .filter(({ unit }) => unit.state !== 'unfinished')
      .map(({ unit, contents }) => [
        specKey(unit),
        Object.fromEntries(
          Object.entries(contents).map(([path, content]) => [path, specDigest(content)]),
        ),
      ]),
  );
}

export type SpecProblemKind = 'new-spec' | 'finished-work' | 'changed-text' | 'gone' | 'list-grew';

export interface SpecProblem {
  kind: SpecProblemKind;
  spec: string;
  path: string;
  message: string;
}

/**
 * Check the specs of a repository against its list and, when given, the list of the target
 * branch. The comparison is what stops a change from adding a spec and its entry together.
 */
export function checkSpecs(specs: LoadedSpec[], list: SpecList, base?: SpecList): SpecProblem[] {
  const problems: SpecProblem[] = [];
  const found = new Set<string>();
  for (const { unit, contents } of specs) {
    const key = specKey(unit);
    found.add(key);
    const listed = list[key];
    if (listed === undefined) {
      if (unit.state === 'unfinished') continue;
      problems.push(
        unit.state === 'finished'
          ? {
              kind: 'finished-work',
              spec: key,
              path: unit.path,
              message:
                'Every task is done and the spec is still here. Move what is worth keeping to the product model, the architecture or an issue, and delete it.',
            }
          : {
              kind: 'new-spec',
              spec: key,
              path: unit.path,
              message:
                'New permanent spec. New behaviour enters the product model through a Product Change.',
            },
      );
      continue;
    }
    for (const [path, content] of Object.entries(contents)) {
      if (listed[path] === specDigest(content)) continue;
      problems.push({
        kind: 'changed-text',
        spec: key,
        path,
        message:
          listed[path] === undefined
            ? 'New document in a spec that is being retired. Put new behaviour in the product model.'
            : 'The text of this spec changed. Put the change in the product model, and restore the spec until it is retired.',
      });
    }
  }
  for (const key of Object.keys(list)) {
    if (found.has(key)) continue;
    problems.push({
      kind: 'gone',
      spec: key,
      path: SPEC_LIST_PATH,
      message: `The spec no longer exists. Delete its entry, or restore the spec if nobody checked where its content went.`,
    });
  }
  if (base !== undefined) {
    for (const [key, documents] of Object.entries(list)) {
      const grew = Object.entries(documents).some(([path, digest]) => base[key]?.[path] !== digest);
      if (!grew) continue;
      problems.push({
        kind: 'list-grew',
        spec: key,
        path: SPEC_LIST_PATH,
        message:
          base[key] === undefined
            ? 'This change adds a spec to the list. The list only gets shorter.'
            : 'This change accepts new text for a listed spec. The text of a listed spec does not change.',
      });
    }
  }
  return problems.sort(
    (a, b) => compareCodePoints(a.spec, b.spec) || compareCodePoints(a.path, b.path),
  );
}

// --- Progress of one spec ----------------------------------------------------

export const SPEC_RETIREMENT_DIR = '.product/spec-retirement';
const PROGRESS_SCHEMA = 'productshape/spec-retirement/v1';

export const specOutcomes = ['model', 'architecture', 'issue', 'dropped'] as const;
export type SpecOutcome = (typeof specOutcomes)[number];

/** Where one part of a spec went. */
export interface PartRecord {
  title: string;
  /** Digest of the text the record speaks about; a different text makes the part pending. */
  digest: string;
  outcome: SpecOutcome;
  /** Product artifacts, architecture documents or issues, according to the outcome. */
  refs?: string[];
  /** Tests that cite one of the artifacts. */
  tests?: string[];
  /** Why the part was dropped, or why no test applies. */
  reason?: string;
}

export type SpecProgress = Record<string, PartRecord>;

/** One file for each spec, so two people can work on different specs without conflicts. */
export function progressPath(unit: Pick<SpecUnit, 'framework' | 'name'>): string {
  // Percent-encoding keeps two names from ever meeting in one file, and every path separator out.
  return `${SPEC_RETIREMENT_DIR}/${unit.framework}/${encodeURIComponent(unit.name)}.yaml`;
}

export function parseSpecProgress(content: string, path: string): SpecProgress {
  const { parts } = readYaml(content, path, PROGRESS_SCHEMA);
  const strings = (value: unknown): boolean =>
    value === undefined || (Array.isArray(value) && value.every((v) => typeof v === 'string'));
  const valid =
    isRecord(parts) &&
    Object.values(parts).every(
      (part) =>
        isRecord(part) &&
        typeof part.title === 'string' &&
        typeof part.digest === 'string' &&
        specOutcomes.includes(part.outcome as SpecOutcome) &&
        strings(part.refs) &&
        strings(part.tests) &&
        (part.reason === undefined || typeof part.reason === 'string'),
    );
  if (!valid) throw new Error(`${path}: 'parts' does not have the expected form`);
  return parts as SpecProgress;
}

export function renderSpecProgress(spec: string, progress: SpecProgress): string {
  return stringify(
    { schema: PROGRESS_SCHEMA, spec, parts: progress },
    { lineWidth: 0, aliasDuplicateObjects: false },
  );
}

/** The record of a part, when it still speaks about the current text. */
export function currentRecord(part: SpecPart, progress: SpecProgress): PartRecord | undefined {
  const record = Object.hasOwn(progress, part.id) ? progress[part.id] : undefined;
  return record?.digest === part.digest ? record : undefined;
}

// --- Sorting -----------------------------------------------------------------

export const SPEC_KINDS_PATH = `${SPEC_RETIREMENT_DIR}/kinds.yaml`;
const KINDS_SCHEMA = 'productshape/spec-kinds/v1';

export const specKinds = ['product', 'engineering', 'duplicate', 'obsolete'] as const;
export type SpecKind = (typeof specKinds)[number];

/** What a person said each spec is, before the detailed work. */
export type SpecKinds = Record<string, { kind: SpecKind; reason?: string }>;

export function parseSpecKinds(content: string, path = SPEC_KINDS_PATH): SpecKinds {
  const { specs } = readYaml(content, path, KINDS_SCHEMA);
  const valid =
    isRecord(specs) &&
    Object.values(specs).every(
      (entry) =>
        isRecord(entry) &&
        specKinds.includes(entry.kind as SpecKind) &&
        (entry.reason === undefined || typeof entry.reason === 'string'),
    );
  if (!valid) throw new Error(`${path}: 'specs' does not have the expected form`);
  return specs as SpecKinds;
}

export const renderSpecKinds = (kinds: SpecKinds): string =>
  stringify({ schema: KINDS_SCHEMA, specs: sorted(kinds) }, { lineWidth: 0 });

// --- Areas and leads ---------------------------------------------------------

const words = (text: string): string[] =>
  (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (word) => word.length > 2 && !/^\d+$/.test(word),
  );

/**
 * Group specs by the first word of their names when at least three share it. It is a way to read
 * a long list, not a statement about the product.
 */
export function specAreas(units: SpecUnit[]): Map<string, SpecUnit[]> {
  const first = (unit: SpecUnit): string => words(unit.name.replace(/^changes\//, ''))[0] ?? '';
  const counts = new Map<string, number>();
  for (const unit of units) counts.set(first(unit), (counts.get(first(unit)) ?? 0) + 1);
  const areas = new Map<string, SpecUnit[]>();
  for (const unit of units) {
    const word = first(unit);
    const area = word !== '' && (counts.get(word) ?? 0) >= 3 ? word : 'other';
    areas.set(area, [...(areas.get(area) ?? []), unit]);
  }
  return new Map(
    [...areas].sort(
      ([a, x], [b, y]) =>
        Number(a === 'other') - Number(b === 'other') ||
        y.length - x.length ||
        compareCodePoints(a, b),
    ),
  );
}

/**
 * Specs that may describe the same behaviour, by the words of their names and titles. Words most
 * specs use weigh little. These are leads for a reader, never a verdict.
 */
export function relatedSpecs(
  key: string,
  titles: Map<string, string[]>,
  limit = 5,
): { spec: string; shared: string[] }[] {
  const bags = new Map(
    [...titles].map(([spec, list]) => [spec, new Set(list.flatMap((title) => words(title)))]),
  );
  const own = bags.get(key);
  if (!own) return [];
  const uses = new Map<string, number>();
  for (const bag of bags.values())
    for (const word of bag) uses.set(word, (uses.get(word) ?? 0) + 1);
  const weight = (word: string): number => Math.log((bags.size + 1) / (uses.get(word) ?? 1));
  const norm = (bag: Set<string>): number =>
    Math.sqrt([...bag].reduce((sum, word) => sum + weight(word) ** 2, 0));
  return [...bags]
    .filter(([spec]) => spec !== key)
    .map(([spec, bag]) => {
      const shared = [...bag]
        .filter((word) => own.has(word))
        .sort((a, b) => weight(b) - weight(a) || compareCodePoints(a, b));
      const dot = shared.reduce((sum, word) => sum + weight(word) ** 2, 0);
      return { spec, shared, score: dot / (norm(own) * norm(bag) || 1) };
    })
    .filter(({ score, shared }) => score >= 0.15 && shared.length >= 2)
    .sort((a, b) => b.score - a.score || compareCodePoints(a.spec, b.spec))
    .slice(0, limit)
    .map(({ spec, shared }) => ({ spec, shared: shared.slice(0, 5) }));
}
