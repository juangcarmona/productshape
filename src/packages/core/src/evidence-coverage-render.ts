import {
  coverageStatuses,
  describeStates,
  entryStateLabels,
  entryStates,
  type CoverageEntry,
  type CoverageReport,
  type EntryState,
  type RollUp,
} from './evidence-coverage.js';

/**
 * Text and Markdown renderings of a coverage report. Both state the recorded-results framing, show
 * counts and never a verdict, score or percentage for a requirement or Use Case.
 */

const squares: Record<EntryState, string> = {
  passing: '🟩',
  failing: '🟥',
  outdated: '🟨',
  'no-evidence': '⬜',
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const statusTitle = (status: string) => status.charAt(0).toUpperCase() + status.slice(1);

/** Statuses present in the report, in the fixed presentation order. */
function groups(report: CoverageReport): string[] {
  return coverageStatuses.filter((s) => report.statuses.includes(s));
}

/** "2 of 3 scenarios passing, 1 failing": counts of entries, never a verdict. */
export function rollUpPhrase(rollUp: RollUp): string {
  if (rollUp.entries === 0) return 'no verification entries';
  const others = entryStates
    .filter((s) => s !== 'passing' && rollUp.states[s] > 0)
    .map((s) => `${rollUp.states[s]} ${entryStateLabels[s].toLowerCase()}`);
  const head = `${rollUp.states.passing} of ${rollUp.entries} ${rollUp.entries === 1 ? 'scenario' : 'scenarios'} passing`;
  return others.length ? `${head}, ${others.join(', ')}` : head;
}

export function entryLabel(entry: CoverageEntry): string {
  if (entry.form === 'structured-behaviour') return 'behaviour';
  if (entry.form === 'scenario-ref') return `#${entry.position} → ${entry.scenarioRef}`;
  return `#${entry.position}${entry.id ? ` ${entry.id}` : ''}`;
}

function header(report: CoverageReport): string[] {
  return [
    `Recorded test results${report.modelRevision ? ` (model revision ${report.modelRevision.slice(0, 12)})` : ''}`,
    report.statement,
    ...report.notices.map((n) => `Notice: ${n}`),
    ...report.warnings.map((w) => `Warning: ${w}`),
  ];
}

export function renderCoverageText(report: CoverageReport): string {
  const lines = header(report);
  for (const document of report.documents) {
    lines.push(
      `Evidence: ${document.file} (${document.results} results; citations ${document.citations.current} current, ${document.citations.stale} stale, ${document.citations.unusable} unusable)`,
    );
  }
  for (const status of groups(report)) {
    const summary = report.summary[status]!;
    lines.push(
      '',
      `== ${statusTitle(status)} artifacts: ${plural(summary.entries, 'entry', 'entries')} (${describeStates(summary.states)}) ==`,
    );
    const useCases = report.useCases.filter((u) => u.entriesStatus === status);
    if (useCases.length) {
      lines.push('Use Cases (counts of the entries of their requirements, no verdict):');
      for (const u of useCases)
        lines.push(`  ${u.artifact}\t${rollUpPhrase(u.rollUp)}\t${u.title}`);
    }
    const artifacts = [
      ...new Set(report.entries.filter((e) => e.artifactStatus === status).map((e) => e.artifact)),
    ];
    for (const id of artifacts) {
      const entries = report.entries.filter((e) => e.artifact === id);
      const requirement = report.requirements.find((r) => r.artifact === id);
      lines.push(
        `${id}\t${requirement ? rollUpPhrase(requirement.rollUp) : ''}\t${entries[0]!.title}`.replace(
          /\t\t/,
          '\t',
        ),
      );
      for (const e of entries)
        lines.push(`  ${entryLabel(e)}\t${entryStateLabels[e.state]}\t${e.reason}`);
      for (const r of report.requirementLevelResults.filter((x) => x.artifact === id))
        lines.push(
          `  requirement-level\t${r.outcome} (${r.level}, ${r.citation})\t${r.testId} cites the requirement without an anchor and supports no scenario`,
        );
    }
  }
  return lines.join('\n');
}

const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('\n', ' ');

/** A compact per-status table for a job summary or a PR comment: squares per entry, counts in text. */
export function renderCoverageMarkdown(report: CoverageReport): string {
  const lines = [
    '## Recorded test results',
    '',
    `_${report.statement}_`,
    '',
    ...report.notices.map((n) => `> **Notice:** ${n}`),
    ...report.warnings.map((w) => `> **Warning:** ${w}`),
  ];
  if (report.notices.length || report.warnings.length) lines.push('');
  lines.push(
    `Legend: ${entryStates.map((s) => `${squares[s]} ${entryStateLabels[s].toLowerCase()}`).join(' · ')}. One square per verification entry; requirements and Use Cases carry counts, not a verdict.`,
    '',
  );
  for (const status of groups(report)) {
    const summary = report.summary[status]!;
    lines.push(
      `### ${statusTitle(status)} · ${plural(summary.entries, 'entry', 'entries')} · ${describeStates(summary.states)}`,
      '',
    );
    const useCases = report.useCases.filter((u) => u.entriesStatus === status);
    if (useCases.length) {
      lines.push('| Use Case | Entries | Counts |', '| --- | --- | --- |');
      for (const u of useCases)
        lines.push(
          `| \`${u.artifact}\` ${cell(u.title)} | ${strip(report, u.requirements)} | ${rollUpPhrase(u.rollUp)} |`,
        );
      lines.push('');
    }
    const inGroup = report.entries.filter((e) => e.artifactStatus === status);
    const artifacts = [
      ...new Set(inGroup.filter((e) => e.form !== 'structured-behaviour').map((e) => e.artifact)),
    ];
    const behaviours = inGroup.filter((e) => e.form === 'structured-behaviour');
    if (artifacts.length || behaviours.length) {
      lines.push('| Artifact | Entries | Counts |', '| --- | --- | --- |');
      for (const id of artifacts) {
        const entries = report.entries.filter((e) => e.artifact === id);
        const requirement = report.requirements.find((r) => r.artifact === id);
        const counts = rollUpPhrase(requirement!.rollUp);
        const extra = requirement?.requirementLevelResults
          ? `; ${requirement.requirementLevelResults} requirement-level result${requirement.requirementLevelResults === 1 ? '' : 's'}`
          : '';
        lines.push(
          `| \`${id}\` ${cell(entries[0]!.title)} | ${entries.map((e) => squares[e.state]).join('')} | ${counts}${extra} |`,
        );
      }
      // One row for all Structured Behaviours keeps the table short on a phone; the entries that
      // need attention are named below.
      if (behaviours.length) {
        const states = { passing: 0, failing: 0, outdated: 0, 'no-evidence': 0 };
        for (const e of behaviours) states[e.state]++;
        lines.push(
          `| Structured Behaviours (${behaviours.length}) | ${behaviours.map((e) => squares[e.state]).join('')} | ${describeStates(states)} |`,
        );
      }
      lines.push('');
    }
    const attention = report.entries.filter(
      (e) => e.artifactStatus === status && (e.state === 'failing' || e.state === 'outdated'),
    );
    if (attention.length) {
      lines.push('Needs attention:', '');
      for (const e of attention)
        lines.push(`- ${squares[e.state]} \`${e.artifact}\` ${entryLabel(e)}: ${e.reason}`);
      lines.push('');
    }
  }
  return lines.join('\n').trimEnd() + '\n';
}

function strip(report: CoverageReport, requirementIds: string[]): string {
  return report.entries
    .filter((e) => requirementIds.includes(e.artifact))
    .map((e) => squares[e.state])
    .join('');
}
