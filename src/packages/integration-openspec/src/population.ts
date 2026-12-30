/**
 * OpenSpec consumer-document enumeration: the OpenSpec implementation of the framework-neutral
 * SDD integration-provider contract defined in @prodshape/core.
 *
 * Everything OpenSpec-specific about verification lives here — the `openspec/` layout, the
 * changes/archive lifecycle split, the artifact-file conventions, and the `openspec` CLI — so
 * the core package stays SDD-framework blind. The provider only enumerates the expected current
 * consumer-document population; scope classification and citation verification are core
 * responsibilities that operate on the enumeration.
 */
import { readFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import fg from 'fast-glob';
import { codes, compareCodePoints, isNotFound } from '@prodshape/core';
import { parse } from 'yaml';
import type {
  ConsumerDocument,
  ConsumerDocumentEnumeration,
  Diagnostic,
  EnumerateConsumerDocumentsOptions,
  SddIntegrationProvider,
  SpecLineReader,
  SpecUnit,
} from '@prodshape/core';
import {
  OPENSPEC_PRODUCT_CHANGE_SCHEMA_NAME,
  OPENSPEC_PRODUCT_RECOVERY_SCHEMA_NAME,
} from './product-change-schema.js';
import { runCommand } from './process.js';
import { envWithLocalBin, isOpenSpecWorkspace, pathExists } from './workspace.js';

/**
 * The artifact files that make up an OpenSpec change, relative to the change directory.
 * `specs/` is a directory containing one or more `<capability>/spec.md` files.
 */
const CHANGE_ARTIFACT_FILES: Array<{ file: string; kind: string }> = [
  { file: 'proposal.md', kind: 'proposal' },
  { file: 'design.md', kind: 'design' },
  { file: 'tasks.md', kind: 'tasks' },
];

/** Run `openspec` with the given args at the repository root, returning stdout. */
async function runOpenSpec(
  repoRoot: string,
  args: string[],
): Promise<{ stdout: string; stderr: string }> {
  return runCommand('openspec', args, {
    cwd: repoRoot,
    env: envWithLocalBin(repoRoot),
    maxBuffer: 10 * 1024 * 1024,
  });
}

/** Parsed entry from `openspec list --json`. */
interface OpenSpecListEntry {
  name: string;
}

/**
 * Call `openspec list --json` and return the change names. Returns `null` when the CLI is
 * unavailable or the output is unparseable, so the caller can fall back to filesystem scanning.
 */
async function openspecListChanges(repoRoot: string): Promise<string[] | null> {
  try {
    const { stdout } = await runOpenSpec(repoRoot, ['list', '--json']);
    const parsed = JSON.parse(stdout) as { changes?: OpenSpecListEntry[] };
    if (!Array.isArray(parsed.changes)) return null;
    return parsed.changes.map((c) => c.name).filter((n): n is string => typeof n === 'string');
  } catch {
    return null;
  }
}

/** Check whether `openspec` is runnable (PATH or node_modules/.bin) with a parseable version. */
export async function isOpenSpecCliAvailable(repoRoot?: string): Promise<boolean> {
  try {
    const { stdout } = await runCommand('openspec', ['--version'], {
      ...(repoRoot ? { cwd: repoRoot, env: envWithLocalBin(repoRoot) } : {}),
    });
    return /\d+\.\d+\.\d+/.test(stdout);
  } catch {
    return false;
  }
}

/** Discover all `.md` files under a directory, returning absolute paths sorted. */
async function discoverMarkdownFiles(dir: string): Promise<string[]> {
  const entries = await fg('**/*.md', {
    cwd: dir,
    absolute: true,
    dot: false,
    ignore: ['**/node_modules/**'],
  });
  return entries.map((e) => e.split('/').join(sep)).sort();
}

/** Build a {@link ConsumerDocument} from an absolute path. */
function buildConsumerDocument(
  absolutePath: string,
  repoRoot: string,
  opts: { change?: string; archived: boolean; artifactKind?: string },
): ConsumerDocument {
  return {
    path: relative(repoRoot, absolutePath).split(sep).join('/'),
    absolutePath,
    change: opts.change,
    archived: opts.archived,
    artifactKind: opts.artifactKind,
  };
}

/** Discover artifact files for a single change directory. */
async function discoverChangeDocuments(
  changeDir: string,
  repoRoot: string,
  change: string,
  archived: boolean,
): Promise<ConsumerDocument[]> {
  const docs: ConsumerDocument[] = [];

  for (const { file, kind } of CHANGE_ARTIFACT_FILES) {
    const absolutePath = join(changeDir, file);
    try {
      await readFile(absolutePath);
      docs.push(
        buildConsumerDocument(absolutePath, repoRoot, { change, archived, artifactKind: kind }),
      );
    } catch {
      // File doesn't exist; skip.
    }
  }

  const specsDir = join(changeDir, 'specs');
  try {
    const specFiles = await discoverMarkdownFiles(specsDir);
    for (const absolutePath of specFiles) {
      docs.push(
        buildConsumerDocument(absolutePath, repoRoot, { change, archived, artifactKind: 'specs' }),
      );
    }
  } catch {
    // No specs/ directory; skip.
  }

  return docs;
}

/** Discover all `.md` files under `openspec/specs/` (the current specs, not changes). */
async function discoverSpecDocuments(
  specsDir: string,
  repoRoot: string,
): Promise<ConsumerDocument[]> {
  const docs: ConsumerDocument[] = [];
  try {
    const specFiles = await discoverMarkdownFiles(specsDir);
    for (const absolutePath of specFiles) {
      docs.push(
        buildConsumerDocument(absolutePath, repoRoot, { archived: false, artifactKind: 'spec' }),
      );
    }
  } catch {
    // No specs/ directory; skip.
  }
  return docs;
}

/** Discover archived change directories under `openspec/changes/archive/`. */
async function discoverArchivedChanges(archiveDir: string): Promise<string[]> {
  try {
    const entries = await readdir(archiveDir, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

/**
 * Enumerate the consumer-document population of an OpenSpec workspace.
 *
 * Uses `openspec list --json` to determine the current (non-archived) changes. The OpenSpec CLI
 * excludes `openspec/changes/archive/` from `list`, so the default population is current-only.
 * When `includeArchived` is true, archived changes under `openspec/changes/archive/` are also
 * scanned via the filesystem (the CLI cannot address archived changes by name).
 *
 * For each change, the artifact files are resolved by filesystem convention: `proposal.md`,
 * `specs/` (one or more spec files), `design.md`, `tasks.md`. The `openspec show --json` output
 * does not include artifact paths, so convention-based resolution is the stable contract.
 *
 * For `openspec/specs/` (the current specs, not changes), all `.md` files are discovered.
 *
 * If the OpenSpec CLI is not runnable, enumeration falls back to filesystem scanning of
 * `openspec/changes/` (excluding `archive/` unless `includeArchived`) and reports PRODUCT069:
 * the population then rests on layout convention alone, which the gate must surface rather than
 * silently trust.
 */
export async function enumerateOpenSpecDocuments(
  repoRoot: string,
  options?: EnumerateConsumerDocumentsOptions,
): Promise<ConsumerDocumentEnumeration> {
  const includeArchived = options?.includeArchived ?? false;
  const root = join(repoRoot, 'openspec');
  const changesDir = join(root, 'changes');
  const archiveDir = join(changesDir, 'archive');
  const specsDir = join(root, 'specs');

  const documents: ConsumerDocument[] = [];
  const diagnostics: Diagnostic[] = [];

  // A workspace with no `openspec/changes/` directory at all (specs only) has zero changes by
  // construction: nothing to discover, no CLI needed, and no PRODUCT069 — older OpenSpec CLIs
  // (1.3.x) even reject `list` outright in such a workspace. Otherwise prefer
  // `openspec list --json` and fall back to filesystem scanning.
  let currentChangeNames: string[] | null = (await pathExists(changesDir))
    ? await openspecListChanges(repoRoot)
    : [];

  if (currentChangeNames === null) {
    diagnostics.push({
      severity: 'error',
      code: codes.openSpecCliMissing,
      message: `OpenSpec CLI not available; the document population was enumerated by filesystem convention instead of 'openspec list'. Install with 'npm install -g @fission-ai/openspec@1' for authoritative population discovery.`,
      file: 'openspec/',
    });
    // archive/ is excluded here: archived changes are enumerated separately below.
    try {
      const entries = await readdir(changesDir, { withFileTypes: true });
      currentChangeNames = entries
        .filter((e) => e.isDirectory() && e.name !== 'archive')
        .map((e) => e.name)
        .sort();
    } catch {
      currentChangeNames = [];
    }
  }

  if (options?.change) {
    const wanted = options.change;
    if (currentChangeNames.includes(wanted)) {
      currentChangeNames = [wanted];
    } else {
      // The requested change isn't in the current list. Check the archive below if asked.
      currentChangeNames = [];
    }
  }

  for (const name of currentChangeNames) {
    const changeDir = join(changesDir, name);
    documents.push(...(await discoverChangeDocuments(changeDir, repoRoot, name, false)));
  }

  if (includeArchived) {
    const archivedNames = await discoverArchivedChanges(archiveDir);
    for (const name of archivedNames) {
      // If a specific change was requested and it wasn't current, check the archive.
      if (options?.change && name !== options.change) continue;
      const changeDir = join(archiveDir, name);
      documents.push(...(await discoverChangeDocuments(changeDir, repoRoot, name, true)));
    }
  }

  documents.push(...(await discoverSpecDocuments(specsDir, repoRoot)));

  return {
    documents,
    root: 'openspec',
    includeArchived,
    diagnostics,
  };
}

/** The schema a change is pinned to, or undefined when its metadata does not say. */
async function changeSchema(changeDir: string): Promise<string | undefined> {
  try {
    const data = parse(await readFile(join(changeDir, '.openspec.yaml'), 'utf8')) as unknown;
    return (data as { schema?: string } | null)?.schema;
  } catch {
    return undefined;
  }
}

/** Whether a task list has tasks and none is open. */
async function allTasksDone(tasksFile: string): Promise<boolean> {
  let content: string;
  try {
    content = await readFile(tasksFile, 'utf8');
  } catch (error) {
    if (isNotFound(error)) return false;
    throw error;
  }
  const boxes = [...content.matchAll(/^\s*(?:[-*+]|\d+\.)\s+\[([ xX])\]/gm)];
  return boxes.length > 0 && boxes.every((box) => box[1] !== ' ');
}

/**
 * The specs of an OpenSpec workspace, read from its files alone so the check needs no OpenSpec
 * CLI. Every Markdown document under `openspec/specs/` belongs to a permanent spec, whatever its
 * file name: a guardrail that only looked for `spec.md` would miss a spec under another name. A
 * delivery change is a spec too, named `changes/<name>`. Changes that host a Product Change or a
 * recovery, and archived changes, are not.
 */
export async function enumerateOpenSpecSpecs(repoRoot: string): Promise<SpecUnit[]> {
  const relativePath = (path: string): string => relative(repoRoot, path).split(sep).join('/');
  const units: SpecUnit[] = [];

  const byName = new Map<string, SpecUnit>();
  for (const file of await discoverMarkdownFiles(join(repoRoot, 'openspec', 'specs'))) {
    const path = relativePath(file);
    const inSpecs = path.slice('openspec/specs/'.length);
    const slash = inSpecs.lastIndexOf('/');
    // A document directly under specs/ is a spec of its own, named after the file.
    const name = slash === -1 ? inSpecs.replace(/\.md$/, '') : inSpecs.slice(0, slash);
    const unitPath = slash === -1 ? path : `openspec/specs/${name}`;
    const key = slash === -1 ? path : name;
    const unit = byName.get(key) ?? {
      framework: 'openspec',
      name: slash === -1 ? `${name}.md` : name,
      path: unitPath,
      documents: [],
      state: 'permanent' as const,
    };
    unit.documents.push(path);
    byName.set(key, unit);
  }
  units.push(...byName.values());

  const changesDir = join(repoRoot, 'openspec', 'changes');
  const entries = await readdir(changesDir, { withFileTypes: true }).catch((error: unknown) => {
    if (isNotFound(error)) return [];
    throw error;
  });
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name === 'archive') continue;
    const dir = join(changesDir, entry.name);
    const schema = await changeSchema(dir);
    if (
      schema === OPENSPEC_PRODUCT_CHANGE_SCHEMA_NAME ||
      schema === OPENSPEC_PRODUCT_RECOVERY_SCHEMA_NAME
    ) {
      continue;
    }
    const documents = (await discoverMarkdownFiles(dir)).map(relativePath);
    if (documents.length === 0) continue;
    units.push({
      framework: 'openspec',
      name: `changes/${entry.name}`,
      path: `openspec/changes/${entry.name}`,
      documents,
      state: (await allTasksDone(join(dir, 'tasks.md'))) ? 'finished' : 'unfinished',
    });
  }
  return units.sort((a, b) => compareCodePoints(a.name, b.name));
}

/** `### Requirement:` and `#### Scenario:`; any other heading of that level leaves both. */
export const readOpenSpecLine: SpecLineReader = (line) => {
  const heading = /^(#{1,4})\s+(.+?)\s*$/.exec(line);
  if (!heading) return undefined;
  const title = heading[2]!;
  const requirement = /^Requirement:\s*(.*)$/i.exec(title);
  if (heading[1] === '###' && requirement) {
    return { kind: 'requirement', title: requirement[1]! };
  }
  const scenario = /^Scenario:\s*(.*)$/i.exec(title);
  if (heading[1] === '####') {
    return scenario ? { kind: 'scenario', title: scenario[1]! } : undefined;
  }
  return { kind: 'text' };
};

/** The integration version, read once from this package's own manifest. */
const integrationVersion = (
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    version: string;
  }
).version;

/**
 * The OpenSpec implementation of the SDD integration-provider contract.
 * `prodshape citations verify --provider openspec` verifies the population this enumerates.
 */
export const openSpecProvider: SddIntegrationProvider = {
  name: 'openspec',
  version: integrationVersion,
  detectWorkspace: isOpenSpecWorkspace,
  enumerateDocuments: enumerateOpenSpecDocuments,
  enumerateSpecs: enumerateOpenSpecSpecs,
  readSpecLine: readOpenSpecLine,
};
