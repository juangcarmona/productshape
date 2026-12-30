import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { blockingDiagnostics, countSuffixedIds, validateBaseline } from '@prodshape/core';
import { runDoctor } from '@prodshape/distribution';
import {
  checkOpenSpecIntegration,
  isOpenSpecIntegrationInstalled,
  isOpenSpecWorkspace,
} from '@prodshape/integration-openspec';
import {
  checkSpecKitIntegration,
  isSpecKitIntegrationInstalled,
  isSpecKitWorkspace,
} from '@prodshape/integration-speckit';
import { exitCodes, formatDiagnosticLine, resolveRepository, type CliIo } from '../context.js';
import { explorerFile, legacyExplorerFile } from './graph.js';
import { checkRepositorySpecs, specNotice } from './specs-repository.js';

export async function runDoctorCommand(io: CliIo): Promise<number> {
  const repo = await resolveRepository(io);

  // validateBaseline, not runValidate: `doctor` diagnoses and must not write. runValidate would
  // regenerate .product/generated as a side effect.
  const baseline = await validateBaseline(repo);
  const diagnostics = baseline.diagnostics;
  const blocking = blockingDiagnostics(diagnostics, repo.config.validation['warnings-as-errors']);

  const configErrors = repo.configDiagnostics.filter((d) => d.severity === 'error');

  const singleSource = repo.config.prodshape.specs['single-source'];

  // Check OpenSpec integration health when it is installed; when an OpenSpec workspace exists
  // without the integration, report that informationally so the adopter learns the command.
  let openspecHealth:
    { installed: boolean; checks: { name: string; ok: boolean; detail: string }[] } | undefined;
  if (await isOpenSpecIntegrationInstalled(repo.root)) {
    const result = await checkOpenSpecIntegration(repo.root, { singleSource });
    openspecHealth = { installed: true, checks: result.checks };
  } else if (await isOpenSpecWorkspace(repo.root)) {
    openspecHealth = { installed: false, checks: [] };
  }

  // Same terms for Spec Kit: health when installed, informational when only the workspace exists.
  let speckitHealth:
    { installed: boolean; checks: { name: string; ok: boolean; detail: string }[] } | undefined;
  if (await isSpecKitIntegrationInstalled(repo.root)) {
    const result = await checkSpecKitIntegration(repo.root, { singleSource });
    speckitHealth = { installed: true, checks: result.checks };
  } else if (await isSpecKitWorkspace(repo.root)) {
    speckitHealth = { installed: false, checks: [] };
  }

  const report = await runDoctor({
    root: repo.root,
    configValid: configErrors.length === 0,
    configDetail:
      configErrors.length === 0
        ? '.product/config.yaml valid (or defaults in effect)'
        : `${configErrors.length} configuration error(s)`,
    modelPath: repo.config.product.model,
    configuredAi: repo.config.prodshape.integrations.ai,
    // The health verdict gates on the blocking set, so warnings-as-errors fails the check while
    // the emitted diagnostics keep their severity.
    validation: {
      errors: blocking.length,
      warnings: diagnostics.length - blocking.length,
      artifacts: baseline.graph.nodes.length,
    },
    ...(openspecHealth ? { openspec: openspecHealth } : {}),
    ...(speckitHealth ? { speckit: speckitHealth } : {}),
  });

  let failed = 0;
  for (const check of report.checks) {
    if (!check.ok) failed += 1;
    io.out(`${check.ok ? 'ok  ' : 'FAIL'} ${check.name}: ${check.detail}`);
  }
  for (const diagnostic of report.diagnostics) io.out(`     ${formatDiagnosticLine(diagnostic)}`);

  // The notice never fails the report: keeping specs is the adopter's decision until they make it.
  for (const line of await specNotice(repo)) io.out(`ok   permanent specs: ${line}`);
  if (singleSource) {
    let detail: string;
    let ok = false;
    try {
      const { problems, listed } = await checkRepositorySpecs(repo);
      ok = problems.length === 0;
      detail = ok
        ? `none is new or changed, ${listed} left to retire`
        : `${problems.length} problem(s); run: prodshape specs check`;
    } catch (error) {
      detail = error instanceof Error ? error.message : String(error);
    }
    if (!ok) failed += 1;
    io.out(`${ok ? 'ok  ' : 'FAIL'} permanent specs: ${detail}`);
  }

  // Informational only, never a failure: adopting the new ID convention is the adopter's call.
  const suffixed = await countSuffixedIds(repo);
  if (suffixed > 0) {
    io.out(
      `ok   id suffixes: ${suffixed} artifact ID(s) end in a numeric suffix, which the ID convention no longer uses (informational; plan: prodshape fix --id-suffixes --dry-run)`,
    );
  }

  // Informational only: an earlier release wrote the Product Explorer as snapshot.html. The next
  // `graph --format html` removes it; anything outside the repository that reads it must move.
  try {
    await access(join(repo.generatedDir, legacyExplorerFile));
    io.out(
      `ok   product explorer: ${repo.config.prodshape.generated.root}/${legacyExplorerFile} is the Product Explorer's former name (informational; run prodshape graph --format html to write ${explorerFile}, and point pipelines that publish it at the new file)`,
    );
  } catch {
    // Absent: nothing to report.
  }

  io.out(failed === 0 ? 'All checks passed.' : `${failed} check(s) failed.`);
  return failed === 0 ? exitCodes.success : exitCodes.validationErrors;
}
