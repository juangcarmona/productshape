import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import {
  computeEvidenceCoverage,
  contractPair,
  gitHead,
  loadEvidence,
  parseCoverageStatuses,
  renderCoverageHtml,
  renderCoverageMarkdown,
  renderCoverageText,
  resolveCoverageScope,
  scanLiveCitations,
  stableJson,
  validateBaseline,
  type CoverageReport,
} from '@prodshape/core';
import {
  CliError,
  exitCodes,
  formatDiagnosticLine,
  resolveRepository,
  type CliIo,
} from '../context.js';

export interface CoverageOptions {
  format: string;
  evidence: string[];
  status: string;
  /** Limit the view to these artifacts (and what derives from them). */
  scope?: string[];
  output?: string;
  explorerUrl?: string;
  root?: string;
}

const formats = ['text', 'json', 'markdown', 'html'];

/** The JSON document: the report with the applied specification/serialization pair beside the schema. */
function coverageJson(report: CoverageReport, contract: unknown): string {
  const { schema, ...rest } = report;
  return stableJson({ schema, contract, ...rest }).trimEnd();
}

/**
 * `prodshape evidence coverage`: the PDaC 0.5.0 coverage view. Derived and read-only; it reads the
 * model and explicitly selected evidence documents and never writes product state.
 */
export async function runEvidenceCoverage(io: CliIo, options: CoverageOptions): Promise<number> {
  if (!formats.includes(options.format))
    throw new CliError(
      `Unknown format '${options.format}'; expected ${formats.join(', ')}`,
      exitCodes.invalidInvocation,
    );
  if (options.format === 'html' && !options.output)
    throw new CliError('--format html needs --output <file>', exitCodes.invalidInvocation);
  const { statuses, error } = parseCoverageStatuses(options.status);
  if (error) throw new CliError(error, exitCodes.invalidInvocation);

  const repo = await resolveRepository(io, options.root, options.format as 'text' | 'json');
  const contract = contractPair(repo);
  // Coverage views are defined by PDaC 0.5.0. Refuse before reading the model or any evidence.
  if (contract.specification !== '0.5.0')
    throw new CliError(
      `Coverage views are defined by PDaC 0.5.0, but this invocation applies specification ${contract.specification}. Select it with --spec-version 0.5.0.`,
      exitCodes.invalidInvocation,
    );
  let explorerUrl = options.explorerUrl ?? repo.config.prodshape.evidence['explorer-url'];
  if (explorerUrl !== undefined) {
    try {
      const url = new URL(explorerUrl);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('scheme');
    } catch {
      throw new CliError(
        `The Explorer URL '${explorerUrl}' must be an http or https URL`,
        exitCodes.invalidInvocation,
      );
    }
  }
  explorerUrl = explorerUrl?.trim();

  const baseline = await validateBaseline(repo);
  const modelErrors = baseline.diagnostics.filter((d) => d.severity === 'error');
  if (modelErrors.length > 0) {
    for (const diagnostic of baseline.diagnostics) io.err(formatDiagnosticLine(diagnostic));
    throw new CliError(
      'Invalid product model; the coverage view was not computed',
      exitCodes.validationErrors,
    );
  }
  // A scope names artifacts of this model; a typo must not silently produce an empty view.
  const scope = [
    ...new Set(
      (options.scope ?? [])
        .flatMap((s) => s.split(','))
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  if (options.scope?.length && scope.length === 0)
    throw new CliError('--scope needs at least one artifact ID', exitCodes.invalidInvocation);
  if (scope.length > 0) {
    const { unknown } = resolveCoverageScope(baseline.artifacts, scope);
    if (unknown.length > 0)
      throw new CliError(
        `--scope names ${unknown.map((id) => `'${id}'`).join(', ')}, which ${unknown.length === 1 ? 'is' : 'are'} not in this model`,
        exitCodes.invalidInvocation,
      );
  }
  const modelRevision = await gitHead(repo.root);

  // Evidence is always named: on the command line (from the working directory) or in
  // configuration (from the configuration root). Nothing is discovered.
  const selected =
    options.evidence.length > 0
      ? options.evidence.map((path) => resolve(io.cwd, path))
      : repo.config.prodshape.evidence.paths.map((path) => resolve(repo.root, path));
  const documents = [];
  for (const absolute of [...new Set(selected)]) {
    const inside = relative(repo.root, absolute);
    const file =
      inside && !inside.startsWith('..') && !isAbsolute(inside)
        ? inside.split(sep).join('/')
        : absolute.split(sep).join('/');
    documents.push({
      file,
      evaluation: await loadEvidence(absolute, file, baseline.artifacts, modelRevision),
    });
  }

  // Only to say "cited by code" on an entry without evidence; it never supports an entry.
  let codeCitations: { id: string; anchor?: string }[] = [];
  try {
    codeCitations = (await scanLiveCitations(repo, baseline.artifacts)).records.map((r) => ({
      id: r.id,
      ...(r.anchor !== undefined ? { anchor: r.anchor } : {}),
    }));
  } catch {
    // The note is informational; a consumer scan failure must not hide the coverage.
  }

  const report = computeEvidenceCoverage({
    artifacts: baseline.artifacts,
    documents,
    statuses,
    scope,
    modelRevision,
    codeCitations,
  });
  let output: string;
  if (options.format === 'json') output = coverageJson(report, contract);
  else if (options.format === 'markdown') output = renderCoverageMarkdown(report).trimEnd();
  else if (options.format === 'html')
    output = renderCoverageHtml(report, { explorerUrl }).trimEnd() + '\n';
  else output = renderCoverageText(report);

  if (options.output) {
    const target = resolve(io.cwd, options.output);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, output.endsWith('\n') ? output : `${output}\n`, 'utf8');
    io.out(`Coverage view (${options.format}) written to ${options.output}`);
  } else io.out(output);

  for (const diagnostic of report.diagnostics) io.err(formatDiagnosticLine(diagnostic));
  return report.diagnostics.length ? exitCodes.validationErrors : exitCodes.success;
}
