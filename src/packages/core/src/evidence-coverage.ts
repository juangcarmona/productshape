import { compareCodePoints, type Diagnostic } from './diagnostics.js';
import type { LoadedArtifact } from './model.js';
import type { EvidenceEvaluation } from './verification-evidence.js';

/**
 * The evidence coverage view: PDaC 0.5.0 "Coverage views" (RFC 0183), computed over the loaded
 * model and already-evaluated evidence documents.
 *
 * Derived and read-only. Nothing here reads a file, runs a command or persists a result, and
 * nothing here is a precondition for validation, apply or acceptance. The unit of status is the
 * verification entry. Requirements and Use Cases only ever carry counts of their entries: the
 * specification forbids combining entries into a score, a percentage or a verdict.
 */

export const coverageSchemaId = 'prodshape/evidence-coverage/v1alpha1';

/** Shown by every rendering: a coverage view records external claims, it proves nothing. */
export const coverageStatement =
  'This view reports recorded test results. It is not proof that a test ran, that behaviour is implemented, or that intent is correctly verified.';

export type EntryState = 'passing' | 'failing' | 'outdated' | 'no-evidence';
export const entryStates: readonly EntryState[] = ['passing', 'failing', 'outdated', 'no-evidence'];

export const entryStateLabels: Record<EntryState, string> = {
  passing: 'Passing',
  failing: 'Failing',
  outdated: 'Outdated',
  'no-evidence': 'No evidence',
};

export type Outcome = 'passed' | 'failed' | 'inconclusive';

/** The artifact statuses a coverage view can include, in the order its groups are presented. */
export const coverageStatuses = ['active', 'draft', 'deprecated', 'retired'] as const;
export type CoverageStatus = (typeof coverageStatuses)[number];

export type OutcomeCounts = Record<Outcome, number>;
export type StateCounts = Record<EntryState, number>;

export interface CoverageResult {
  /** The evidence document the result came from, as it was selected. */
  document: string;
  testId: string;
  level: string;
  outcome: Outcome;
  /** Whether the citation that links the result to this entry is current or stale. */
  citation: 'current' | 'stale';
}

export interface CoverageEntry {
  artifact: string;
  kind: string;
  title: string;
  artifactStatus: string;
  /** One-based position in the artifact's `verification` list; 1 for a Structured Behaviour. */
  position: number;
  form: 'inline' | 'scenario-ref' | 'structured-behaviour';
  /** The inline scenario `id` (the citation anchor), when the entry has one. */
  id?: string;
  scenario?: string;
  scenarioRef?: string;
  state: EntryState;
  reason: string;
  /** Supporting results whose citation is current, counted by outcome. */
  current: OutcomeCounts;
  /** The same current results counted by level, then outcome. Level is never merged into outcome. */
  byLevel: Record<string, OutcomeCounts>;
  /** Supporting results whose citation is stale. */
  stale: number;
  results: CoverageResult[];
  /** True when the entry has no evidence but a consumer document cites its artifact. */
  citedByCode: boolean;
}

/** An unanchored citation of a requirement that supports no entry, reported as the spec requires. */
export interface RequirementLevelResult extends CoverageResult {
  artifact: string;
}

export interface RollUp {
  entries: number;
  states: StateCounts;
}

export interface ArtifactRollUp {
  artifact: string;
  kind: string;
  title: string;
  artifactStatus: string;
  rollUp: RollUp;
  requirementLevelResults: number;
}

export interface UseCaseRollUp {
  artifact: string;
  title: string;
  artifactStatus: string;
  /** The status of the requirements this roll-up counts; it names the group the roll-up is shown in. */
  entriesStatus: string;
  /** The requirements derived from this Use Case that carry those entries. */
  requirements: string[];
  rollUp: RollUp;
}

/** The artifacts a partial view is limited to. Selection only; it never changes an entry's state. */
export interface CoverageScope {
  /** The artifact IDs that were asked for, in code-point order. */
  requested: string[];
  /** Every artifact the request selected, in code-point order (see `resolveCoverageScope`). */
  artifacts: string[];
}

export interface CoverageDocument {
  file: string;
  /** The revision the external run recorded; absent when the document was invalid. */
  runRevision?: string;
  results: number;
  citations: { current: number; stale: number; unusable: number };
}

export interface CoverageReport {
  schema: typeof coverageSchemaId;
  statement: string;
  /** The artifact statuses included in this view. */
  statuses: string[];
  /** Present only for a partial view: what was asked for and the artifacts it selected. */
  scope?: CoverageScope;
  modelRevision?: string;
  documents: CoverageDocument[];
  notices: string[];
  warnings: string[];
  /** Ordered by artifact ID in Unicode code-point order, then by entry position. */
  entries: CoverageEntry[];
  requirementLevelResults: RequirementLevelResult[];
  requirements: ArtifactRollUp[];
  useCases: UseCaseRollUp[];
  /** Counts of entries by state for each included artifact status. Counts only; no verdict. */
  summary: Record<string, RollUp>;
  /** Errors from the selected evidence documents (PRODUCT080, PRODUCT081 and citation errors). */
  diagnostics: Diagnostic[];
}

export interface CoverageInput {
  artifacts: LoadedArtifact[];
  /** Evidence documents already evaluated against these artifacts, in selection order. */
  documents: { file: string; evaluation: EvidenceEvaluation }[];
  /** Artifact statuses to include. Default: active only. */
  statuses?: readonly string[];
  /**
   * Limit the view to these artifacts (see `resolveCoverageScope`). Empty or absent: the whole
   * model. The view then reports `scope` and a notice that it is partial.
   */
  scope?: readonly string[];
  modelRevision?: string;
  /**
   * Citations found in consumer documents (not evidence). Only used to say so on an
   * entry that has no evidence; it never supports an entry.
   */
  codeCitations?: readonly { id: string; anchor?: string }[];
}

const emptyOutcomes = (): OutcomeCounts => ({ passed: 0, failed: 0, inconclusive: 0 });
const emptyStates = (): StateCounts => ({
  passing: 0,
  failing: 0,
  outdated: 0,
  'no-evidence': 0,
});

type Support = CoverageResult;

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function describeByLevel(byLevel: Record<string, OutcomeCounts>, outcome: Outcome): string {
  const parts = Object.keys(byLevel)
    .filter((level) => byLevel[level]![outcome] > 0)
    .map((level) => `${byLevel[level]![outcome]} ${level}`);
  return parts.length ? ` (${parts.join(', ')})` : '';
}

/** Decide the state of one entry and say why, from its supporting results. */
function classify(
  supports: Support[],
  citedByCode: boolean,
): Pick<CoverageEntry, 'state' | 'reason' | 'current' | 'byLevel' | 'stale' | 'results'> {
  // A result counts once per entry. Evidence records a revision, not a time order, so when one
  // result cites the entry twice with different statuses the current citation decides.
  const merged = new Map<string, Support>();
  for (const support of supports) {
    const key = `${support.document}\u0000${support.testId}`;
    const existing = merged.get(key);
    if (!existing || (existing.citation === 'stale' && support.citation === 'current'))
      merged.set(key, support);
  }
  const results = [...merged.values()].sort(
    (a, b) =>
      compareCodePoints(a.document, b.document) ||
      compareCodePoints(a.testId, b.testId) ||
      compareCodePoints(a.level, b.level),
  );
  const current = emptyOutcomes();
  const byLevel: Record<string, OutcomeCounts> = {};
  let stale = 0;
  for (const result of results) {
    if (result.citation === 'stale') {
      stale++;
      continue;
    }
    current[result.outcome]++;
  }
  for (const level of [...new Set(results.map((r) => r.level))].sort(compareCodePoints)) {
    byLevel[level] = emptyOutcomes();
  }
  for (const result of results)
    if (result.citation === 'current') byLevel[result.level]![result.outcome]++;

  const bad = current.failed + current.inconclusive;
  const staleNote = stale ? `; ${plural(stale, 'stale result')} not counted` : '';
  let state: EntryState;
  let reason: string;
  if (bad > 0) {
    state = 'failing';
    const parts = [
      current.failed ? `${plural(current.failed, 'current failed result')}` : undefined,
      current.inconclusive
        ? `${plural(current.inconclusive, 'current inconclusive result')}`
        : undefined,
      current.passed ? `${plural(current.passed, 'current passed result')}` : undefined,
    ].filter(Boolean);
    reason = `${parts.join(', ')}${current.passed ? ' (a pass does not cancel a failure)' : ''}${staleNote}`;
  } else if (current.passed > 0) {
    state = 'passing';
    reason = `${plural(current.passed, 'current passed result')}${describeByLevel(byLevel, 'passed')}, none failed or inconclusive${staleNote}`;
  } else if (stale > 0) {
    state = 'outdated';
    const outcomesSeen = [...new Set(results.map((r) => r.outcome))].join('/');
    reason = `No current result; ${plural(stale, 'stale result')} (${outcomesSeen}) recorded against an earlier version of the cited artifact`;
  } else {
    state = 'no-evidence';
    reason = citedByCode
      ? 'Cited in a consumer document, no test evidence'
      : 'No recorded result cites this entry';
  }
  return { state, reason, current, byLevel, stale, results };
}

function addToRollUp(rollUp: RollUp, state: EntryState): void {
  rollUp.entries++;
  rollUp.states[state]++;
}

interface VerificationItem {
  id?: unknown;
  scenario?: unknown;
  'scenario-ref'?: unknown;
}

const isRequirementType = (type: string | undefined) =>
  type === 'functional-requirement' || type === 'quality-requirement';

/**
 * Select the artifacts a partial view covers. Each requested artifact is selected together with
 * everything that belongs to it or derives from it (transitively, through `bounded-context` and
 * `derived-from`) and with the Structured Behaviours that the selected requirements reference by
 * `scenario-ref`. A bounded context therefore selects its Use Cases, their requirements and those
 * requirements' scenarios; a requirement selects itself and its scenarios.
 * This only chooses what to show. It is never used to support an entry, so an entry's state is the
 * same in a partial view as in the whole one.
 */
export function resolveCoverageScope(
  artifacts: readonly LoadedArtifact[],
  ids: readonly string[],
): CoverageScope & { unknown: string[] } {
  const requested = [...new Set(ids)].sort(compareCodePoints);
  const known = new Map<string, LoadedArtifact>();
  for (const artifact of artifacts) if (artifact.id) known.set(artifact.id, artifact);
  const unknown = requested.filter((id) => !known.has(id));
  const selected = new Set(requested.filter((id) => known.has(id)));
  for (let grew = true; grew;) {
    grew = false;
    for (const [id, artifact] of known) {
      if (selected.has(id)) continue;
      const from = [artifact.frontmatter['derived-from'], artifact.frontmatter['bounded-context']]
        .flat()
        .filter((f): f is string => typeof f === 'string');
      if (from.some((f) => selected.has(f))) {
        selected.add(id);
        grew = true;
      }
    }
  }
  for (const id of [...selected]) {
    const artifact = known.get(id);
    if (!artifact || !isRequirementType(artifact.type)) continue;
    const items = Array.isArray(artifact.frontmatter.verification)
      ? (artifact.frontmatter.verification as VerificationItem[])
      : [];
    for (const item of items) {
      const ref = typeof item === 'object' && item !== null ? item['scenario-ref'] : undefined;
      if (typeof ref === 'string' && known.get(ref)?.type === 'structured-behaviour')
        selected.add(ref);
    }
  }
  return { requested, artifacts: [...selected].sort(compareCodePoints), unknown };
}

/**
 * Compute the coverage view. Support follows the specification's rules exactly and is never
 * inferred through relationships; see `CHG-EVIDENCE-COVERAGE` and RFC 0183.
 */
export function computeEvidenceCoverage(input: CoverageInput): CoverageReport {
  const statuses = [...new Set(input.statuses?.length ? input.statuses : ['active'])].sort(
    (a, b) => coverageStatuses.indexOf(a as never) - coverageStatuses.indexOf(b as never),
  );
  const scope = input.scope?.length
    ? resolveCoverageScope(input.artifacts, input.scope)
    : undefined;
  const scoped = scope ? new Set(scope.artifacts) : undefined;
  const included = (artifact: LoadedArtifact) =>
    statuses.includes(artifact.status ?? '') && (!scoped || scoped.has(artifact.id ?? ''));

  // ---- supporting results, keyed by the citation that links them to an artifact ----
  const unanchored = new Map<string, Support[]>();
  const anchored = new Map<string, Support[]>();
  const push = (map: Map<string, Support[]>, key: string, support: Support) => {
    const list = map.get(key);
    if (list) list.push(support);
    else map.set(key, [support]);
  };
  const documents: CoverageDocument[] = [];
  const warnings: string[] = [];
  const notices: string[] = [];
  const diagnostics: Diagnostic[] = [];
  for (const { file, evaluation } of input.documents) {
    const counts = { current: 0, stale: 0, unusable: 0 };
    // `evaluation.citations` and the per-result statuses list the same citations in the same
    // order (verifyEvidence appends both together), so they are walked in step.
    let cursor = 0;
    for (const claim of evaluation.evidenceResults) {
      for (const status of claim.citationStatuses) {
        const citation = evaluation.citations[cursor++];
        if (!citation) break;
        if (status !== 'current' && status !== 'stale') {
          counts.unusable++;
          continue;
        }
        counts[status]++;
        const support: Support = {
          document: file,
          testId: claim.testId,
          level: claim.level,
          outcome: claim.outcome as Outcome,
          citation: status,
        };
        if (citation.anchor === undefined) push(unanchored, citation.id, support);
        else push(anchored, `${citation.id}\u0000${citation.anchor}`, support);
      }
    }
    documents.push({
      file,
      ...(evaluation.runRevision ? { runRevision: evaluation.runRevision } : {}),
      results: evaluation.evidenceResults.length,
      citations: counts,
    });
    diagnostics.push(...evaluation.diagnostics.filter((d) => d.severity === 'error'));
    if (
      evaluation.runRevision &&
      input.modelRevision &&
      evaluation.runRevision !== input.modelRevision
    )
      warnings.push(
        `${file}: results recorded at ${evaluation.runRevision.slice(0, 12)}, not at this commit (${input.modelRevision.slice(0, 12)}). Evidence for another revision can mislead.`,
      );
    else if (evaluation.runRevision && !input.modelRevision)
      warnings.push(
        `${file}: the model revision is unavailable, so the revision of these results (${evaluation.runRevision.slice(0, 12)}) cannot be compared with it.`,
      );
  }
  if (input.documents.length === 0)
    notices.push(
      'No evidence document was selected, so every entry reports No evidence. Pass one with --evidence <path> or configure extensions.prodshape.evidence.paths.',
    );

  const codeCited = new Set<string>();
  for (const citation of input.codeCitations ?? [])
    codeCited.add(`${citation.id}\u0000${citation.anchor ?? ''}`);
  const citedByCodeAny = (id: string, anchor?: string) =>
    codeCited.has(`${id}\u0000${anchor ?? ''}`) ||
    (anchor !== undefined && codeCited.has(`${id}\u0000`));

  // ---- entries ----
  const entries: CoverageEntry[] = [];
  const requirementLevelResults: RequirementLevelResult[] = [];
  const requirementRollUps: ArtifactRollUp[] = [];
  const byId = [...input.artifacts]
    .filter((a) => a.id)
    .sort((a, b) => compareCodePoints(a.id!, b.id!));
  const structuredBehaviours = new Set(
    byId.filter((a) => a.type === 'structured-behaviour').map((a) => a.id!),
  );
  const entriesOf = new Map<string, CoverageEntry[]>();

  for (const artifact of byId) {
    if (!included(artifact)) continue;
    const base = {
      artifact: artifact.id!,
      kind: artifact.type ?? '',
      title: artifact.title ?? '',
      artifactStatus: artifact.status ?? '',
    };
    if (artifact.type === 'structured-behaviour') {
      const supports = unanchored.get(artifact.id!) ?? [];
      const cited = citedByCodeAny(artifact.id!);
      const entry: CoverageEntry = {
        ...base,
        position: 1,
        form: 'structured-behaviour',
        ...classify(supports, cited),
        citedByCode: false,
      };
      entry.citedByCode = entry.state === 'no-evidence' && cited;
      entries.push(entry);
      entriesOf.set(artifact.id!, [entry]);
      continue;
    }
    if (artifact.type !== 'functional-requirement' && artifact.type !== 'quality-requirement')
      continue;
    const items = Array.isArray(artifact.frontmatter.verification)
      ? (artifact.frontmatter.verification as VerificationItem[])
      : [];
    const mine: CoverageEntry[] = [];
    let hasUnanchoredInline = false;
    items.forEach((item, index) => {
      if (typeof item !== 'object' || item === null) return;
      const position = index + 1;
      const ref = typeof item['scenario-ref'] === 'string' ? item['scenario-ref'] : undefined;
      let supports: Support[];
      let cited: boolean;
      let shape: Pick<CoverageEntry, 'form' | 'id' | 'scenario' | 'scenarioRef'>;
      if (ref !== undefined) {
        supports = structuredBehaviours.has(ref) ? (unanchored.get(ref) ?? []) : [];
        cited = citedByCodeAny(ref);
        shape = { form: 'scenario-ref', scenarioRef: ref };
      } else {
        const id = typeof item.id === 'string' ? item.id : undefined;
        if (id === undefined) hasUnanchoredInline = true;
        supports =
          id === undefined
            ? (unanchored.get(artifact.id!) ?? [])
            : (anchored.get(`${artifact.id}\u0000${id}`) ?? []);
        cited = citedByCodeAny(artifact.id!, id);
        shape = {
          form: 'inline',
          ...(id !== undefined ? { id } : {}),
          ...(typeof item.scenario === 'string' ? { scenario: item.scenario } : {}),
        };
      }
      const entry: CoverageEntry = {
        ...base,
        position,
        ...shape,
        ...classify(supports, cited),
        citedByCode: false,
      };
      entry.citedByCode = entry.state === 'no-evidence' && cited;
      mine.push(entry);
    });
    // An unanchored requirement citation with no inline entry to support is still reported.
    const unsupported = hasUnanchoredInline ? [] : (unanchored.get(artifact.id!) ?? []);
    const levelResults = new Map<string, Support>();
    for (const support of unsupported) {
      const key = `${support.document}\u0000${support.testId}`;
      const existing = levelResults.get(key);
      if (!existing || (existing.citation === 'stale' && support.citation === 'current'))
        levelResults.set(key, support);
    }
    for (const support of [...levelResults.values()].sort(
      (a, b) => compareCodePoints(a.document, b.document) || compareCodePoints(a.testId, b.testId),
    ))
      requirementLevelResults.push({ artifact: artifact.id!, ...support });
    const rollUp: RollUp = { entries: 0, states: emptyStates() };
    for (const entry of mine) addToRollUp(rollUp, entry.state);
    requirementRollUps.push({ ...base, rollUp, requirementLevelResults: levelResults.size });
    entries.push(...mine);
    entriesOf.set(artifact.id!, mine);
  }

  // ---- Use Case roll-ups: the entries of the included requirements derived from the Use Case ----
  // One roll-up per Use Case and per artifact status of those requirements, so an active Use Case
  // with a draft requirement shows the draft entries in the draft group and never mixes them into
  // the active counts. The Use Case's own status does not gate it: it only names the group.
  const useCases: UseCaseRollUp[] = [];
  for (const artifact of byId) {
    if (artifact.type !== 'use-case') continue;
    // A Use Case outside the scope would show counts for only the requirements that happen to be in it.
    if (scoped && !scoped.has(artifact.id!)) continue;
    for (const status of statuses) {
      const derived = byId
        .filter(
          (r) =>
            (r.type === 'functional-requirement' || r.type === 'quality-requirement') &&
            r.status === status &&
            Array.isArray(r.frontmatter['derived-from']) &&
            (r.frontmatter['derived-from'] as unknown[]).includes(artifact.id),
        )
        .map((r) => r.id!);
      const rollUp: RollUp = { entries: 0, states: emptyStates() };
      for (const id of derived)
        for (const entry of entriesOf.get(id) ?? []) addToRollUp(rollUp, entry.state);
      if (rollUp.entries === 0) continue;
      useCases.push({
        artifact: artifact.id!,
        title: artifact.title ?? '',
        artifactStatus: artifact.status ?? '',
        entriesStatus: status,
        requirements: derived.filter((id) => (entriesOf.get(id) ?? []).length > 0),
        rollUp,
      });
    }
  }

  const summary: Record<string, RollUp> = {};
  for (const status of statuses) {
    const rollUp: RollUp = { entries: 0, states: emptyStates() };
    for (const entry of entries)
      if (entry.artifactStatus === status) addToRollUp(rollUp, entry.state);
    summary[status] = rollUp;
  }

  if (scope) {
    for (const id of scope.unknown)
      warnings.push(`--scope names '${id}', which is not an artifact of this model.`);
    const byArtifact = new Map(byId.map((a) => [a.id!, a]));
    for (const id of scope.requested) {
      const status = byArtifact.get(id)?.status;
      if (status !== undefined && !statuses.includes(status))
        notices.push(
          `${id} is ${status}, so --status ${statuses.join(',')} leaves it out of this view.`,
        );
    }
    notices.push(
      `Partial view: limited to ${scope.requested.join(', ')} (${scope.artifacts.length} artifacts). Counts cover only these artifacts and say nothing about the rest of the model.`,
    );
  }

  return {
    schema: coverageSchemaId,
    statement: coverageStatement,
    statuses,
    ...(scope ? { scope: { requested: scope.requested, artifacts: scope.artifacts } } : {}),
    ...(input.modelRevision ? { modelRevision: input.modelRevision } : {}),
    documents,
    notices,
    warnings,
    entries,
    requirementLevelResults,
    requirements: requirementRollUps,
    useCases,
    summary,
    diagnostics,
  };
}

/** Parse a `--status` value such as `active,draft`. Returns an error message for an unknown name. */
export function parseCoverageStatuses(value: string): { statuses: string[]; error?: string } {
  const statuses = value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const unknown = statuses.filter((s) => !(coverageStatuses as readonly string[]).includes(s));
  if (statuses.length === 0 || unknown.length)
    return {
      statuses,
      error: `Unknown artifact status '${unknown[0] ?? value}'; expected a comma-separated list of ${coverageStatuses.join(', ')}`,
    };
  return { statuses };
}

/** A short count phrase such as "2 passing, 1 failing"; omits zero counts. */
export function describeStates(states: StateCounts): string {
  const parts = entryStates
    .filter((s) => states[s] > 0)
    .map((s) => `${states[s]} ${entryStateLabels[s].toLowerCase()}`);
  return parts.length ? parts.join(', ') : 'no entries';
}
