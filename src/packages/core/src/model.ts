import { readFile } from 'node:fs/promises';
import { mapInOrder } from './map-in-order.js';
import { relative, sep } from 'node:path';
import fg from 'fast-glob';
import { isMarkdownDocumentType } from './artifact.js';
import { checkRequiredBodySections } from './body-sections.js';
import { contentDigestBytes } from './digest.js';
import type { Diagnostic } from './diagnostics.js';
import { parseArtifactDocument } from './parse.js';
import type { SchemaRegistry } from './schema-registry.js';
import type { SerializationVersion, SpecVersion } from './contract.js';

export interface LoadedArtifact {
  serializationVersion?: SerializationVersion;
  specVersion?: SpecVersion;
  documentDiagnostics?: Diagnostic[];
  /** Repository-relative path, POSIX separators. */
  file: string;
  absolutePath: string;
  frontmatter: Record<string, unknown>;
  body: string;
  digest: string;
  id?: string;
  type?: string;
  title?: string;
  status?: string;
}

export interface LoadedModel {
  artifacts: LoadedArtifact[];
  /** Per-document diagnostics (parsing, schema, body sections). */
  diagnostics: Diagnostic[];
}

export function toPosixRelative(repoRoot: string, absolutePath: string): string {
  return relative(repoRoot, absolutePath).split(sep).join('/');
}

/** Discover artifact files under a model directory: every .md except index.md at the root. */
export async function discoverModelFiles(modelDir: string): Promise<string[]> {
  const entries = await fg('**/*.md', {
    cwd: modelDir,
    ignore: ['index.md'],
    absolute: true,
    dot: false,
  });
  return entries.map((e) => e.split('/').join(sep)).sort();
}

/** Load one artifact document from disk: parse, schema-validate, check body sections. */
export async function loadArtifactFile(
  absolutePath: string,
  repoRoot: string,
  registry: SchemaRegistry,
): Promise<{ artifact?: LoadedArtifact; diagnostics: Diagnostic[] }> {
  const file = toPosixRelative(repoRoot, absolutePath);
  // The digest is taken from the bytes, not from `content`: decoding first would hash U+FFFD in
  // place of any invalid UTF-8 sequence (spec issue #32).
  const bytes = await readFile(absolutePath);
  const content = bytes.toString('utf8');
  const parsed = parseArtifactDocument(content, file);
  if (!parsed.artifact) return { diagnostics: parsed.diagnostics };

  const { frontmatter, body } = parsed.artifact;
  const type = typeof frontmatter.type === 'string' ? frontmatter.type : '';
  const id = typeof frontmatter.id === 'string' ? frontmatter.id : undefined;

  const diagnostics = [
    ...(isMarkdownDocumentType(type) && registry.has(type)
      ? registry.validate(type, frontmatter, file)
      : [
          {
            severity: 'error' as const,
            code: 'PRODUCT003',
            file,
            artifact: id,
            field: 'type',
            message: `Unknown artifact type '${type}'`,
          },
        ]),
    ...(isMarkdownDocumentType(type) && registry.has(type)
      ? checkRequiredBodySections(type, body, file, id)
      : []),
  ];

  const artifact: LoadedArtifact = {
    serializationVersion: registry.version,
    specVersion: registry.specVersion,
    documentDiagnostics: diagnostics,
    file,
    absolutePath,
    frontmatter,
    body,
    digest: contentDigestBytes(bytes),
    id,
    type: type || undefined,
    title: typeof frontmatter.title === 'string' ? frontmatter.title : undefined,
    status: typeof frontmatter.status === 'string' ? frontmatter.status : undefined,
  };
  return { artifact, diagnostics };
}

/** Load the baseline model from a model directory. */
export async function loadModel(
  modelDir: string,
  repoRoot: string,
  registry: SchemaRegistry,
): Promise<LoadedModel> {
  const files = await discoverModelFiles(modelDir);
  const artifacts: LoadedArtifact[] = [];
  const diagnostics: Diagnostic[] = [];
  const results = await mapInOrder(files, (file) => loadArtifactFile(file, repoRoot, registry));
  for (const result of results) {
    diagnostics.push(...result.diagnostics);
    if (result.artifact) artifacts.push(result.artifact);
  }
  return { artifacts, diagnostics };
}
