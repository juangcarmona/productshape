import { access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  findRepositoryRoot,
  openRepository,
  stableJson,
  type AffectedCitation,
  type ProductRepository,
  type SerializationVersion,
  type SpecVersion,
  isEntryCitation,
} from '@prodshape/core';

/** Documented exit codes (docs/specification/validation.md). */
export const exitCodes = {
  success: 0,
  validationErrors: 1,
  invalidInvocation: 2,
  internalFailure: 3,
} as const;

/** An error whose exit code is part of the CLI contract. */
export class CliError extends Error {
  constructor(
    message: string,
    readonly exitCode: number,
  ) {
    super(message);
  }
}

export interface CliIo {
  serializationVersion?: SerializationVersion;
  /** Explicit `--spec-version`; absent means the serialization's default specification version. */
  specVersion?: SpecVersion;
  currentEvidence?: string[];
  cwd: string;
  out: (line: string) => void;
  err: (line: string) => void;
  /**
   * Ask the user a question and resolve their answer. Wired only when the process is attached to
   * an interactive terminal; absent in scripts, CI and tests, where commands must never prompt.
   */
  prompt?: (question: string) => Promise<string>;
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve the repository from the working directory or fail with exit code 2.
 *
 * An explicit root (`--root <dir>`) replaces upward discovery entirely, but the directory must
 * carry the same markers discovery looks for: without the check a typo would open an empty
 * repository and validate zero artifacts with zero errors, which reads as a pass.
 */
export async function resolveRepository(
  io: CliIo,
  explicitRoot?: string,
  format?: 'text' | 'json' | 'markdown' | 'summary' | 'mermaid' | 'html',
): Promise<ProductRepository> {
  let root: string | undefined;
  if (explicitRoot === undefined) {
    root = await findRepositoryRoot(io.cwd);
    if (!root) {
      throw new CliError(
        'No product repository found: expected .product/config.yaml upward from the working directory, or an enclosing git repository for defaults',
        exitCodes.invalidInvocation,
      );
    }
  } else {
    const candidate = resolve(io.cwd, explicitRoot);
    const marked =
      (await exists(join(candidate, '.product', 'config.yaml'))) ||
      (await exists(join(candidate, 'docs', 'product')));
    if (!marked) {
      throw new CliError(
        `No product repository at '${explicitRoot}': expected .product/config.yaml or docs/product in that directory`,
        exitCodes.invalidInvocation,
      );
    }
    root = candidate;
  }
  const repo = await openRepository(root, io.serializationVersion, io.specVersion);
  if (repo.configDiagnostics.some((d) => d.severity === 'error')) {
    // The configuration contract promises the diagnostic in machine-readable JSON too, so a JSON
    // invocation gets the envelope on stdout before the invalid-invocation exit.
    if (format === 'json') {
      io.out(
        stableJson({
          schema: 'product-definition-as-code/diagnostics/v1alpha1',
          diagnostics: repo.configDiagnostics,
          summary: {
            errors: repo.configDiagnostics.filter((d) => d.severity === 'error').length,
            warnings: repo.configDiagnostics.filter((d) => d.severity === 'warning').length,
          },
        }).trimEnd(),
      );
    }
    for (const diagnostic of repo.configDiagnostics) {
      io.err(formatDiagnosticLine(diagnostic));
    }
    throw new CliError('Invalid configuration', exitCodes.invalidInvocation);
  }
  return repo;
}

export function formatDiagnosticLine(diagnostic: {
  severity: string;
  code: string;
  message: string;
  file: string;
  artifact?: string;
  change?: string;
  field?: string;
  target?: string;
  line?: number;
  entry?: number;
}): string {
  const point =
    diagnostic.line !== undefined
      ? `${diagnostic.file}:${diagnostic.line}`
      : diagnostic.entry !== undefined
        ? `${diagnostic.file} entry ${diagnostic.entry}`
        : diagnostic.file;
  const subject = diagnostic.artifact ?? diagnostic.change;
  const location = subject ? `${point} [${subject}]` : point;
  const relation =
    diagnostic.field || diagnostic.target
      ? ` (${[diagnostic.field, diagnostic.target].filter(Boolean).join(' -> ')})`
      : '';
  return `${diagnostic.severity} ${diagnostic.code} ${location}: ${diagnostic.message}${relation}`;
}

function citationLocation(citation: AffectedCitation['citation']): string {
  return isEntryCitation(citation)
    ? `${citation.source} entry ${citation.line}`
    : `${citation.source}:${citation.line}`;
}

/** The RFC 0048 report: the count, then one line per citation with its prospective status. */
export function formatAffectedCitations(affected: AffectedCitation[]): string[] {
  return [
    `Affected citations: ${affected.length}`,
    ...affected.map(({ citation, prospectiveStatus }) => {
      const anchor = citation.anchor ? `#${citation.anchor}` : '';
      return `  ${citationLocation(citation)}\t${citation.id}${anchor}\t${prospectiveStatus}`;
    }),
  ];
}
