import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  contentDigestBytes,
  emitCitation,
  recordInSidecar,
  sidecarPathFor,
  readRepositoryFile,
  toRepositoryRelative,
  isRepositoryRelativePath,
  validateBaseline,
  writeRepositoryFile,
  type CiteOptions,
} from '@prodshape/core';
import { CliError, exitCodes, resolveRepository, type CliIo } from '../context.js';

export interface CiteCommandOptions {
  id: string;
  digest?: string;
  anchor?: string;
  form: 'payload' | 'inline' | 'marker-block' | 'sidecar-ledger';
  file?: string;
  /** Record the citation in the sidecar of this file instead of printing it. */
  to?: string;
  dryRun?: boolean;
}

/**
 * `prodshape cite` — emit a citation record in the requested form.
 *
 * The citation record carries the target artifact `id`, a content `digest`, and an optional
 * scenario `anchor`. When `--file` is given, the digest is computed from that file; otherwise
 * `--digest` must be supplied.
 */
export async function runCite(io: CliIo, options: CiteCommandOptions): Promise<number> {
  if (options.to !== undefined) return runCiteTo(io, options, options.to);
  if (options.dryRun) throw new CliError('--dry-run needs --to', exitCodes.invalidInvocation);
  let digest = options.digest;

  if (!digest) {
    if (!options.file) {
      io.err('error: either --digest or --file must be provided');
      return exitCodes.invalidInvocation;
    }
    digest = contentDigestBytes(await readFile(options.file));
  }

  const citeOptions: CiteOptions = {
    id: options.id,
    digest,
    anchor: options.anchor,
    form: options.form,
  };

  try {
    io.out(emitCitation(citeOptions));
  } catch (error) {
    io.err(`error: ${error instanceof Error ? error.message : String(error)}`);
    return exitCodes.invalidInvocation;
  }
  return exitCodes.success;
}

/**
 * `prodshape cite --id <ID> --to <file>`: record the citation in `<stem>.citations.yml` beside a
 * code or test file, at the digest the artifact has now. Nobody copies a digest by hand, and the
 * source file is not touched.
 */
async function runCiteTo(io: CliIo, options: CiteCommandOptions, to: string): Promise<number> {
  if (options.digest || options.file)
    throw new CliError(
      '--to reads the digest from the model; do not give --digest or --file',
      exitCodes.invalidInvocation,
    );
  const repo = await resolveRepository(io);
  const target = resolve(io.cwd, to);
  const file = toRepositoryRelative(repo.root, target);
  if (!isRepositoryRelativePath(file))
    throw new CliError(`'${to}' is outside the repository`, exitCodes.invalidInvocation);
  if (file.startsWith(`${repo.config.product.root}/`))
    throw new CliError(
      'The product definition does not cite itself; name a code or test file',
      exitCodes.invalidInvocation,
    );
  if (/\.(md|ya?ml)$/i.test(file))
    throw new CliError(
      `'${file}' is a document: put the citation in a comment inside it. --to is for code and tests`,
      exitCodes.invalidInvocation,
    );
  if (!(await stat(target).catch(() => undefined))?.isFile())
    throw new CliError(`File not found: '${to}'`, exitCodes.invalidInvocation);

  const { artifacts } = await validateBaseline(repo);
  const artifact = artifacts.find((a) => a.id === options.id);
  if (!artifact?.digest)
    throw new CliError(`Unknown artifact ID '${options.id}'`, exitCodes.validationErrors);
  const { anchor } = options;
  const entries = artifact.frontmatter.verification;
  if (
    anchor !== undefined &&
    !(Array.isArray(entries) && entries.some((e) => (e as { id?: unknown }).id === anchor))
  )
    throw new CliError(
      `'${options.id}' has no verification scenario '${anchor}'`,
      exitCodes.validationErrors,
    );

  const name = toRepositoryRelative(repo.root, sidecarPathFor(target));
  const before = await readRepositoryFile(repo.root, name, '--to');
  let after: string;
  try {
    after = recordInSidecar(before, name, { id: options.id, digest: artifact.digest, anchor });
  } catch (error) {
    throw new CliError(
      `${name}: ${error instanceof Error ? error.message : String(error)}`,
      exitCodes.validationErrors,
    );
  }
  const reference = `${options.id}${anchor ? `#${anchor}` : ''}`;
  if (after === before) io.out(`${name} already cites ${reference} at its current digest`);
  else if (options.dryRun) io.out(`Would write ${name}:\n${after.trimEnd()}`);
  else {
    await writeRepositoryFile(repo.root, name, after, '--to');
    io.out(`${name} cites ${reference} for ${file}`);
  }
  return exitCodes.success;
}
