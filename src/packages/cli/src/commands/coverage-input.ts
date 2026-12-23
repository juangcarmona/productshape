import { isAbsolute, relative, resolve, sep } from 'node:path';
import {
  computeEvidenceCoverage,
  contractPair,
  loadEvidence,
  scanLiveCitations,
  type CoverageReport,
  type LoadedArtifact,
} from '@prodshape/core';
import { CliError, exitCodes, type CliIo, type resolveRepository } from '../context.js';

type Repository = Awaited<ReturnType<typeof resolveRepository>>;

/**
 * Coverage views are defined by PDaC 0.5.0. Callers refuse before reading the model or any
 * evidence, so a lower specification never reaches an evidence document.
 */
export function requireCoverageContract(repo: Repository): ReturnType<typeof contractPair> {
  const contract = contractPair(repo);
  if (contract.specification !== '0.5.0')
    throw new CliError(
      `Coverage views are defined by PDaC 0.5.0, but this invocation applies specification ${contract.specification}. Select it with --spec-version 0.5.0.`,
      exitCodes.invalidInvocation,
    );
  return contract;
}

export interface CoverageInputs {
  /** Evidence paths from the command line, resolved from the working directory. */
  evidence: readonly string[];
  /** When no path is given on the command line, read extensions.prodshape.evidence.paths. */
  fromConfig: boolean;
  statuses: readonly string[];
  scope?: readonly string[];
  modelRevision?: string;
}

/**
 * Read the explicitly selected evidence documents and compute the coverage report. The coverage
 * command and the Product Explorer both call this, so the two surfaces can never disagree about an
 * entry for the same model, configuration and evidence.
 */
export async function computeCoverageFor(
  io: CliIo,
  repo: Repository,
  artifacts: LoadedArtifact[],
  inputs: CoverageInputs,
): Promise<CoverageReport> {
  // Evidence is always named: on the command line (from the working directory) or in
  // configuration (from the configuration root). Nothing is discovered.
  const selected =
    inputs.evidence.length > 0
      ? inputs.evidence.map((path) => resolve(io.cwd, path))
      : inputs.fromConfig
        ? repo.config.prodshape.evidence.paths.map((path) => resolve(repo.root, path))
        : [];
  const documents = [];
  for (const absolute of [...new Set(selected)]) {
    const inside = relative(repo.root, absolute);
    const file =
      inside && !inside.startsWith('..') && !isAbsolute(inside)
        ? inside.split(sep).join('/')
        : absolute.split(sep).join('/');
    documents.push({
      file,
      evaluation: await loadEvidence(absolute, file, artifacts, inputs.modelRevision),
    });
  }

  // Only to say that a consumer document cites an entry without evidence; it never supports it.
  // The product definition citing itself is not a consumer.
  let codeCitations: { id: string; anchor?: string }[] = [];
  try {
    const inside = `${repo.config.product.root}/`;
    codeCitations = (await scanLiveCitations(repo, artifacts)).records
      .filter((r) => !r.source.startsWith(inside))
      .map((r) => ({ id: r.id, ...(r.anchor !== undefined ? { anchor: r.anchor } : {}) }));
  } catch {
    // The note is informational; a consumer scan failure must not hide the coverage.
  }

  return computeEvidenceCoverage({
    artifacts,
    documents,
    statuses: inputs.statuses,
    scope: inputs.scope,
    modelRevision: inputs.modelRevision,
    codeCitations,
  });
}
