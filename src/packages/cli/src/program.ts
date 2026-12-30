import { Command, CommanderError, Option } from 'commander';
import { createRequire } from 'node:module';
import { serializationOf, specVersions, type SpecVersion } from '@prodshape/core';
import {
  runChangeApply,
  runChangeArchive,
  runChangeCreate,
  runChangeList,
  runChangeValidate,
} from './commands/change.js';
import { runCite } from './commands/cite.js';
import { runEvidenceVerify } from './commands/evidence.js';
import { runEvidenceCoverage, type CoverageOptions } from './commands/evidence-coverage.js';
import { runCitationsVerify } from './commands/citations.js';
import {
  runCitationsCoverage,
  type CitationCoverageOptions,
} from './commands/citations-coverage.js';
import { runContext } from './commands/context.js';
import { runDrift } from './commands/drift.js';
import { runDoctorCommand } from './commands/doctor.js';
import { runFix } from './commands/fix.js';
import { runGraph } from './commands/graph.js';
import { runInit } from './commands/init.js';
import {
  runIntegrationAdd,
  runIntegrationCheck,
  runIntegrationRemove,
  runIntegrationUpdate,
} from './commands/integration.js';
import { runImpact } from './commands/impact.js';
import { runInspect } from './commands/inspect.js';
import {
  runRecoverCheck,
  runRecoverEvidenceAdd,
  runRecoverEvidenceList,
  runRecoverEvidenceSnapshot,
  runRecoverFamily,
  runRecoverLeadAdd,
  runRecoverLeadList,
  runRecoverLeadResolve,
  runRecoverMark,
  runRecoverNext,
  runRecoverQuestionAdd,
  runRecoverQuestionAnswer,
  runRecoverQuestionDefer,
  runRecoverQuestionList,
  runRecoverReport,
  runRecoverStart,
  runRecoverStatus,
  runRecoverUnmark,
  type RecoverEvidenceAddOptions,
  type RecoverFamilyOptions,
  type RecoverFormatOptions,
  type RecoverMarkOptions,
  type RecoverNextOptions,
  type RecoverStartOptions,
  type RecoverUnmarkOptions,
} from './commands/recover.js';
import { runSchema } from './commands/schema.js';
import { runSpecKitProduct } from './commands/speckit-product.js';
import { runTemplate } from './commands/template.js';
import { runValidate } from './commands/validate.js';
import {
  runSpecsCheck,
  runSpecsEnable,
  runSpecsNext,
  runSpecsRecord,
  runSpecsRemove,
  runSpecsShow,
  runSpecsSort,
  runSpecsStatus,
  type SpecsRecordOptions,
} from './commands/specs.js';
import { CliError, exitCodes, type CliIo } from './context.js';

const cliPackage = createRequire(import.meta.url)('../package.json') as { version: string };

const collect = (value: string, previous: string[]) => [...previous, value];

export function buildProgram(io: CliIo, capture: { code: number }): Command {
  const program = new Command('prodshape');
  program.addOption(
    new Option(
      '--serialization-version <version>',
      'select the PDaC serialization contract',
    ).choices(['v1alpha1', 'v1alpha2']),
  );
  program.addOption(
    new Option(
      '--spec-version <version>',
      'select the PDaC specification version (default: 0.2.0 for v1alpha1, 0.3.0 for v1alpha2)',
    ).choices([...specVersions]),
  );
  program.option(
    '--current-evidence <path>',
    'include an explicitly current external evidence document (repeatable)',
    (value: string, previous: string[]) => [...previous, value],
    [],
  );
  program.hook('preAction', () => {
    const spec = program.opts()['specVersion'] as SpecVersion | undefined;
    const serialization = program.opts()['serializationVersion'] as string | undefined;
    // An inconsistent explicit pair is an invalid invocation, rejected before any repository is
    // read. A pair inconsistent with the configuration file is PRODUCT050 at configuration load.
    if (spec && serialization && serializationOf(spec) !== serialization) {
      throw new CliError(
        `Specification ${spec} uses serialization ${serializationOf(spec)}, not ${serialization}`,
        exitCodes.invalidInvocation,
      );
    }
    io.specVersion = spec;
    // A specification version alone selects its serialization too, so every command (schema,
    // init, evidence) sees one coherent pair rather than a v1alpha1 default beneath a v0.5 claim.
    io.serializationVersion =
      program.opts()['serializationVersion'] ?? (spec ? serializationOf(spec) : undefined);
    io.currentEvidence = program.opts()['currentEvidence'];
  });
  program
    .description('ProductShape - the reference implementation of Product Definition as Code')
    .version(cliPackage.version, '-v, --version', 'output the version number')
    .exitOverride()
    .configureOutput({
      writeOut: (str) => io.out(str.trimEnd()),
      writeErr: (str) => io.err(str.trimEnd()),
    });

  program
    .command('validate')
    .description('Validate the current product model')
    .option('--format <format>', 'output format: text or json', 'text')
    .option('--write-generated', 'refresh the generated outputs from this run')
    .option('--root <dir>', 'product repository root (default: discovered upward from cwd)')
    .option(
      '--consumers <path>',
      'also verify the citations of the consumer documents under this path; their defects join the verdict',
    )
    .action(
      async (options: {
        format: 'text' | 'json';
        writeGenerated?: boolean;
        root?: string;
        consumers?: string;
      }) => {
        capture.code = await runValidate(io, options);
      },
    );

  const speckitProduct = program
    .command('speckit-product')
    .description('Run the deterministic ProductShape PRODUCT adapter used by Spec Kit');
  speckitProduct
    .command('create')
    .argument('<name>', 'named Spec Kit Product Change')
    .option('--initial', 'scaffold the reserved CHG-INITIAL baseline change')
    .option('--format <format>', 'text or json', 'text')
    .action(async (name: string, options: { initial?: boolean; format?: string }) => {
      capture.code = await runSpecKitProduct(io, 'create', name, options);
    });
  speckitProduct
    .command('refine')
    .argument('<name>', 'named Spec Kit Product Change')
    .option(
      '--input <file>',
      'JSON refinement: rationale, open questions, out of scope, checked and excluded ids',
    )
    .option('--note <text>', 'append working memory to proposal.md')
    .option('--format <format>', 'text or json', 'text')
    .action(async (name: string, options: { input?: string; note?: string; format?: string }) => {
      capture.code = await runSpecKitProduct(io, 'refine', name, options);
    });
  for (const action of ['validate', 'apply', 'archive'] as const) {
    speckitProduct
      .command(action)
      .argument('<name>', 'named Spec Kit Product Change')
      .option('--dry-run', 'preflight apply without writing')
      .option('--format <format>', 'text or json', 'text')
      .action(async (name: string, options: { dryRun?: boolean; format?: string }) => {
        capture.code = await runSpecKitProduct(io, action, name, options);
      });
  }
  speckitProduct
    .command('recover-start')
    .requiredOption('--session <id>', 'recovery session id')
    .option('--format <format>', 'text or json', 'text')
    .action(async (options: { session: string; format?: string }) => {
      capture.code = await runSpecKitProduct(io, 'recover-start', undefined, options);
    });
  speckitProduct
    .command('recover-next')
    .option('--session <id>', 'recovery session id')
    .option('--limit <n>', 'maximum evidence items')
    .option('--format <format>', 'text or json', 'text')
    .action(async (options: { session?: string; limit?: string; format?: string }) => {
      capture.code = await runSpecKitProduct(io, 'recover-next', undefined, options);
    });
  speckitProduct
    .command('recover-record')
    .requiredOption('--session <id>', 'recovery session id')
    .requiredOption('--input <file>', 'JSON file containing one bounded recovery batch')
    .option('--format <format>', 'text or json', 'text')
    .action(async (options: { session: string; input: string; format?: string }) => {
      capture.code = await runSpecKitProduct(io, 'recover-record', undefined, options);
    });
  speckitProduct
    .command('recover-candidate')
    .requiredOption('--session <id>', 'recovery session id')
    .requiredOption('--path <path>', 'candidate path under the recovery proposed directory')
    .requiredOption('--file <file>', 'source Markdown file')
    .option('--format <format>', 'text or json', 'text')
    .action(async (options: { session: string; path: string; file: string; format?: string }) => {
      capture.code = await runSpecKitProduct(io, 'recover-candidate', undefined, options);
    });
  speckitProduct
    .command('recover-round')
    .requiredOption('--session <id>', 'recovery session id')
    .option('--limit <n>', 'maximum evidence items in the next recommendation')
    .option('--format <format>', 'text or json', 'text')
    .action(async (options: { session: string; limit?: string; format?: string }) => {
      capture.code = await runSpecKitProduct(io, 'recover-round', undefined, options);
    });

  program
    .command('init')
    .description('Initialize Product Definition as Code in this repository')
    .option('--ai <providers>', 'comma-separated AI integrations: claude, copilot, codex, opencode')
    .option('--sdd <framework>', 'SDD framework: openspec, kiro, speckit, or none to skip')
    .option(
      '--full',
      'install the full reference profile: per-kind model layout, change archives and templates',
    )
    .option('--force', 'overwrite existing files')
    .option('--flat', 'with --full, scaffold the model directory without per-kind subdirectories')
    .option('--shorthand', 'also generate the /ps:<name> aliases for /product:<name>')
    .option(
      '--gitignore',
      'add the regenerable-output rules to .gitignore (asked when interactive)',
    )
    .option('--dry-run', 'report what init would do, without writing anything')
    .action(
      async (options: {
        ai?: string;
        sdd?: string;
        full?: boolean;
        force?: boolean;
        flat?: boolean;
        shorthand?: boolean;
        gitignore?: boolean;
        dryRun?: boolean;
      }) => {
        capture.code = await runInit(io, options);
      },
    );

  const integration = program
    .command('integration')
    .description('Manage generated AI provider integrations');
  integration
    .command('add')
    .description(
      'Install a provider integration (claude, copilot, codex, opencode, openspec, speckit)',
    )
    .argument('<provider>', 'provider name')
    .option('--force', 'overwrite existing unmanaged or hand-edited files')
    .option('--dry-run', 'report what would change without writing anything')
    .action(async (provider: string, options: { force?: boolean; dryRun?: boolean }) => {
      capture.code = await runIntegrationAdd(io, provider, options);
    });
  integration
    .command('update')
    .description('Regenerate all installed integrations (--check detects drift only)')
    .option('--check', 'detect drift without writing')
    .option('--force', 'regenerate even over hand-edited managed files')
    .option(
      '--apply-id-migration',
      'consent to the one-time removal of numeric ID suffixes (otherwise a terminal asks and scripts change nothing)',
    )
    .action(async (options: { check?: boolean; force?: boolean; applyIdMigration?: boolean }) => {
      capture.code = await runIntegrationUpdate(io, options);
    });
  integration
    .command('check')
    .description('Check the health of installed integrations')
    .action(async () => {
      capture.code = await runIntegrationCheck(io);
    });
  integration
    .command('remove')
    .description('Remove a provider integration and its managed files')
    .argument('<provider>', 'provider name')
    .option('--dry-run', 'report what would be removed without deleting anything')
    .option('--force', 'also remove managed files that were modified by hand')
    .action(async (provider: string, options: { dryRun?: boolean; force?: boolean }) => {
      capture.code = await runIntegrationRemove(io, provider, options);
    });

  program
    .command('doctor')
    .description('Check repository structure, configuration and managed files')
    .action(async () => {
      capture.code = await runDoctorCommand(io);
    });

  const change = program
    .command('change')
    .description('Elaborate, validate and apply Product Changes');
  change
    .command('create')
    .description('Scaffold a draft Product Change under changes/active/')
    .argument('<id>', 'change ID (e.g. CHG-ADD-CITE)')
    .option('--title <title>', 'change title (default: derived from the ID)')
    .option('--format <format>', 'output format: text or json', 'text')
    .action(async (id: string, options: { title?: string; format: 'text' | 'json' }) => {
      capture.code = await runChangeCreate(io, id, options);
    });
  change
    .command('validate')
    .description('Validate live Product Changes as overlays on the baseline')
    .argument('[id]', 'change ID (e.g. CHG-ADD-CITE); omit to validate every live change')
    .option('--format <format>', 'output format: text or json', 'text')
    .option('--root <dir>', 'product repository root (default: discovered upward from cwd)')
    .option(
      '--consumers <path>',
      'also verify the citations of the consumer documents under this path; their defects join the verdict',
    )
    .action(
      async (
        id: string | undefined,
        options: { format: 'text' | 'json'; root?: string; consumers?: string },
      ) => {
        capture.code = await runChangeValidate(io, id, options);
      },
    );
  change
    .command('list')
    .description('List live Product Changes')
    .option('--all', 'include the completed, rejected and superseded change history')
    .option('--format <format>', 'output format: text or json', 'text')
    .action(async (options: { all?: boolean; format: 'text' | 'json' }) => {
      capture.code = await runChangeList(io, options);
    });
  change
    .command('apply')
    .description('Apply an approved Product Change to the model (never commits, never merges)')
    .argument('<id>', 'change ID (e.g. CHG-ADD-CITE)')
    .option('--dry-run', 'print the plan and the product diff without writing anything')
    .option('--format <format>', 'output format: text or json', 'text')
    .action(async (id: string, options: { dryRun?: boolean; format: 'text' | 'json' }) => {
      capture.code = await runChangeApply(io, id, options);
    });
  change
    .command('archive')
    .description('File a rejected or superseded change into the change history')
    .argument('<id>', 'change ID (e.g. CHG-ADD-CITE)')
    .option('--format <format>', 'output format: text or json', 'text')
    .action(async (id: string, options: { format: 'text' | 'json' }) => {
      capture.code = await runChangeArchive(io, id, options);
    });

  program
    .command('graph')
    .description('Compile the product graph and write generated outputs')
    .option(
      '--format <format>',
      'output format: summary, json, mermaid or html (the Product Explorer page)',
      'summary',
    )
    .option('--product-name <name>', 'name shown in the generated Product Explorer title')
    .option('--product-url <url>', 'destination for the ProductShape attribution link')
    .option(
      '--evidence <path>',
      'with --format html: show recorded test results from this evidence document (repeatable; PDaC 0.5.0)',
      (value: string, previous: string[]) => [...previous, value],
      [],
    )
    .option(
      '--evidence-from-config',
      'with --format html: show recorded test results from extensions.prodshape.evidence.paths',
    )
    .option(
      '--evidence-status <statuses>',
      'with --evidence: artifact statuses to show results for, comma-separated (default: active)',
    )
    .option(
      '--citations',
      'with --format html: show which artifacts are cited, as citations coverage reports',
    )
    .option(
      '--code <path>',
      'with --citations: also look for artifact IDs in the source files under this path (repeatable)',
      collect,
      [],
    )
    .option(
      '--tests <path>',
      'with --citations: also look for artifact IDs in the test files under this path (repeatable)',
      collect,
      [],
    )
    .action(
      async (options: {
        format: 'summary' | 'json' | 'mermaid' | 'html';
        productName?: string;
        productUrl?: string;
        evidence: string[];
        evidenceFromConfig?: boolean;
        evidenceStatus?: string;
        citations?: boolean;
        code: string[];
        tests: string[];
      }) => {
        capture.code = await runGraph(io, { ...options, productVersion: cliPackage.version });
      },
    );

  program
    .command('cite')
    .description('Emit a citation record for a product artifact')
    .requiredOption('--id <id>', 'target artifact ID')
    .option('--digest <digest>', 'content digest (sha256:<hex>); required unless --file is given')
    .option('--file <path>', 'compute the digest from this file')
    .option('--anchor <anchor>', 'verification scenario id within the target artifact')
    .option('--form <form>', 'citation form: payload or sidecar-ledger', 'payload')
    .option(
      '--to <file>',
      'record the citation in the sidecar of this code or test file (<name>.citations.yml beside it)',
    )
    .option('--dry-run', 'with --to: show the sidecar without writing it')
    .action(
      async (options: {
        id: string;
        digest?: string;
        file?: string;
        anchor?: string;
        form: 'payload' | 'inline' | 'marker-block' | 'sidecar-ledger';
        to?: string;
        dryRun?: boolean;
      }) => {
        capture.code = await runCite(io, options);
      },
    );

  program
    .command('context')
    .description('Render a bounded, cited context projection for delivery intake')
    .argument('<ids...>', 'artifact IDs the delivery work implements')
    .option('--depth <depth>', 'related-artifact traversal depth', '1')
    .option('--format <format>', 'output format: markdown or json', 'markdown')
    .option('--root <dir>', 'product repository root (default: discovered upward from cwd)')
    .action(
      async (
        ids: string[],
        options: { depth?: string; format: 'markdown' | 'json'; root?: string },
      ) => {
        capture.code = await runContext(io, ids, options);
      },
    );

  const specs = program
    .command('specs')
    .description('Keep the product model as the only permanent description of behaviour');
  const specFormat = ['--format <format>', 'output format: text or json', 'text'] as const;
  specs
    .command('status')
    .description('Show the permanent specs this repository keeps, by area')
    .option('--all', 'list every spec')
    .option(...specFormat)
    .action(async (options: { all?: boolean; format: 'text' | 'json' }) => {
      capture.code = await runSpecsStatus(io, options);
    });
  specs
    .command('next')
    .description('Propose one spec to retire and say why')
    .option(...specFormat)
    .action(async (options: { format: 'text' | 'json' }) => {
      capture.code = await runSpecsNext(io, options);
    });
  specs
    .command('show')
    .description('Show the parts of one spec and where each one went')
    .argument('<name>', 'spec name, e.g. lists or openspec:lists')
    .option('--pending', 'only the parts without a place')
    .option('--part <ids>', 'show the text of these parts, e.g. R1.S2 or R3.* (comma-separated)')
    .option(...specFormat)
    .action(
      async (
        name: string,
        options: { pending?: boolean; part?: string; format: 'text' | 'json' },
      ) => {
        capture.code = await runSpecsShow(io, name, options);
      },
    );
  specs
    .command('sort')
    .description('Record what a person said a spec is, before the detailed work')
    .argument('<names...>', 'spec names')
    .requiredOption('--as <kind>', 'product, engineering, duplicate or obsolete')
    .option('--reason <text>', 'why (required for duplicate and obsolete)')
    .action(async (names: string[], options: { as: string; reason?: string }) => {
      capture.code = await runSpecsSort(io, names, options);
    });
  specs
    .command('record')
    .description('Record where parts of one spec went')
    .argument('<name>', 'spec name')
    .option('--part <ids>', 'parts, e.g. R1.S2 or R3.* (comma-separated)')
    .option('--all-pending', 'every pending part of a spec that is not sorted as product')
    .requiredOption('--as <outcome>', 'model, architecture, issue or dropped')
    .option(
      '--ref <ref>',
      'artifact ID, architecture document or issue (repeatable)',
      (value: string, previous: string[]) => [...previous, value],
      [],
    )
    .option(
      '--test <file>',
      'with --as model: a test that cites the artifact (repeatable)',
      (value: string, previous: string[]) => [...previous, value],
      [],
    )
    .option('--untested <reason>', 'with --as model: why no test applies')
    .option('--reason <text>', 'why (required for dropped), or what the named test leaves out')
    .action(async (name: string, options: SpecsRecordOptions) => {
      capture.code = await runSpecsRecord(io, name, options);
    });
  specs
    .command('remove')
    .description('Delete one spec whose every part has a place')
    .argument('<name>', 'spec name')
    .option('--dry-run', 'show what would be deleted without deleting it')
    .action(async (name: string, options: { dryRun?: boolean }) => {
      capture.code = await runSpecsRemove(io, name, options);
    });
  specs
    .command('enable')
    .description('Turn the single-source mode on and record the specs that exist')
    .option('--dry-run', 'show what would be written without writing it')
    .action(async (options: { dryRun?: boolean }) => {
      capture.code = await runSpecsEnable(io, options);
    });
  specs
    .command('check')
    .description('Fail on new or changed permanent specs, when the single-source mode is on')
    .option('--base <ref>', 'also fail when the list grew compared with this branch')
    .option(...specFormat)
    .action(async (options: { base?: string; format: 'text' | 'json' }) => {
      capture.code = await runSpecsCheck(io, options);
    });

  const citations = program
    .command('citations')
    .description('Verify citations in consumer documents against the product model');
  citations
    .command('verify')
    .description('Scan consumer documents and report citation statuses')
    .argument('[target]', 'consumer documents root (default: citations.consumer-roots)')
    .option('--format <format>', 'output format: text or json', 'text')
    .option('--root <dir>', 'product repository root (default: discovered upward from cwd)')
    .option('--provider <provider>', 'provider-aware verification (openspec, speckit)')
    .option('--change <name>', 'limit to one change or feature (with --provider)')
    .option(
      '--include-archived',
      'hold archived OpenSpec changes to the full gate instead of warnings (with --provider openspec)',
    )
    .action(
      async (
        target: string | undefined,
        options: {
          format: 'text' | 'json';
          root?: string;
          provider?: string;
          change?: string;
          includeArchived?: boolean;
        },
      ) => {
        capture.code = await runCitationsVerify(io, target, options);
      },
    );
  citations
    .command('coverage')
    .description(
      'Report which product artifacts are cited and which are not (derived, read-only; not a statement about implementation)',
    )
    .option('--format <format>', 'output format: text, json or markdown', 'text')
    .option(
      '--status <statuses>',
      'artifact statuses to include, comma-separated: active, draft, deprecated, retired',
      'active,draft',
    )
    .option(
      '--kind <kinds>',
      'artifact kinds to include, comma-separated (default: use cases, requirements, rules, constraints and structured behaviours)',
    )
    .option(
      '--code <path>',
      'also look for artifact IDs in the source files under this path (repeatable)',
      collect,
      [],
    )
    .option(
      '--tests <path>',
      'also look for artifact IDs in the test files under this path (repeatable)',
      collect,
      [],
    )
    .option('--root <dir>', 'product repository root (default: discovered upward from cwd)')
    .action(async (options: CitationCoverageOptions) => {
      capture.code = await runCitationsCoverage(io, options);
    });

  program
    .command('drift')
    .description('List recorded product-definition drift warnings in consumer documents')
    .argument('[target]', 'consumer documents root (default: citations.consumer-roots)')
    .option('--format <format>', 'output format: text or json', 'text')
    .option('--root <dir>', 'product repository root (default: discovered upward from cwd)')
    .option(
      '--provider <provider>',
      'provider-aware enumeration (openspec, speckit), archived included',
    )
    .action(
      async (
        target: string | undefined,
        options: { format: 'text' | 'json'; root?: string; provider?: string },
      ) => {
        capture.code = await runDrift(io, target, options);
      },
    );

  program
    .command('inspect')
    .description('Inspect one artifact by ID')
    .argument('<id>', 'artifact ID')
    .option('--format <format>', 'output format: text or json', 'text')
    .action(async (id: string, options: { format: 'text' | 'json' }) => {
      capture.code = await runInspect(io, id, options);
    });

  program
    .command('fix')
    .description('Apply a mechanical, idempotent repair to the product model')
    .option('--filenames', 'rename artifact files to match their ID casing (resolves PRODUCT101)')
    .option(
      '--id-suffixes',
      'plan the one-time removal of numeric ID suffixes (asks before applying; see --apply-id-migration)',
    )
    .option(
      '--apply-id-migration',
      'with --id-suffixes: consent to apply the migration without being asked',
    )
    .option('--dry-run', 'report what would change; exits 1 when anything would')
    .option('--format <format>', 'output format: text or json', 'text')
    .action(
      async (options: {
        filenames?: boolean;
        idSuffixes?: boolean;
        applyIdMigration?: boolean;
        dryRun?: boolean;
        format: 'text' | 'json';
      }) => {
        capture.code = await runFix(io, options);
      },
    );

  program
    .command('template')
    .description('Print a bundled authoring template to stdout (no argument lists the kinds)')
    .argument('[kind]', 'artifact kind (e.g. actor, functional-requirement, product-change)')
    .action(async (kind: string | undefined) => {
      capture.code = await runTemplate(io, kind);
    });

  program
    .command('schema')
    .description('Print the allowed frontmatter for a document kind')
    .argument('[kind]', 'document kind or ID prefix; omit to list every kind')
    .option('--format <format>', 'output format: text or json', 'text')
    .action(async (kind: string | undefined, options: { format: 'text' | 'json' }) => {
      capture.code = await runSchema(io, kind, options);
    });

  const recover = program
    .command('recover')
    .description(
      'Track a recovery session that rebuilds a product definition from an existing system (the recover-product skill does the semantic work)',
    );
  const sessionOption = [
    '--session <id>',
    'recovery session id (defaults to the only session)',
  ] as const;
  const formatOption = ['--format <format>', 'output format: text or json', 'text'] as const;
  recover
    .command('start')
    .description('Start a recovery session: inventory the authorised evidence and checkpoint it')
    .option('--brief <file>', 'recovery brief (YAML) declaring scope, sources and boundaries')
    .option('--session <id>', 'session id (defaults to session-001, session-002, ...)')
    .option(...formatOption)
    .action(async (options: RecoverStartOptions) => {
      capture.code = await runRecoverStart(io, options);
    });
  recover
    .command('status')
    .description('Coverage, open work and completion criteria of a session')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverFormatOptions) => {
      capture.code = await runRecoverStatus(io, options);
    });
  recover
    .command('next')
    .description('The next bounded batch of pending evidence to process')
    .option(...sessionOption)
    .option('--limit <n>', 'batch size (defaults to the brief batch-size)')
    .option(...formatOption)
    .action(async (options: RecoverNextOptions) => {
      capture.code = await runRecoverNext(io, options);
    });
  recover
    .command('mark')
    .description('Record how a source (or one of its sections) was classified')
    .option('--source <id-or-path>', 'evidence id, path, url or title')
    .option('--sources <ids>', 'comma-separated evidence ids for one identical bulk finding')
    .option(
      '--glob <glob>',
      'glob over inventoried paths selecting pending sources for one identical bulk finding (repeatable)',
      (value: string, previous: string[] = []) => [...previous, value],
    )
    .option(
      '--as <classification>',
      'represented, duplicate, contradiction, question, out-of-scope or no-product-intent',
    )
    .option(
      '--artifacts <ids>',
      'comma-separated candidate artifact IDs (represented, duplicate); quote the list on PowerShell',
    )
    .option('--question <id>', 'linked question id (question, contradiction)')
    .option('--reason <text>', 'required for out-of-scope, no-product-intent and --exclude')
    .option('--note <text>', 'free-form note; required for contradiction')
    .option('--complete', 'declare the source fully classified (requires at least one finding)')
    .option('--exclude', 'take the source out of scope entirely (requires --reason)')
    .option(
      '--accept-changed',
      'refresh the digest of a changed source and drop invalidated findings',
    )
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverMarkOptions) => {
      capture.code = await runRecoverMark(io, options);
    });
  recover
    .command('unmark')
    .description('Retract findings recorded on a source, returning it to pending')
    .requiredOption('--source <id-or-path>', 'evidence id, path, url or title')
    .option('--last', 'retract the most recently recorded finding')
    .option('--index <n>', 'retract the finding at this 1-based position')
    .option('--all', 'retract every finding')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverUnmarkOptions) => {
      capture.code = await runRecoverUnmark(io, options);
    });
  const evidence = recover
    .command('evidence')
    .description('Manage external and user-provided evidence');
  evidence
    .command('add')
    .description('Register an external or user-provided source (externals need --authorized)')
    .option('--url <url>', 'online resource the user explicitly authorised')
    .option('--file <path>', 'file outside the inventoried roots')
    .option('--text <text>', 'inline user-relayed knowledge, stored in the session directory')
    .option('--title <title>', 'human-readable name for the source')
    .option('--authorized', 'record that the user explicitly authorised this external source')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverEvidenceAddOptions) => {
      capture.code = await runRecoverEvidenceAdd(io, options);
    });
  evidence
    .command('snapshot')
    .description('Freeze fetched external content into the session so its hash is checkable')
    .argument('<evidence-id>', 'evidence id (E-0001, ...)')
    .option('--file <path>', 'file holding the fetched content')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (evidenceId: string, options: { file?: string } & RecoverFormatOptions) => {
      capture.code = await runRecoverEvidenceSnapshot(io, evidenceId, options);
    });
  evidence
    .command('list')
    .description('List the full evidence inventory')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverFormatOptions) => {
      capture.code = await runRecoverEvidenceList(io, options);
    });
  const lead = recover.command('lead').description('Track search leads until each is resolved');
  lead
    .command('add')
    .description('Record a lead discovered while processing evidence')
    .option('--description <text>', 'what to look for and why')
    .option('--source <id>', 'evidence id or origin of the lead')
    .option('--kind <kind>', 'repo, external or user', 'repo')
    .option(...sessionOption)
    .option(...formatOption)
    .action(
      async (
        options: { description?: string; source?: string; kind?: string } & RecoverFormatOptions,
      ) => {
        capture.code = await runRecoverLeadAdd(io, options);
      },
    );
  lead
    .command('resolve')
    .description('Resolve a lead with what it turned up')
    .argument('<lead-id>', 'lead id (L-0001, ...)')
    .option('--resolution <text>', 'what following the lead produced')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (leadId: string, options: { resolution?: string } & RecoverFormatOptions) => {
      capture.code = await runRecoverLeadResolve(io, leadId, options);
    });
  lead
    .command('list')
    .description('List leads')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverFormatOptions) => {
      capture.code = await runRecoverLeadList(io, options);
    });
  const question = recover
    .command('question')
    .description('Track questions for the user and their answers');
  question
    .command('add')
    .description('Record a question only the user can settle')
    .option('--text <text>', 'the question')
    .option('--context <text>', 'evidence summary behind the question')
    .option(
      '--option <option>',
      'a possible answer (repeatable)',
      (value: string, all: string[]) => [...all, value],
      [] as string[],
    )
    .option('--recommendation <text>', 'recommended interpretation, when the evidence supports one')
    .option(...sessionOption)
    .option(...formatOption)
    .action(
      async (
        options: {
          text?: string;
          context?: string;
          option?: string[];
          recommendation?: string;
        } & RecoverFormatOptions,
      ) => {
        capture.code = await runRecoverQuestionAdd(io, options);
      },
    );
  question
    .command('answer')
    .description('Record the user answer to a question')
    .argument('<question-id>', 'question id (Q-0001, ...)')
    .option('--answer <text>', 'the user answer, verbatim where possible')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (questionId: string, options: { answer?: string } & RecoverFormatOptions) => {
      capture.code = await runRecoverQuestionAnswer(io, questionId, options);
    });
  question
    .command('defer')
    .description('Defer a question explicitly instead of leaving it open')
    .argument('<question-id>', 'question id (Q-0001, ...)')
    .option('--reason <text>', 'why the question can wait, and for whom')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (questionId: string, options: { reason?: string } & RecoverFormatOptions) => {
      capture.code = await runRecoverQuestionDefer(io, questionId, options);
    });
  question
    .command('list')
    .description('List questions')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverFormatOptions) => {
      capture.code = await runRecoverQuestionList(io, options);
    });
  recover
    .command('family')
    .description('Record that an artifact family was probed and yielded no candidates')
    .argument(
      '<family>',
      'actor, journey, use-case, business-rule, domain-term, bounded-context, functional-requirement, quality-requirement, constraint or structured-behaviour',
    )
    .option('--none-found', 'the probe found no candidates of this family')
    .option('--note <text>', 'what was searched to conclude that')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (family: string, options: RecoverFamilyOptions) => {
      capture.code = await runRecoverFamily(io, family, options);
    });
  recover
    .command('check')
    .description(
      'Re-hash evidence, detect drift, confirm all output stayed inside CHG-INITIAL and revalidate the overlay',
    )
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverFormatOptions) => {
      capture.code = await runRecoverCheck(io, options);
    });
  recover
    .command('report')
    .description('Write the final recovery report into the session directory')
    .option(...sessionOption)
    .option(...formatOption)
    .action(async (options: RecoverFormatOptions) => {
      capture.code = await runRecoverReport(io, options);
    });
  program
    .command('impact')
    .description('Analyze structural impact of one artifact')
    .argument('<id>', 'artifact ID')
    .option('--depth <depth>', 'maximum traversal depth')
    .option('--direction <direction>', 'incoming, outgoing or both', 'both')
    .option('--format <format>', 'output format: text or json', 'text')
    .option(
      '--consumers',
      'also list the specifications, code and tests that cite the artifact or what its change puts in question',
    )
    .option(
      '--code <path>',
      'with --consumers: also look for artifact IDs in the source files under this path (repeatable)',
      collect,
      [] as string[],
    )
    .option(
      '--tests <path>',
      'with --consumers: also look for artifact IDs in the test files under this path (repeatable)',
      collect,
      [] as string[],
    )
    .action(
      async (
        id: string,
        options: {
          depth?: string;
          direction: string;
          format: 'text' | 'json';
          consumers?: boolean;
          code: string[];
          tests: string[];
        },
      ) => {
        capture.code = await runImpact(io, id, options);
      },
    );

  const evidenceCommand = program
    .command('evidence')
    .description('Inspect claims from external verification providers');
  evidenceCommand
    .command('verify')
    .argument('<paths...>', 'explicit evidence JSON documents')
    .option('--format <format>', 'text or json', 'text')
    .action(async (paths: string[], options: { format: 'text' | 'json' }) => {
      capture.code = await runEvidenceVerify(io, paths, options);
    });
  evidenceCommand
    .command('coverage')
    .description(
      'Report the recorded test results per verification entry (PDaC 0.5.0 coverage view; derived, read-only, not proof)',
    )
    .option('--format <format>', 'text, json, markdown or html (html needs --output)', 'text')
    .option(
      '--evidence <path>',
      'an evidence document to read (repeatable); replaces extensions.prodshape.evidence.paths',
      (value: string, previous: string[]) => [...previous, value],
      [],
    )
    .option(
      '--status <statuses>',
      'artifact statuses to include, comma-separated: active, draft, deprecated, retired',
      'active',
    )
    .option(
      '--scope <ids>',
      'limit the view to these artifact IDs and what derives from them (repeatable or comma-separated); a partial view, not a verdict on the rest',
      (value: string, previous: string[]) => [...previous, value],
      [],
    )
    .option('--output <file>', 'write the result to this file instead of standard output')
    .option('--explorer-url <url>', 'base URL of the published Product Explorer, for page links')
    .option('--root <dir>', 'product repository root (default: discovered upward from cwd)')
    .action(async (options: CoverageOptions) => {
      capture.code = await runEvidenceCoverage(io, options);
    });
  return program;
}

/** Run the CLI and return the documented exit code. */
export async function runCli(argv: string[], io: CliIo): Promise<number> {
  const capture = { code: exitCodes.success };
  const program = buildProgram(io, capture);
  try {
    await program.parseAsync(argv, { from: 'user' });
    return capture.code;
  } catch (error) {
    if (error instanceof CliError) {
      io.err(`error: ${error.message}`);
      return error.exitCode;
    }
    if (error instanceof CommanderError) {
      // Help/version display exits successfully; parse errors are invalid invocations.
      if (error.exitCode === 0) return exitCodes.success;
      return exitCodes.invalidInvocation;
    }
    io.err(
      `internal error: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
    );
    return exitCodes.internalFailure;
  }
}
