import { readFile } from 'node:fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { parseAllDocuments } from 'yaml';
import { configSchema } from './config-schema.js';
import type { SerializationVersion } from './contract.js';
import type { Diagnostic } from './diagnostics.js';
import { compareCodePoints } from './diagnostics.js';
import { appendPointerToken } from './json-pointer.js';
import { isNotFound, isRepositoryRelativePath } from './repo-path.js';
import { collectForbiddenYamlFeatures } from './yaml-strict.js';
import type { YamlFeatureViolation } from './yaml-strict.js';

/**
 * ProductShape's own settings, carried under `extensions.prodshape` in `.product/config.yaml`.
 * The kernel treats everything below `extensions` as opaque; this namespace is the one this
 * implementation owns, and none of it may change the meaning, severity or emission of a
 * normative diagnostic.
 */
export interface ProdshapeSettings {
  generated: {
    /**
     * Where regenerable output is written. A writable root: it carries the same normalized
     * repository-relative contract the kernel states for `product-root`, and a value that would
     * resolve outside the repository is refused as invalid configuration.
     */
    root: string;
    commit: boolean;
  };
  integrations: {
    ai: string[];
    /**
     * Emit `/ps:<name>` shorthand aliases alongside the canonical `/product:<name>` commands.
     * Off by default: for a single-assistant repository the aliases double the prompt namespace
     * without adding a capability.
     *
     * A persisted setting rather than only an `init` flag, because `integration update`
     * re-renders from configuration and would otherwise undo the choice.
     */
    'shorthand-commands': boolean;
  };
  citations: {
    /**
     * Directories `citations verify` and `drift` scan when no target is given.
     *
     * Configurable because where consumer documents live is a repository's decision, not the
     * kernel's: an OpenSpec repository keeps them under `openspec/`, another keeps them under
     * `specs/`, and a hardcoded default silently verifies nothing in the second case. The default
     * stays `openspec` so existing repositories are unaffected.
     *
     * Deliberately NOT a writable root, and deliberately not held to the containment contract
     * `generated.root` carries. A consumer root is a read-only scan target: the product opens the
     * documents under it, reports on their citations, and never writes, renames or deletes there.
     * Consumer documents legitimately live outside the product repository — a sibling checkout, a
     * mounted specification tree — and an explicit scan target on the command line has always
     * accepted such a path, so refusing the configured form would make configuration weaker than
     * the flag it replaces. The safety property this rests on is that no code path turns a
     * consumer root into a mutation; that is what the contract test over these two roots states.
     */
    'consumer-roots': string[];
  };
  /**
   * Inputs of `evidence coverage`. Both are read-only: the command opens the listed documents and
   * never writes beside them. Explicit evidence paths on the command line replace `paths`; the
   * documents are always named, never discovered, because Verification Evidence forbids scanning
   * arbitrary JSON as evidence.
   */
  evidence: {
    /** Evidence documents to read, resolved from the configuration root. */
    paths: string[];
    /** Base URL of a published Product Explorer, for the artifact links on the coverage page. */
    'explorer-url'?: string;
  };
  specs: {
    /**
     * Whether the product model is the only permanent description of behaviour. Absent means
     * the team has not decided: commands mention the permanent specs and enforce nothing.
     */
    'single-source'?: boolean;
  };
}

/**
 * The resolved repository configuration: the kernel contract (spec/configuration.md) plus this
 * implementation's `extensions.prodshape` namespace with defaults applied.
 *
 * `product` is a derived view, not configuration: the kernel configures `product-root` only, and
 * the repository layout fixes `model/` and `changes/` beneath it.
 */
export interface ProductConfig {
  version: SerializationVersion;
  'product-root': string;
  validation: {
    'warnings-as-errors': boolean;
  };
  /** Resolved `extensions.prodshape` settings. Namespaces this implementation does not own are ignored. */
  prodshape: ProdshapeSettings;
  /** Derived layout under `product-root`. */
  product: {
    root: string;
    model: string;
    changes: string;
  };
}

export const configVersion = 'v1alpha1';

function defaultProdshapeSettings(): ProdshapeSettings {
  return {
    generated: {
      root: '.product/generated',
      commit: false,
    },
    integrations: {
      ai: [],
      'shorthand-commands': false,
    },
    citations: {
      'consumer-roots': ['openspec'],
    },
    evidence: {
      paths: [],
    },
    specs: {},
  };
}

function withDerived(config: Omit<ProductConfig, 'product'>): ProductConfig {
  const root = config['product-root'];
  return { ...config, product: { root, model: `${root}/model`, changes: `${root}/changes` } };
}

export function defaultConfig(): ProductConfig {
  return withDerived({
    version: 'v1alpha1',
    'product-root': 'docs/product',
    validation: { 'warnings-as-errors': false },
    prodshape: defaultProdshapeSettings(),
  });
}

export interface ConfigResult {
  config: ProductConfig;
  diagnostics: Diagnostic[];
}

/** One contract violation found in the document, located by its JSON Pointer instance path. */
interface Violation {
  /** RFC 6901 JSON Pointer instance path; empty string for the document itself. */
  path: string;
  message: string;
}

const validateKernelSchema = new Ajv2020({ allErrors: true }).compile(configSchema);
const validateKernelSchemaV2 = new Ajv2020({ allErrors: true }).compile({
  ...configSchema,
  $id: 'urn:product-definition-as-code:schema:configuration:v1alpha2',
  properties: { ...configSchema.properties, version: { const: 'v1alpha2' } },
});

/** Convert an ajv error to a violation, naming the offending property like PRODUCT002 does. */
function ajvViolation(error: {
  instancePath: string;
  message?: string;
  params: Record<string, unknown>;
}): Violation {
  // ajv's instancePath is already an escaped JSON Pointer; a missing or additional property is
  // identified as though it were present, so its escaped name is appended.
  const offending =
    typeof error.params.additionalProperty === 'string'
      ? error.params.additionalProperty
      : typeof error.params.missingProperty === 'string'
        ? error.params.missingProperty
        : undefined;
  // `!== undefined`, not truthiness: a property literally named '' still names a location one
  // token below the instance path.
  const path =
    offending !== undefined
      ? appendPointerToken(error.instancePath, offending)
      : error.instancePath;
  return {
    path,
    message: `${error.instancePath || 'configuration'} ${error.message ?? 'is invalid'}${offending !== undefined ? ` ('${offending}')` : ''}`,
  };
}

/** Read this implementation's `extensions.prodshape` namespace, collecting violations. */
function parseProdshapeSettings(raw: unknown, out: Violation[]): ProdshapeSettings {
  const settings = defaultProdshapeSettings();
  const ns = 'extensions.prodshape';
  // Both name the same namespace: the dotted form reads naturally in messages, the pointer
  // locates the field. Derived so they cannot drift apart (the segments are fixed identifiers).
  const nsPointer = `/${ns.replaceAll('.', '/')}`;
  if (raw === undefined) return settings;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    out.push({ path: nsPointer, message: `'${ns}' must be a mapping` });
    return settings;
  }
  const record = raw as Record<string, unknown>;
  const knownKeys = new Set(['generated', 'integrations', 'citations', 'evidence', 'specs']);
  for (const key of Object.keys(record)) {
    if (!knownKeys.has(key)) {
      out.push({ path: appendPointerToken(nsPointer, key), message: `Unknown key '${ns}.${key}'` });
    }
  }

  const section = (name: string): Record<string, unknown> | undefined => {
    const value = record[name];
    if (value === undefined) return undefined;
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      out.push({
        path: appendPointerToken(nsPointer, name),
        message: `'${ns}.${name}' must be a mapping`,
      });
      return undefined;
    }
    return value as Record<string, unknown>;
  };
  const readString = (
    source: Record<string, unknown>,
    name: string,
    key: string,
    assign: (v: string) => void,
  ) => {
    const value = source[key];
    if (value === undefined) return;
    if (typeof value !== 'string' || value.length === 0) {
      out.push({
        path: appendPointerToken(appendPointerToken(nsPointer, name), key),
        message: `'${ns}.${name}.${key}' must be a non-empty string`,
      });
      return;
    }
    assign(value);
  };
  const readBoolean = (
    source: Record<string, unknown>,
    name: string,
    key: string,
    assign: (v: boolean) => void,
  ) => {
    const value = source[key];
    if (value === undefined) return;
    if (typeof value !== 'boolean') {
      out.push({
        path: appendPointerToken(appendPointerToken(nsPointer, name), key),
        message: `'${ns}.${name}.${key}' must be a boolean`,
      });
      return;
    }
    assign(value);
  };

  const generated = section('generated');
  if (generated) {
    readString(generated, 'generated', 'root', (v) => {
      // The generated root is a writable root: the product creates directories and files under it.
      // It therefore carries the same normalized repository-relative contract the kernel states
      // for `product-root`, and an escaping value is refused here, before any command-specific
      // work, rather than after graph generation has already written outside the repository.
      if (!isRepositoryRelativePath(v, { strictCharset: true })) {
        out.push({
          path: appendPointerToken(appendPointerToken(nsPointer, 'generated'), 'root'),
          message: `'${ns}.generated.root' must be a normalized repository-relative POSIX path (no absolute, drive-qualified or backslash paths, no '.' or '..' segments)`,
        });
        return;
      }
      settings.generated.root = v;
    });
    readBoolean(generated, 'generated', 'commit', (v) => (settings.generated.commit = v));
  }

  const integrations = section('integrations');
  if (integrations) {
    const ai = integrations.ai;
    if (ai !== undefined) {
      if (!Array.isArray(ai) || ai.some((entry) => typeof entry !== 'string')) {
        out.push({
          path: appendPointerToken(appendPointerToken(nsPointer, 'integrations'), 'ai'),
          message: `'${ns}.integrations.ai' must be a list of strings`,
        });
      } else {
        settings.integrations.ai = ai as string[];
      }
    }
    readBoolean(
      integrations,
      'integrations',
      'shorthand-commands',
      (v) => (settings.integrations['shorthand-commands'] = v),
    );
  }

  const citations = section('citations');
  if (citations) {
    const roots = citations['consumer-roots'];
    if (roots !== undefined) {
      if (
        !Array.isArray(roots) ||
        roots.some((entry) => typeof entry !== 'string' || entry.length === 0)
      ) {
        out.push({
          path: appendPointerToken(appendPointerToken(nsPointer, 'citations'), 'consumer-roots'),
          message: `'${ns}.citations.consumer-roots' must be a list of non-empty strings`,
        });
      } else if (roots.length === 0) {
        // An empty list would make `citations verify` scan nothing and report success, which is
        // exactly the false green the configuration exists to prevent.
        out.push({
          path: appendPointerToken(appendPointerToken(nsPointer, 'citations'), 'consumer-roots'),
          message: `'${ns}.citations.consumer-roots' must name at least one directory`,
        });
      } else {
        settings.citations['consumer-roots'] = roots as string[];
      }
    }
  }

  const evidence = section('evidence');
  if (evidence) {
    // A misspelt key here would silently select no evidence at all, so unknown keys are refused.
    for (const key of Object.keys(evidence)) {
      if (key !== 'paths' && key !== 'explorer-url') {
        out.push({
          path: appendPointerToken(appendPointerToken(nsPointer, 'evidence'), key),
          message: `Unknown key '${ns}.evidence.${key}'`,
        });
      }
    }
    const paths = evidence.paths;
    if (paths !== undefined) {
      if (
        !Array.isArray(paths) ||
        paths.some((entry) => typeof entry !== 'string' || entry.length === 0)
      ) {
        out.push({
          path: appendPointerToken(appendPointerToken(nsPointer, 'evidence'), 'paths'),
          message: `'${ns}.evidence.paths' must be a list of non-empty strings`,
        });
      } else {
        settings.evidence.paths = paths as string[];
      }
    }
    readString(evidence, 'evidence', 'explorer-url', (v) => {
      try {
        const url = new URL(v);
        if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('scheme');
        settings.evidence['explorer-url'] = v;
      } catch {
        out.push({
          path: appendPointerToken(appendPointerToken(nsPointer, 'evidence'), 'explorer-url'),
          message: `'${ns}.evidence.explorer-url' must be an http or https URL`,
        });
      }
    });
  }

  const specs = section('specs');
  if (specs) {
    // A misspelt key here would silently leave the guardrail off, so unknown keys are refused.
    for (const key of Object.keys(specs)) {
      if (key !== 'single-source') {
        out.push({
          path: appendPointerToken(appendPointerToken(nsPointer, 'specs'), key),
          message: `Unknown key '${ns}.specs.${key}'`,
        });
      }
    }
    readBoolean(specs, 'specs', 'single-source', (v) => (settings.specs['single-source'] = v));
  }

  return settings;
}

/**
 * Parse and validate configuration content against the kernel contract and this implementation's
 * extension namespace.
 *
 * An invalid file produces exactly one `PRODUCT050`. When the document parsed, `field` is the
 * first invalid instance path in code-point order; when it did not parse, `field` is absent.
 * The caller stops before artifact discovery or command-specific work and never continues with
 * defaults after an invalid file.
 */
export function parseConfig(
  content: string,
  file: string,
  selectedVersion?: SerializationVersion,
): ConfigResult {
  const one = (message: string, field?: string): ConfigResult => ({
    config: defaultConfig(),
    diagnostics: [
      // The empty string is the pointer to the document root and is a present field.
      {
        severity: 'error',
        code: 'PRODUCT050',
        message,
        file,
        ...(field !== undefined ? { field } : {}),
      },
    ],
  });

  const documents = parseAllDocuments(content);
  const parseErrors = documents.flatMap((doc) => doc.errors);
  if (parseErrors.length > 0) {
    return one(`Configuration is not valid YAML: ${parseErrors[0]?.message ?? 'parse error'}`);
  }
  if (documents.length > 1) {
    return one('Configuration must be exactly one YAML document');
  }

  const violations: Violation[] = [];
  const document = documents[0];
  const features: YamlFeatureViolation[] = [];
  if (document) collectForbiddenYamlFeatures(document.contents, '', features);
  for (const feature of features) {
    const plural = feature.feature === 'alias' ? 'aliases' : `${feature.feature}s`;
    violations.push({
      path: feature.path,
      message: `YAML ${plural} are not permitted in configuration`,
    });
  }

  // Zero documents (an empty or comment-only file) means nothing parsed, so there is no
  // instance to point into and `field` stays absent. One document that parsed to a scalar,
  // null or sequence is a failure at the document root: the empty pointer.
  if (documents.length === 0) {
    return one('Configuration must be a YAML mapping');
  }
  const data: unknown = document ? document.toJS() : undefined;
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return one('Configuration must be a YAML mapping', '');
  }

  const version = (data as Record<string, unknown>).version;
  const validator =
    (selectedVersion ?? version) === 'v1alpha2' ? validateKernelSchemaV2 : validateKernelSchema;
  if (!validator(data)) {
    for (const error of validator.errors ?? []) {
      violations.push(ajvViolation(error));
    }
  }

  const record = data as Record<string, unknown>;
  const config = defaultConfig();
  if (version === 'v1alpha2') config.version = version;
  if (violations.length === 0) {
    if (typeof record['product-root'] === 'string') {
      config['product-root'] = record['product-root'];
    }
    const validation = record.validation as Record<string, unknown> | undefined;
    if (validation && typeof validation['warnings-as-errors'] === 'boolean') {
      config.validation['warnings-as-errors'] = validation['warnings-as-errors'];
    }
    const extensions = (record.extensions as Record<string, unknown> | undefined) ?? {};
    config.prodshape = parseProdshapeSettings(extensions.prodshape, violations);
  }

  if (violations.length > 0) {
    const first = [...violations].sort((a, b) => compareCodePoints(a.path, b.path))[0] as Violation;
    return one(first.message, first.path);
  }

  return { config: withDerived(config), diagnostics: [] };
}

/**
 * Load a configuration file.
 *
 * An absent file yields defaults: the caller decided the root, and a repository without a
 * configuration file is a supported state. Nothing else does. A file that exists but cannot be
 * read — a permission error, a directory in its place, an I/O fault — is reported as invalid
 * configuration, because continuing with defaults would silently reconfigure the repository:
 * `product-root`, the generated root and the consumer roots would all revert, and the commands
 * that follow would validate a different tree than the one the repository configured.
 */
export async function loadConfig(
  configPath: string,
  file: string,
  selectedVersion?: SerializationVersion,
): Promise<ConfigResult> {
  let content: string;
  try {
    content = await readFile(configPath, 'utf8');
  } catch (error) {
    if (isNotFound(error))
      return {
        config: { ...defaultConfig(), version: selectedVersion ?? 'v1alpha1' },
        diagnostics: [],
      };
    const reason = error instanceof Error ? error.message : String(error);
    return {
      config: defaultConfig(),
      diagnostics: [
        {
          severity: 'error',
          code: 'PRODUCT050',
          message: `Configuration exists but could not be read: ${reason}`,
          file,
        },
      ],
    };
  }
  return parseConfig(content, file, selectedVersion);
}
