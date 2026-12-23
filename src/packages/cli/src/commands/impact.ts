import {
  analyzeImpact,
  computeConsumerImpact,
  renderConsumerImpactText,
  stableJson,
  validateBaseline,
  type ImpactDirection,
} from '@prodshape/core';
import { CliError, exitCodes, resolveRepository, type CliIo } from '../context.js';
import { collectReferences } from './citations-coverage.js';

export interface ImpactCliOptions {
  depth?: string;
  direction?: string;
  format?: 'text' | 'json';
  /** Also list the specifications, code and tests that cite what the change touches. */
  consumers?: boolean;
  code?: string[];
  tests?: string[];
}

export async function runImpact(io: CliIo, id: string, options: ImpactCliOptions): Promise<number> {
  const direction = (options.direction ?? 'both') as ImpactDirection;
  if (!['incoming', 'outgoing', 'both'].includes(direction)) {
    throw new CliError(
      `Invalid --direction '${options.direction}': expected incoming, outgoing or both`,
      exitCodes.invalidInvocation,
    );
  }
  let depth: number | undefined;
  if (options.depth !== undefined) {
    depth = Number(options.depth);
    if (!Number.isInteger(depth) || depth < 1) {
      throw new CliError(
        `Invalid --depth '${options.depth}': expected a positive integer`,
        exitCodes.invalidInvocation,
      );
    }
  }

  const paths = { code: options.code ?? [], tests: options.tests ?? [] };
  if (!options.consumers && paths.code.length + paths.tests.length > 0)
    throw new CliError('--code and --tests need --consumers', exitCodes.invalidInvocation);

  const repo = await resolveRepository(io);
  const { graph, artifacts } = await validateBaseline(repo);
  if (!graph.nodeById.has(id)) {
    throw new CliError(`Unknown artifact ID '${id}'`, exitCodes.validationErrors);
  }

  const report = analyzeImpact(graph, id, { direction, ...(depth !== undefined ? { depth } : {}) });

  const consumers = options.consumers
    ? computeConsumerImpact({
        impact: report,
        artifacts,
        ...(await collectReferences(repo, artifacts, paths)),
        isArchived: (file) => file.startsWith('openspec/changes/archive/'),
      })
    : undefined;

  if (options.format === 'json') {
    io.out(stableJson(consumers ? { ...report, consumers } : report).trimEnd());
    return exitCodes.success;
  }

  io.out(`Structural impact of ${id} (direction: ${direction}${depth ? `, depth: ${depth}` : ''})`);
  io.out('Structural reachability only - no semantic claim.');
  io.out(`  put in question by a change to ${id} (${report.questioned.length}):`);
  for (const entry of report.questioned) {
    io.out(`    ${entry.id} (${entry.type}) via ${entry.via.kind} [${entry.polarity}]`);
  }
  io.out(`  direct (${report.direct.length}):`);
  for (const entry of report.direct) {
    io.out(`    [${entry.direction}] ${entry.id} (${entry.type}) via ${entry.via.kind}`);
  }
  io.out(`  transitive (${report.transitive.length}):`);
  for (const entry of report.transitive) {
    io.out(`    [${entry.direction}] ${entry.id} (${entry.type}) at distance ${entry.distance}`);
  }
  if (consumers) for (const line of renderConsumerImpactText(consumers)) io.out(line);
  return exitCodes.success;
}
