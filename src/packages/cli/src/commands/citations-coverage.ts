import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  computeCitationCoverage,
  consumersOfSidecar,
  contractPair,
  gitHead,
  isSidecarPath,
  parseCitationKinds,
  parseCoverageStatuses,
  renderCitationCoverageMarkdown,
  renderCitationCoverageText,
  scanLiveCitations,
  scanMentions,
  stableJson,
  toPosixRelative,
  validateBaseline,
  type ArtifactMention,
  type CitationCoverageReport,
  type CitationRecord,
  type LoadedArtifact,
} from '@prodshape/core';
import {
  CliError,
  exitCodes,
  formatDiagnosticLine,
  resolveRepository,
  type CliIo,
} from '../context.js';

type Repository = Awaited<ReturnType<typeof resolveRepository>>;

export interface CitationCoverageOptions {
  format: string;
  status: string;
  kind?: string;
  code: string[];
  tests: string[];
  root?: string;
}

const formats = ['text', 'json', 'markdown'];

export interface CollectedReferences {
  citations: CitationRecord[];
  sidecars: Map<string, string[]>;
  mentions: ArtifactMention[];
  searched: { code: string[]; tests: string[] };
}

/**
 * Everything outside the product definition that refers to an artifact. The definition citing
 * itself, or a Product Change citing what it changes, says nothing about delivery.
 */
export async function collectReferences(
  repo: Repository,
  artifacts: LoadedArtifact[],
  paths: { code: string[]; tests: string[] },
): Promise<CollectedReferences> {
  // A path that does not exist would read as "nothing mentions these artifacts".
  for (const path of [...paths.code, ...paths.tests]) {
    try {
      await access(resolve(repo.root, path));
    } catch {
      throw new CliError(`Path not found: '${path}'`, exitCodes.invalidInvocation);
    }
  }
  const normal = (path: string) => toPosixRelative(repo.root, resolve(repo.root, path)) || '.';
  const searched = { code: paths.code.map(normal), tests: paths.tests.map(normal) };
  const ids = new Set(artifacts.flatMap((a) => (a.id ? [a.id] : [])));
  const [scan, mentions] = await Promise.all([
    scanLiveCitations(repo, artifacts),
    scanMentions(repo.root, paths, ids),
  ]);
  const inside = `${repo.config.product.root}/`;
  const citations = scan.records.filter((r) => !r.source.startsWith(inside));
  const sidecars = new Map<string, string[]>();
  for (const { source } of citations)
    if (isSidecarPath(source) && !sidecars.has(source))
      sidecars.set(
        source,
        (await consumersOfSidecar(resolve(repo.root, source))).map((file) =>
          toPosixRelative(repo.root, file),
        ),
      );
  return {
    citations,
    sidecars,
    mentions: mentions.filter((m) => !m.file.startsWith(inside)),
    searched,
  };
}

/**
 * Compute the citation coverage of a repository. The command and the Product Explorer both call
 * this, so the two surfaces never disagree about an artifact.
 */
export async function computeCitationCoverageFor(
  repo: Repository,
  artifacts: LoadedArtifact[],
  options: {
    code: string[];
    tests: string[];
    statuses?: string[];
    kinds?: string[];
    modelRevision?: string;
  },
): Promise<CitationCoverageReport> {
  return computeCitationCoverage({
    artifacts,
    ...(await collectReferences(repo, artifacts, options)),
    statuses: options.statuses,
    kinds: options.kinds,
    modelRevision: options.modelRevision,
  });
}

/** `prodshape citations coverage`: which artifacts are cited, and which are not. Read-only. */
export async function runCitationsCoverage(
  io: CliIo,
  options: CitationCoverageOptions,
): Promise<number> {
  if (!formats.includes(options.format))
    throw new CliError(
      `Unknown format '${options.format}'; expected ${formats.join(', ')}`,
      exitCodes.invalidInvocation,
    );
  const { statuses, error } = parseCoverageStatuses(options.status);
  if (error) throw new CliError(error, exitCodes.invalidInvocation);
  const { kinds, error: kindError } = parseCitationKinds(options.kind);
  if (kindError) throw new CliError(kindError, exitCodes.invalidInvocation);

  const repo = await resolveRepository(io, options.root, options.format as 'text' | 'json');
  const baseline = await validateBaseline(repo);
  if (baseline.diagnostics.some((d) => d.severity === 'error')) {
    for (const diagnostic of baseline.diagnostics) io.err(formatDiagnosticLine(diagnostic));
    throw new CliError(
      'Invalid product model; the citation coverage was not computed',
      exitCodes.validationErrors,
    );
  }
  const report = await computeCitationCoverageFor(repo, baseline.artifacts, {
    code: options.code,
    tests: options.tests,
    statuses,
    kinds,
    modelRevision: await gitHead(repo.root),
  });
  if (options.format === 'json') {
    const { schema, ...rest } = report;
    io.out(stableJson({ schema, contract: contractPair(repo), ...rest }).trimEnd());
  } else if (options.format === 'markdown')
    io.out(renderCitationCoverageMarkdown(report).trimEnd());
  else io.out(renderCitationCoverageText(report));
  return exitCodes.success;
}
