/**
 * From a product artifact to the files worth reading before it changes: the specifications, code
 * and tests that cite it, or cite an artifact its change puts in question.
 *
 * These are leads, never a verdict. A citation says that a person tied a file to an artifact. A
 * listed file may need no change, and a file that cites nothing is not listed. The set stays
 * bounded on purpose: it follows the one-hop `questioned` set of the structural impact, not the
 * whole reachable graph, which in a connected model is close to everything.
 */
import {
  citationGroup,
  citationRows,
  type ArtifactMention,
  type CitationGroup,
} from './citation-coverage.js';
import { buildArtifactIndex, verifyCitation, type CitationRecord } from './citations.js';
import { compareCodePoints } from './diagnostics.js';
import type { ImpactReport } from './impact.js';
import type { LoadedArtifact } from './model.js';

export interface ConsumerLead {
  file: string;
  group: CitationGroup;
  /** Artifacts this file cites or mentions, the changed one first. */
  because: {
    id: string;
    /** `changed`: the analysed artifact itself. `questioned`: one its change puts in question. */
    relation: 'changed' | 'questioned';
    /** A mention is a bare ID without a digest: a weaker lead than a citation. */
    reference: 'current' | 'stale' | 'mention';
    sidecar?: string;
  }[];
}

export interface ConsumerImpactReport {
  statement: string;
  /** Ordered by group (documents, code, tests), direct leads first, then by path. */
  files: ConsumerLead[];
  /** Citing files under archived history, which nobody edits; counted, not listed. */
  archived: number;
}

export const consumerImpactStatement =
  'Leads to review, not a verdict: a listed file may need no change, and a file that cites nothing is not listed.';

const groups = ['documents', 'code', 'tests'] as const;

export function computeConsumerImpact(input: {
  impact: ImpactReport;
  artifacts: LoadedArtifact[];
  citations: readonly CitationRecord[];
  sidecars?: ReadonlyMap<string, readonly string[]>;
  mentions?: readonly ArtifactMention[];
  searched?: { code: string[]; tests: string[] };
  isArchived?: (file: string) => boolean;
}): ConsumerImpactReport {
  const { root, questioned } = input.impact;
  const searched = input.searched ?? { code: [], tests: [] };
  const wanted = new Set([root, ...questioned.map((q) => q.id)]);
  const index = buildArtifactIndex(input.artifacts);
  const files = new Map<string, ConsumerLead>();
  const archived = new Set<string>();
  const add = (
    file: string,
    group: CitationGroup,
    lead: Omit<ConsumerLead['because'][number], 'relation'>,
  ) => {
    if (input.isArchived?.(file)) {
      archived.add(file);
      return;
    }
    const entry = files.get(file) ?? { file, group, because: [] };
    files.set(file, entry);
    // One line per artifact: a citation outranks a mention, and a current one a stale one.
    const known = entry.because.findIndex((b) => b.id === lead.id);
    const rank = { current: 0, stale: 1, mention: 2 };
    if (known >= 0 && rank[entry.because[known]!.reference] <= rank[lead.reference]) return;
    if (known >= 0) entry.because.splice(known, 1);
    entry.because.push({ relation: lead.id === root ? 'changed' : 'questioned', ...lead });
  };
  for (const citation of input.citations) {
    if (!wanted.has(citation.id)) continue;
    const { status } = verifyCitation(citation, index);
    // An embedded copy that was edited still ties the file to the artifact.
    const reference = status === 'current' ? 'current' : 'stale';
    for (const row of citationRows(citation.source, reference, input.sidecars, searched))
      add(row.file, row.group, {
        id: citation.id,
        reference,
        ...(row.sidecar ? { sidecar: row.sidecar } : {}),
      });
  }
  for (const { id, file } of input.mentions ?? [])
    if (wanted.has(id)) add(file, citationGroup(file, searched), { id, reference: 'mention' });

  const direct = (lead: ConsumerLead) => lead.because.some((b) => b.relation === 'changed');
  for (const lead of files.values())
    lead.because.sort(
      (a, b) =>
        Number(b.relation === 'changed') - Number(a.relation === 'changed') ||
        compareCodePoints(a.id, b.id),
    );
  return {
    statement: consumerImpactStatement,
    files: [...files.values()].sort(
      (a, b) =>
        groups.indexOf(a.group) - groups.indexOf(b.group) ||
        Number(direct(b)) - Number(direct(a)) ||
        compareCodePoints(a.file, b.file),
    ),
    archived: archived.size,
  };
}

const groupTitles = { documents: 'specifications and documents', code: 'code', tests: 'tests' };

export function renderConsumerImpactText(report: ConsumerImpactReport): string[] {
  const lines = [`  files to review (${report.files.length}):`, `    ${report.statement}`];
  for (const group of groups) {
    const files = report.files.filter((f) => f.group === group);
    lines.push(`    ${groupTitles[group]} (${files.length}):`);
    for (const { file, because } of files) {
      const why = because.map(
        ({ id, relation, reference }) =>
          `${reference === 'mention' ? 'mentions' : 'cites'} ${id}${relation === 'questioned' ? ' (put in question)' : ''}${reference === 'stale' ? ' (out of date)' : ''}`,
      );
      lines.push(`      ${file}  ${why.join(', ')}`);
    }
  }
  if (report.archived > 0)
    lines.push(
      `    ${report.archived} more archived document${report.archived === 1 ? '' : 's'} not listed.`,
    );
  return lines;
}
