import { access, readFile, rm, rmdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parseDocument } from 'yaml';
import {
  buildArtifactIndex,
  compareCodePoints,
  currentRecord,
  gitHolds,
  isEntryCitation,
  isRepositoryRelativePath,
  listSpecs,
  mapInOrder,
  parseCitations,
  parseDriftMarkers,
  progressPath,
  relatedSpecs,
  renderSpecKinds,
  renderSpecList,
  renderSpecProgress,
  sidecarPathFor,
  SPEC_KINDS_PATH,
  SPEC_LIST_PATH,
  specAreas,
  specKey,
  specKinds,
  specOutcomes,
  stableJson,
  validateBaseline,
  verifyCitation,
  writeRepositoryFile,
  type LoadedSpec,
  type PartRecord,
  type ProductRepository,
  type SpecKind,
  type SpecOutcome,
  type SpecPart,
  type SpecProgress,
  type SpecUnit,
} from '@prodshape/core';
import {
  isOpenSpecIntegrationInstalled,
  updateOpenSpecIntegration,
} from '@prodshape/integration-openspec';
import {
  isSpecKitIntegrationInstalled,
  updateSpecKitIntegration,
} from '@prodshape/integration-speckit';
import { CliError, exitCodes, resolveRepository, type CliIo } from '../context.js';
import {
  checkRepositorySpecs,
  discoverSpecs,
  findSpec,
  loadSpecs,
  pendingParts,
  readProgress,
  readSpecKinds,
  readSpecList,
  specFiles,
  specParts,
} from './specs-repository.js';

type Format = 'text' | 'json';

const SOURCE = 'the specs command';
const CONFIG_PATH = '.product/config.yaml';

const invalid = (message: string): CliError => new CliError(message, exitCodes.invalidInvocation);
const refused = (message: string): CliError => new CliError(message, exitCodes.validationErrors);

function outJson(io: CliIo, kind: string, data: Record<string, unknown>): void {
  io.out(stableJson({ schema: `productshape/specs-${kind}/v1`, ...data }).trimEnd());
}

/** One spec with everything the overview and the proposal need. */
interface SpecSummary {
  loaded: LoadedSpec;
  key: string;
  parts: SpecPart[];
  progress: SpecProgress;
  placed: number;
  citations: number;
  drift: number;
  kind?: SpecKind;
}

async function summarize(
  repo: ProductRepository,
  loaded: LoadedSpec,
  units: SpecUnit[],
): Promise<SpecSummary> {
  const parts = await specParts(repo, loaded, units);
  const progress = await readProgress(repo, loaded.unit);
  let citations = 0;
  let drift = 0;
  for (const [path, content] of Object.entries(loaded.contents)) {
    citations += (await parseCitations(join(repo.root, ...path.split('/')), repo.root)).records
      .length;
    drift += parseDriftMarkers(content, path).length;
  }
  return {
    loaded,
    key: specKey(loaded.unit),
    parts,
    progress,
    placed: parts.length - pendingParts(parts, progress).length,
    citations,
    drift,
  };
}

async function summaries(
  repo: ProductRepository,
): Promise<{ kept: SpecSummary[]; drafts: number }> {
  const units = await discoverSpecs(repo);
  const kinds = await readSpecKinds(repo);
  const permanent = units.filter((unit) => unit.state !== 'unfinished');
  const kept = await mapInOrder(await loadSpecs(repo, permanent), (loaded) =>
    summarize(repo, loaded, units),
  );
  for (const spec of kept) if (kinds[spec.key]) spec.kind = kinds[spec.key]!.kind;
  return { kept, drafts: units.length - permanent.length };
}

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;
const isScenario = (part: SpecPart): boolean => /\.S\d+$/.test(part.id);

const describeSpec = (spec: SpecSummary): Record<string, unknown> => ({
  spec: spec.key,
  path: spec.loaded.unit.path,
  state: spec.loaded.unit.state,
  kind: spec.kind,
  parts: spec.parts.length,
  scenarios: spec.parts.filter(isScenario).length,
  placed: spec.placed,
  citations: spec.citations,
  drift: spec.drift,
});

/** `prodshape specs status`: what the repository keeps. A report, never a gate. */
export async function runSpecsStatus(
  io: CliIo,
  options: { format?: Format; all?: boolean },
): Promise<number> {
  const repo = await resolveRepository(io, undefined, options.format);
  const { kept, drafts } = await summaries(repo);
  const setting = repo.config.prodshape.specs['single-source'];
  const areas = [...specAreas(kept.map((spec) => spec.loaded.unit))].map(([area, units]) => {
    const keys = new Set(units.map(specKey));
    return { area, specs: kept.filter((spec) => keys.has(spec.key)) };
  });

  if (options.format === 'json') {
    outJson(io, 'status', {
      singleSource: setting ?? null,
      drafts,
      specs: areas.flatMap(({ area, specs }) =>
        specs.map((spec) => ({ area, ...describeSpec(spec) })),
      ),
    });
    return exitCodes.success;
  }

  const mode = setting === undefined ? 'not decided' : setting ? 'on' : 'off';
  if (kept.length === 0) {
    io.out('This repository keeps no permanent specs.');
  } else {
    const frameworks = [...new Set(kept.map((spec) => spec.loaded.unit.framework))].map(
      (name) => `${name} ${kept.filter((spec) => spec.loaded.unit.framework === name).length}`,
    );
    const scenarios = kept.reduce((sum, spec) => sum + spec.parts.filter(isScenario).length, 0);
    const ready = kept.filter((spec) => spec.placed === spec.parts.length).length;
    const started = kept.filter((spec) => spec.placed > 0).length - ready;
    const unsorted = kept.filter((spec) => spec.kind === undefined).length;
    io.out(
      `${plural(kept.length, 'permanent spec')} (${frameworks.join(', ')}), ${plural(scenarios, 'scenario')}, ${plural(
        kept.filter((spec) => spec.citations === 0).length,
        'spec',
      )} without a citation, ${plural(
        kept.reduce((sum, spec) => sum + spec.drift, 0),
        'drift marker',
      )}`,
    );
    io.out(
      `Retirement: ${ready} ready to remove, ${started} started, ${kept.length - ready - started} not started`,
    );
    const sorted = specKinds
      .map((kind) => [kind, kept.filter((spec) => spec.kind === kind).length] as const)
      .filter(([, count]) => count > 0);
    io.out(
      `Sorted: ${[...sorted.map(([kind, count]) => `${kind} ${count}`), `${unsorted} not sorted`].join(', ')}`,
    );
    io.out('');
    const shown = options.all ? areas : areas.slice(0, 20);
    for (const { area, specs } of shown) {
      const parts = specs.reduce((sum, spec) => sum + spec.parts.length, 0);
      const placed = specs.reduce((sum, spec) => sum + spec.placed, 0);
      io.out(`${area}: ${plural(specs.length, 'spec')}, ${placed} of ${parts} parts placed`);
      if (!options.all) continue;
      for (const spec of specs) {
        const notes = [
          `${spec.placed}/${spec.parts.length}`,
          spec.kind ?? 'not sorted',
          ...(spec.loaded.unit.state === 'finished' ? ['finished work'] : []),
          ...(spec.drift > 0 ? [plural(spec.drift, 'drift marker')] : []),
        ];
        io.out(`  ${spec.key} (${notes.join(', ')})`);
      }
    }
    if (shown.length < areas.length) io.out(`and ${areas.length - shown.length} more areas`);
    if (!options.all) io.out('List every spec with --all.');
  }
  if (drafts > 0) io.out(`Not counted: ${plural(drafts, 'draft')} of unfinished work.`);
  io.out(
    `Single-source mode: ${mode}${setting ? '' : '. Turn it on with: prodshape specs enable'}`,
  );
  return exitCodes.success;
}

/**
 * The spec to continue with. Work already started comes first, then what is quick to settle, then
 * the specs with recorded differences, and among equals the ones that already cite the model.
 */
function propose(kept: SpecSummary[]): { spec: SpecSummary; reason: string } | undefined {
  const rank = (spec: SpecSummary): [number, string] => {
    const left = spec.parts.length - spec.placed;
    if (left === 0) return [0, 'every part has a place, so it is ready to remove'];
    if (spec.placed > 0) return [1, `it is started, with ${plural(left, 'part')} left`];
    if (spec.kind === 'duplicate' || spec.kind === 'obsolete')
      return [2, `it was sorted as ${spec.kind}, so it should be quick`];
    if (spec.drift > 0)
      return [3, `it records ${plural(spec.drift, 'difference')} with the product model`];
    if (spec.citations > 0)
      return [4, `it cites the product model, and it is the smallest that does`];
    return [5, 'it is the smallest of the specs that do not cite the product model'];
  };
  const best = [...kept].sort(
    (a, b) =>
      rank(a)[0] - rank(b)[0] || a.parts.length - b.parts.length || compareCodePoints(a.key, b.key),
  )[0];
  return best && { spec: best, reason: rank(best)[1] };
}

export async function runSpecsNext(io: CliIo, options: { format?: Format }): Promise<number> {
  const repo = await resolveRepository(io, undefined, options.format);
  const { kept } = await summaries(repo);
  const next = propose(kept);
  const unsorted = kept.filter((spec) => spec.kind === undefined).length;
  if (options.format === 'json') {
    outJson(io, 'next', {
      next: next ? { ...describeSpec(next.spec), reason: next.reason } : null,
      unsorted,
    });
    return exitCodes.success;
  }
  if (!next) {
    io.out('No permanent spec is left.');
    return exitCodes.success;
  }
  io.out(`${next.spec.key}: ${next.reason}.`);
  io.out(`${plural(next.spec.parts.length, 'part')} in ${next.spec.loaded.unit.path}`);
  if (unsorted > 20) {
    io.out(
      `${unsorted} specs are not sorted. Sorting first shows which ones are engineering, duplicate or obsolete: prodshape specs sort <name...> --as <kind>`,
    );
  }
  return exitCodes.success;
}

/** Resolve `R1,R3.*` to parts; `R3.*` is a requirement with its scenarios. */
function selectParts(parts: SpecPart[], selection: string): SpecPart[] {
  const chosen = new Set<SpecPart>();
  for (const item of selection.split(',').map((value) => value.trim())) {
    const stem = item.endsWith('.*') ? item.slice(0, -2) : undefined;
    const found = parts.filter((part) =>
      stem === undefined ? part.id === item : part.id === stem || part.id.startsWith(`${stem}.`),
    );
    if (found.length === 0) throw invalid(`No part '${item}' in this spec`);
    for (const part of found) chosen.add(part);
  }
  return parts.filter((part) => chosen.has(part));
}

const describeRecord = (record: PartRecord): string =>
  [
    record.outcome,
    ...(record.refs ?? []),
    ...(record.tests ?? []).map((test) => `test ${test}`),
    ...(record.reason ? [record.reason] : []),
  ].join(' | ');

async function openSpec(
  repo: ProductRepository,
  name: string,
): Promise<{ units: SpecUnit[]; loaded: LoadedSpec; parts: SpecPart[]; progress: SpecProgress }> {
  const units = await discoverSpecs(repo);
  const unit = findSpec(units, name);
  const loaded = (await loadSpecs(repo, [unit]))[0]!;
  return {
    units,
    loaded,
    parts: await specParts(repo, loaded, units),
    progress: await readProgress(repo, unit),
  };
}

/** `prodshape specs show`: the parts of one spec, what is pending, and specs worth reading beside it. */
export async function runSpecsShow(
  io: CliIo,
  name: string,
  options: { format?: Format; pending?: boolean; part?: string },
): Promise<number> {
  const repo = await resolveRepository(io, undefined, options.format);
  const { units, loaded, parts, progress } = await openSpec(repo, name);
  const key = specKey(loaded.unit);
  const pending = new Set(pendingParts(parts, progress));
  let shown = options.part === undefined ? parts : selectParts(parts, options.part);
  if (options.pending) shown = shown.filter((part) => pending.has(part));

  // Artifacts a part cites or only names. Naming one is a hint of where to look, nothing more.
  const index = buildArtifactIndex((await validateBaseline(repo)).artifacts);
  const names = (part: SpecPart): string[] =>
    [...new Set(part.text.match(/\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+\b/g) ?? [])]
      .filter((id) => index.has(id))
      .sort(compareCodePoints);

  // Leads need the titles of every other spec, so they are left out when a part is read.
  const related: { spec: string; shared: string[] }[] = [];
  if (options.part === undefined) {
    const titles = new Map<string, string[]>();
    for (const other of await loadSpecs(repo, units)) {
      const list = (await specParts(repo, other, units))
        .filter((part) => !part.id.endsWith('T'))
        .map((part) => part.title);
      titles.set(specKey(other.unit), [other.unit.name.replace(/^changes\//, ''), ...list]);
    }
    related.push(...relatedSpecs(key, titles));
  }

  if (options.format === 'json') {
    outJson(io, 'show', {
      spec: key,
      path: loaded.unit.path,
      state: loaded.unit.state,
      parts: shown.map((part) => ({
        ...part,
        artifacts: names(part),
        record: currentRecord(part, progress) ?? null,
      })),
      summary: { parts: parts.length, pending: pending.size },
      related,
    });
    return exitCodes.success;
  }
  io.out(`${key}: ${parts.length - pending.size} of ${parts.length} parts placed`);
  for (const part of shown) {
    const record = currentRecord(part, progress);
    const changed = !record && Object.hasOwn(progress, part.id);
    io.out(
      `${part.id}  ${part.title}  (${part.document}:${part.line})  ${
        record ? describeRecord(record) : changed ? 'pending, its text changed' : 'pending'
      }`,
    );
    if (!record && names(part).length > 0) io.out(`    names ${names(part).join(', ')}`);
    if (options.part !== undefined) io.out(`${part.text}\n`);
  }
  if (related.length > 0) {
    io.out('');
    io.out('These specs use similar words. They may describe the same behaviour:');
    for (const lead of related) io.out(`  ${lead.spec} (${lead.shared.join(', ')})`);
  }
  return exitCodes.success;
}

/** `prodshape specs sort`: record what a person said a spec is, before the detailed work. */
export async function runSpecsSort(
  io: CliIo,
  names: string[],
  options: { as: string; reason?: string },
): Promise<number> {
  if (!specKinds.includes(options.as as SpecKind)) {
    throw invalid(`Unknown kind '${options.as}' (supported: ${specKinds.join(', ')})`);
  }
  const kind = options.as as SpecKind;
  if ((kind === 'duplicate' || kind === 'obsolete') && !options.reason?.trim()) {
    throw invalid(`Sorting a spec as ${kind} needs --reason`);
  }
  const repo = await resolveRepository(io);
  const units = await discoverSpecs(repo);
  const chosen = names.map((name) => findSpec(units, name));
  const kinds = await readSpecKinds(repo);
  for (const unit of chosen) {
    kinds[specKey(unit)] = { kind, ...(options.reason ? { reason: options.reason.trim() } : {}) };
  }
  await writeRepositoryFile(repo.root, SPEC_KINDS_PATH, renderSpecKinds(kinds), SOURCE);
  io.out(`Sorted ${plural(chosen.length, 'spec')} as ${kind} in ${SPEC_KINDS_PATH}`);
  return exitCodes.success;
}

export interface SpecsRecordOptions {
  part?: string;
  allPending?: boolean;
  as: string;
  ref: string[];
  test: string[];
  untested?: string;
  reason?: string;
}

async function requireFile(repo: ProductRepository, path: string): Promise<void> {
  if (!isRepositoryRelativePath(path)) {
    throw invalid(`'${path}' is not a path inside the repository`);
  }
  try {
    await access(join(repo.root, ...path.split('/')));
  } catch {
    throw refused(`'${path}' does not exist`);
  }
}

/** The artifacts a test cites today: from its sidecar, or from the file when it has none. */
async function citedBy(
  repo: ProductRepository,
  test: string,
  index: ReturnType<typeof buildArtifactIndex>,
): Promise<Set<string>> {
  const file = join(repo.root, ...test.split('/'));
  const sidecar = sidecarPathFor(file);
  let source = file;
  for (const candidate of [sidecar, sidecar.replace(/\.yml$/, '.yaml')]) {
    try {
      await access(candidate);
      source = candidate;
      break;
    } catch {
      // No sidecar under this name.
    }
  }
  const { records } = await parseCitations(source, repo.root);
  return new Set(
    records
      .filter((record) => source === file || isEntryCitation(record))
      .filter((record) => verifyCitation(record, index).status === 'current')
      .map((record) => record.id),
  );
}

async function buildRecord(
  repo: ProductRepository,
  options: SpecsRecordOptions,
): Promise<Omit<PartRecord, 'title' | 'digest'>> {
  const outcome = options.as as SpecOutcome;
  const reason = (options.untested ?? options.reason)?.trim();
  const { ref: refs, test: tests } = options;
  if (outcome !== 'model' && (tests.length > 0 || options.untested !== undefined)) {
    throw invalid('--test and --untested go with --as model');
  }
  if (outcome === 'dropped') {
    if (!reason) throw invalid('Dropping a part needs --reason');
    if (refs.length > 0) throw invalid('A dropped part has no --ref');
    return { outcome, reason };
  }
  if (refs.length === 0) throw invalid(`--as ${outcome} needs --ref`);

  if (outcome === 'model') {
    const index = buildArtifactIndex((await validateBaseline(repo)).artifacts);
    for (const ref of refs) {
      const artifact = index.get(ref);
      if (!artifact) throw refused(`${ref} is not in the product model`);
      if (artifact.status === 'retired') throw refused(`${ref} is retired`);
    }
    if (tests.length === 0 && !reason) {
      throw invalid(
        'Behaviour that stays needs a test: name it with --test <file>, or say why no test applies with --untested <reason>',
      );
    }
    for (const test of tests) {
      await requireFile(repo, test);
      const cited = await citedBy(repo, test, index);
      if (!refs.some((ref) => cited.has(ref))) {
        throw refused(
          `${test} has no current citation of ${refs.join(' or ')}. If it checks this behaviour, record it: prodshape cite --id ${refs[0]} --to ${test}`,
        );
      }
    }
    return {
      outcome,
      refs,
      ...(tests.length > 0 ? { tests } : {}),
      ...(reason ? { reason } : {}),
    };
  }

  for (const ref of refs) {
    if (outcome === 'architecture') await requireFile(repo, ref.replace(/#.*$/, ''));
    else if (!/^(?:https?:\/\/\S+|(?:[\w.-]+\/[\w.-]+)?#\d+|[A-Z][A-Z0-9]+-\d+)$/.test(ref)) {
      throw invalid(`'${ref}' is not an issue: give its URL, #number or key`);
    }
  }
  return { outcome, refs, ...(reason ? { reason } : {}) };
}

/** `prodshape specs record`: write down where parts of one spec went. */
export async function runSpecsRecord(
  io: CliIo,
  name: string,
  options: SpecsRecordOptions,
): Promise<number> {
  if (!specOutcomes.includes(options.as as SpecOutcome)) {
    throw invalid(`Unknown outcome '${options.as}' (supported: ${specOutcomes.join(', ')})`);
  }
  if ((options.part === undefined) === !options.allPending) {
    throw invalid('Say which parts: --part <id,...> or --all-pending');
  }
  const repo = await resolveRepository(io);
  const { loaded, parts, progress } = await openSpec(repo, name);
  const key = specKey(loaded.unit);
  if (options.allPending) {
    const kind = (await readSpecKinds(repo))[key]?.kind;
    if (kind === undefined || kind === 'product') {
      throw refused(
        `--all-pending is for a spec sorted as engineering, duplicate or obsolete. Read the parts of ${key} and record them with --part.`,
      );
    }
  }
  const chosen = options.allPending
    ? pendingParts(parts, progress)
    : selectParts(parts, options.part!);
  const record = await buildRecord(repo, options);
  // Rebuilt in the order of the spec, and without records of parts that no longer exist.
  const updated: SpecProgress = {};
  for (const part of parts) {
    if (chosen.includes(part)) {
      updated[part.id] = { title: part.title, digest: part.digest, ...record };
    } else if (Object.hasOwn(progress, part.id)) {
      updated[part.id] = progress[part.id]!;
    }
  }
  const path = progressPath(loaded.unit);
  await writeRepositoryFile(repo.root, path, renderSpecProgress(key, updated), SOURCE);
  io.out(
    `${plural(chosen.length, 'part')} recorded in ${path}, ${pendingParts(parts, updated).length} pending`,
  );
  return exitCodes.success;
}

/** `prodshape specs check`: the guardrail. It passes without looking while the mode is off. */
export async function runSpecsCheck(
  io: CliIo,
  options: { format?: Format; base?: string },
): Promise<number> {
  const repo = await resolveRepository(io, undefined, options.format);
  const enabled = repo.config.prodshape.specs['single-source'] === true;
  if (!enabled) {
    if (options.format === 'json') outJson(io, 'check', { enabled, problems: [], listed: 0 });
    else io.out('Single-source mode is not on, so nothing was checked.');
    return exitCodes.success;
  }
  const { problems, listed } = await checkRepositorySpecs(repo, options.base);
  if (options.format === 'json') {
    outJson(io, 'check', { enabled, problems, listed });
  } else {
    for (const problem of problems) {
      io.out(`${problem.kind} ${problem.path} [${problem.spec}]: ${problem.message}`);
    }
    io.out(
      problems.length === 0
        ? `No new or changed permanent specs. ${listed} left to retire.`
        : plural(problems.length, 'problem'),
    );
  }
  return problems.length === 0 ? exitCodes.success : exitCodes.validationErrors;
}

/** `prodshape specs enable`: turn the mode on and record the specs that exist. */
export async function runSpecsEnable(io: CliIo, options: { dryRun?: boolean }): Promise<number> {
  const repo = await resolveRepository(io);
  if (repo.config.prodshape.specs['single-source'] === true) {
    io.out('Single-source mode is already on.');
    return exitCodes.success;
  }
  const { artifacts, diagnostics } = await validateBaseline(repo);
  if (artifacts.length === 0) {
    throw refused(
      'The product model is empty, so the specs are the only description of this product. Build the model first: prodshape recover start, or a Product Change.',
    );
  }
  if (diagnostics.some((diagnostic) => diagnostic.severity === 'error')) {
    throw refused('The product model has errors. Fix them first: prodshape validate');
  }
  const configFile = join(repo.root, ...CONFIG_PATH.split('/'));
  const config = parseDocument(
    await readFile(configFile, 'utf8').catch(() => 'version: v1alpha1\n'),
  );
  config.setIn(['extensions', 'prodshape', 'specs', 'single-source'], true);
  const list = listSpecs(await loadSpecs(repo, await discoverSpecs(repo)));
  const count = Object.keys(list).length;

  if (!options.dryRun) {
    await writeRepositoryFile(repo.root, SPEC_LIST_PATH, renderSpecList(list), SOURCE);
    await writeRepositoryFile(repo.root, CONFIG_PATH, config.toString({ lineWidth: 0 }), SOURCE);
  }
  const written = [
    `${CONFIG_PATH} (single-source: true)`,
    `${SPEC_LIST_PATH} (${plural(count, 'spec')})`,
  ];
  const update = {
    dryRun: options.dryRun,
    warningsAsErrors: repo.config.validation['warnings-as-errors'],
    singleSource: true,
  };
  if (await isOpenSpecIntegrationInstalled(repo.root)) {
    written.push(...(await updateOpenSpecIntegration(repo.root, update)).changes);
  }
  if (await isSpecKitIntegrationInstalled(repo.root)) {
    written.push(...(await updateSpecKitIntegration(repo.root, update)).changes);
  }
  io.out(options.dryRun ? 'Dry run: nothing was written.' : 'Single-source mode is on.');
  for (const line of written) io.out(`  ${options.dryRun ? 'would write' : 'wrote'}: ${line}`);
  io.out('Before you merge this, every developer and CI job needs ProductShape 0.32 or later.');
  io.out('Add the check to CI: npx prodshape specs check --base origin/<target branch>');
  return exitCodes.success;
}

/** `prodshape specs remove`: delete one spec whose every part has a place. */
export async function runSpecsRemove(
  io: CliIo,
  name: string,
  options: { dryRun?: boolean },
): Promise<number> {
  const repo = await resolveRepository(io);
  const { units, loaded, parts, progress } = await openSpec(repo, name);
  const { unit } = loaded;
  const key = specKey(unit);
  const pending = pendingParts(parts, progress);
  if (pending.length > 0) {
    throw refused(
      `${key} has ${plural(pending.length, 'pending part')}: ${pending
        .slice(0, 5)
        .map((part) => part.id)
        .join(
          ', ',
        )}${pending.length > 5 ? '...' : ''}. See them with: prodshape specs show ${name} --pending`,
    );
  }
  const files = await specFiles(repo, unit, units);
  for (const file of files) {
    if (!(await gitHolds(repo.root, file))) {
      throw refused(`${file} has changes that Git does not hold. Commit them first.`);
    }
  }

  // The record of the parts leaves the repository with the spec, so it is printed for the pull
  // request that removes it.
  io.out(`${key} leaves this behind:`);
  io.out('');
  io.out('| Part | Where it is now |');
  io.out('| --- | --- |');
  const cell = (text: string): string => text.replace(/\|/g, '\\|').replace(/\s+/g, ' ');
  for (const part of parts) {
    const record = currentRecord(part, progress)!;
    const place = [
      record.outcome,
      ...(record.refs ?? []),
      ...(record.tests ?? []),
      ...(record.reason ? [record.reason] : []),
    ].join('; ');
    io.out(`| ${cell(`${part.id} ${part.title}`)} | ${cell(place)} |`);
  }
  io.out('');

  const list = await readSpecList(repo);
  const kinds = await readSpecKinds(repo);
  const deleted = [...files, progressPath(unit)];
  if (options.dryRun) {
    io.out('Dry run: nothing was deleted.');
    for (const path of deleted) io.out(`  would delete: ${path}`);
    return exitCodes.success;
  }
  for (const path of deleted) {
    const file = join(repo.root, ...path.split('/'));
    await rm(file, { force: true });
    // Directories that this left empty go too, never past the workspace of the framework.
    for (let dir = dirname(file); dir.length > repo.root.length; dir = dirname(dir)) {
      try {
        await rmdir(dir);
      } catch {
        break;
      }
    }
  }
  if (key in list) {
    delete list[key];
    await writeRepositoryFile(repo.root, SPEC_LIST_PATH, renderSpecList(list), SOURCE);
  }
  if (key in kinds) {
    delete kinds[key];
    await writeRepositoryFile(repo.root, SPEC_KINDS_PATH, renderSpecKinds(kinds), SOURCE);
  }
  io.out(
    `Deleted ${key}: ${plural(files.length, 'file')}. ${Object.keys(list).length} left to retire.`,
  );
  return exitCodes.success;
}
