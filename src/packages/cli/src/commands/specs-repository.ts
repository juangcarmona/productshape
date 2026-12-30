import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import {
  checkSpecs,
  contentDigestBytes,
  currentRecord,
  divideSpecDocument,
  gitMergeBase,
  gitShow,
  isSidecarPath,
  isNotFound,
  mapInOrder,
  parseConfig,
  parseSpecKinds,
  parseSpecList,
  parseSpecProgress,
  progressPath,
  readRepositoryFile,
  SPEC_KINDS_PATH,
  SPEC_LIST_PATH,
  specKey,
  type LoadedSpec,
  type ProductRepository,
  type SpecKinds,
  type SpecList,
  type SpecPart,
  type SpecProblem,
  type SpecProgress,
  type SpecUnit,
} from '@prodshape/core';
import { CliError, exitCodes } from '../context.js';
import { SDD_PROVIDERS } from './citations.js';

/** Every spec of the frameworks present in the repository. */
export async function discoverSpecs(repo: ProductRepository): Promise<SpecUnit[]> {
  const units: SpecUnit[] = [];
  for (const provider of Object.values(SDD_PROVIDERS)) {
    if (await provider.detectWorkspace(repo.root)) {
      units.push(...(await provider.enumerateSpecs(repo.root)));
    }
  }
  return units;
}

export async function loadSpecs(repo: ProductRepository, units: SpecUnit[]): Promise<LoadedSpec[]> {
  return mapInOrder(units, async (unit) => ({
    unit,
    contents: Object.fromEntries(
      await Promise.all(
        unit.documents.map(
          async (path) =>
            [path, await readFile(join(repo.root, ...path.split('/')), 'utf8')] as const,
        ),
      ),
    ),
  }));
}

/** Read one of the records under `.product/`; an invalid one is a refusal, never an empty one. */
async function readRecord<T>(
  repo: ProductRepository,
  path: string,
  empty: T,
  parse: (content: string, path: string) => T,
): Promise<T> {
  const content = await readRepositoryFile(repo.root, path, 'the specs command');
  if (content === undefined) return empty;
  try {
    return parse(content, path);
  } catch (error) {
    throw new CliError((error as Error).message, exitCodes.validationErrors);
  }
}

export const readSpecList = (repo: ProductRepository): Promise<SpecList> =>
  readRecord(repo, SPEC_LIST_PATH, {}, parseSpecList);
export const readSpecKinds = (repo: ProductRepository): Promise<SpecKinds> =>
  readRecord(repo, SPEC_KINDS_PATH, {}, parseSpecKinds);
export const readProgress = (repo: ProductRepository, unit: SpecUnit): Promise<SpecProgress> =>
  readRecord(repo, progressPath(unit), {}, parseSpecProgress);

/**
 * Every file that belongs to a spec. A spec can be nested in the directory of another, and those
 * files are not its own.
 */
export async function specFiles(
  repo: ProductRepository,
  unit: SpecUnit,
  units: SpecUnit[],
): Promise<string[]> {
  if (unit.documents.length === 1 && unit.documents[0] === unit.path) return [unit.path];
  const nested = units.filter((other) => other.path.startsWith(`${unit.path}/`));
  const entries = await readdir(join(repo.root, ...unit.path.split('/')), {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(repo.root, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter(
      (path) => !nested.some((other) => path === other.path || path.startsWith(`${other.path}/`)),
    )
    .sort();
}

/** The parts of a spec. A file that is not Markdown, such as an API contract, is one part. */
export async function specParts(
  repo: ProductRepository,
  { unit, contents }: LoadedSpec,
  units: SpecUnit[],
): Promise<SpecPart[]> {
  const read = SDD_PROVIDERS[unit.framework]!.readSpecLine;
  const parts = Object.entries(contents).flatMap(([path, content]) =>
    divideSpecDocument(unit, path, content, read),
  );
  for (const path of await specFiles(repo, unit, units)) {
    const name = path.slice(path.lastIndexOf('/') + 1);
    if (path in contents || name.startsWith('.') || isSidecarPath(name)) continue;
    parts.push({
      id: `${path.slice(unit.path.length + 1)}#T`,
      document: path,
      line: 1,
      title: 'Whole file',
      text: `(see ${path})`,
      digest: contentDigestBytes(await readFile(join(repo.root, ...path.split('/')))),
    });
  }
  return parts;
}

/** Find one spec by its name, with or without the framework. */
export function findSpec(units: SpecUnit[], name: string): SpecUnit {
  const matches = units.filter((unit) => specKey(unit) === name || unit.name === name);
  if (matches.length === 1) return matches[0]!;
  if (matches.length > 1) {
    throw new CliError(
      `'${name}' is the name of more than one spec: ${matches.map(specKey).join(', ')}`,
      exitCodes.invalidInvocation,
    );
  }
  const close = units.map(specKey).filter((key) => key.includes(name));
  throw new CliError(
    `No spec named '${name}'${close.length > 0 ? `; similar: ${close.slice(0, 5).join(', ')}` : ''}. List them with: prodshape specs status --all`,
    exitCodes.invalidInvocation,
  );
}

/** The parts of a spec that have no place yet. */
export const pendingParts = (parts: SpecPart[], progress: SpecProgress): SpecPart[] =>
  parts.filter((part) => currentRecord(part, progress) === undefined);

/**
 * The list on the target branch, at the commit where this branch separated from it. Without a
 * list there, the list is empty when the mode was already on and unknown when this change is the
 * one that turns it on.
 */
async function baseList(repo: ProductRepository, base: string): Promise<SpecList | undefined> {
  const commit = await gitMergeBase(repo.root, base);
  if (!commit) {
    throw new CliError(
      `Cannot find where this branch separated from '${base}'. In CI, fetch the full history (fetch-depth: 0).`,
      exitCodes.invalidInvocation,
    );
  }
  const content = await gitShow(repo.root, commit, SPEC_LIST_PATH);
  if (content !== undefined) {
    try {
      return parseSpecList(content, `${SPEC_LIST_PATH} at ${base}`);
    } catch (error) {
      throw new CliError((error as Error).message, exitCodes.validationErrors);
    }
  }
  const config = await gitShow(repo.root, commit, '.product/config.yaml');
  const wasOn =
    config !== undefined &&
    parseConfig(config, '.product/config.yaml').config.prodshape.specs['single-source'] === true;
  return wasOn ? {} : undefined;
}

export async function checkRepositorySpecs(
  repo: ProductRepository,
  base?: string,
): Promise<{ problems: SpecProblem[]; listed: number }> {
  const specs = await loadSpecs(repo, await discoverSpecs(repo));
  const list = await readSpecList(repo);
  const before = base === undefined ? undefined : await baseList(repo, base);
  return { problems: checkSpecs(specs, list, before), listed: Object.keys(list).length };
}

/** What `doctor` and `integration update` say while the repository has not decided. */
export async function specNotice(repo: ProductRepository): Promise<string[]> {
  if (repo.config.prodshape.specs['single-source'] !== undefined) return [];
  let kept: number;
  try {
    kept = (await discoverSpecs(repo)).filter((unit) => unit.state !== 'unfinished').length;
  } catch (error) {
    // A notice never changes the outcome of the command that shows it.
    if (isNotFound(error)) return [];
    return [`could not be read (${error instanceof Error ? error.message : String(error)})`];
  }
  if (kept === 0) return [];
  return [
    `this repository keeps ${kept} spec(s) that describe behaviour beside the product model, and they can disagree with it. See them with: prodshape specs status. To keep them without this notice, set extensions.prodshape.specs.single-source to false (all your tools need ProductShape 0.32 or later)`,
  ];
}
