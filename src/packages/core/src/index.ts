export {
  productArtifactTypes,
  productArtifactIdPattern,
  markdownDocumentTypes,
  idPrefixByType,
  idPrefixFor,
  modelSubdirByType,
  requiredBodySections,
  expectedFileName,
  isMarkdownDocumentType,
  isProductArtifactType,
} from './artifact.js';
export type { ProductArtifactType, MarkdownDocumentType, ParsedArtifact } from './artifact.js';
export { appliedArtifacts, executeApply, planApply, preflightApply, withStatus } from './apply.js';
export type {
  ApplyAction,
  ApplyPlan,
  PlanApplyOptions,
  ProductDiff,
  ProductDiffEntry,
  ProductDiffKind,
} from './apply.js';
export { checkRequiredBodySections } from './body-sections.js';
export { discoverChanges, loadChange } from './changes.js';
export type { ChangeOperations, LoadedChange } from './changes.js';
export {
  INITIAL_CHANGE_ID,
  NO_BASELINE_REVISION,
  defaultChangeTitle,
  scaffoldChangeDocument,
} from './change-scaffold.js';
export { configVersion, defaultConfig, loadConfig, parseConfig } from './config.js';
export type { ConfigResult, ProductConfig } from './config.js';
export {
  blockingDiagnostics,
  codes,
  compareCodePoints,
  dedupeDiagnostics,
  sortDiagnostics,
} from './diagnostics.js';
export type { Diagnostic, DiagnosticSeverity } from './diagnostics.js';
export {
  buildArtifactIndex,
  buildCitationIndex,
  computeAffectedCitations,
  consumersOfSidecar,
  isCitationSidecar as isSidecarPath,
  recordInSidecar,
  sidecarPathFor,
  discoverConsumerDocs,
  emitCitation,
  parseCitations,
  scanCitations,
  verifyCitation,
  verifyCitations,
} from './citations.js';
export type {
  AffectedCitation,
  CitationRecord,
  CitationStatus,
  CitationVerification,
  CiteOptions,
} from './citations.js';
export { parseDriftFile, parseDriftMarkers, scanDriftMarkers } from './drift.js';
export type { DriftRecord } from './drift.js';
export {
  classifyConsumerDocument,
  classifyConsumerDocuments,
  extractScopeDeclaration,
} from './consumers.js';
export type {
  ClassifiedConsumerDocument,
  ConsumerDocument,
  ConsumerDocumentEnumeration,
  ConsumerScopeState,
  EnumerateConsumerDocumentsOptions,
  ScopeDeclaration,
  ScopeDeclarationValue,
  SddIntegrationProvider,
} from './consumers.js';
export { contentDigest, contentDigestBytes, normalizeToLf } from './digest.js';
export {
  applyFilenameFixes,
  applyFilenameRecovery,
  discoverFixTempFiles,
  fixTempSuffix,
  planFilenameFixes,
  planFilenameRecovery,
  recoverFilenameFixes,
} from './fix-filenames.js';
export type {
  FilenameBlockReason,
  FilenameFix,
  FilenamePlan,
  FilenameRecovery,
  FilenameRecoveryPlan,
  RenameFs,
} from './fix-filenames.js';
export {
  describeAllKinds,
  describeKind,
  frontmatterTableHeader,
  renderKindMarkdownTable,
  renderKindText,
} from './frontmatter-reference.js';
export type { FieldDescriptor, FieldKind, KindDescriptor } from './frontmatter-reference.js';
export {
  gitHead,
  gitHolds,
  gitMergeBase,
  gitRevisionExists,
  gitShow,
  gitShowBytes,
} from './git.js';
export {
  checkSpecs,
  currentRecord,
  divideSpecDocument,
  listSpecs,
  parseSpecKinds,
  parseSpecList,
  parseSpecProgress,
  progressPath,
  relatedSpecs,
  renderSpecKinds,
  renderSpecList,
  renderSpecProgress,
  SPEC_KINDS_PATH,
  SPEC_LIST_PATH,
  specAreas,
  specDigest,
  specKey,
  specKinds,
  specOutcomes,
  specText,
} from './specs.js';
export type {
  LoadedSpec,
  PartRecord,
  SpecKind,
  SpecKinds,
  SpecLineKind,
  SpecLineReader,
  SpecList,
  SpecOutcome,
  SpecPart,
  SpecProblem,
  SpecProblemKind,
  SpecProgress,
  SpecState,
  SpecUnit,
} from './specs.js';
export { compileGraph, ownedTerms } from './graph.js';
export type { GraphNode, ProductGraph } from './graph.js';
export { analyzeImpact } from './impact.js';
export type {
  ImpactDirection,
  ImpactEntry,
  ImpactOptions,
  ImpactReport,
  QuestionedEntry,
} from './impact.js';
export { inspectArtifact } from './inspect.js';
export type { InspectReport } from './inspect.js';
export {
  TERMINAL_CHANGE_STATUSES,
  applyHostedProductChange,
  assessHostedProductChange,
  isTerminalChange,
  loadLiveChanges,
  planHostedProductChange,
  validateHostedProductChange,
} from './hosted-product-workflow.js';
export type {
  HostedProductApplyOutcome,
  HostedProductApplyResult,
  HostedProductAssessment,
  HostedProductValidation,
} from './hosted-product-workflow.js';
export { discoverModelFiles, loadArtifactFile, loadModel, toPosixRelative } from './model.js';
export type { LoadedArtifact, LoadedModel } from './model.js';
export {
  applyOverlay,
  validateChange,
  validateConcurrency,
  validateOpenQuestions,
  validateOperations,
} from './overlay.js';
export type { ChangeValidation } from './overlay.js';
export {
  buildGeneratedOutputs,
  buildGraphJson,
  buildIndexJson,
  buildMermaid,
  buildTraceabilityJson,
  graphSchemaId,
  stableJson,
  writeGeneratedOutputs,
} from './outputs.js';
export type { GeneratedOutputs } from './outputs.js';
export {
  defaultRecoveryBrief,
  findingClassifications,
  isValidSessionId,
  nextSequentialId,
  parseRecoveryBrief,
  readRecoverySessionFiles,
  recoveryBriefSchemaId,
  recoveryChangeId,
  recoveryCoverageSchemaId,
  recoveryFormatVersion,
  recoveryInventorySchemaId,
  recoveryLeadsSchemaId,
  recoveryQuestionsSchemaId,
  recoveryStateSchemaId,
  RecoveryStateError,
  sessionFileNames,
  validateRecoveryInventory,
  validateRecoveryLeadsFile,
  validateRecoveryQuestionsFile,
  validateRecoveryState,
  validateSessionConsistency,
  writeJsonAtomic,
  writeRecoverySessionFiles,
} from './recovery.js';
export type {
  EvidenceFinding,
  EvidenceItem,
  EvidenceKind,
  EvidenceStatus,
  FamilyProbe,
  FindingClassification,
  LeadKind,
  LoadedRecoverySession,
  ModelSnapshotEntry,
  RecoveryBrief,
  RecoveryBriefResult,
  RecoveryInventory,
  RecoveryLead,
  RecoveryLeadsFile,
  RecoveryQuestion,
  RecoveryQuestionsFile,
  RecoveryState,
  SecondaryEvidencePolicy,
  ValidationRecord,
} from './recovery.js';
export {
  addEvidence,
  addLead,
  addQuestion,
  answerQuestion,
  assertInitialRecoveryIsLegitimate,
  buildRecoveryReport,
  checkRecoverySession,
  computeCoverage,
  deferQuestion,
  discoverRepositoryEvidence,
  findEvidence,
  listRecoverySessions,
  loadRecoverySession,
  markEvidence,
  markEvidenceBulk,
  markFamilyProbe,
  nextBatch,
  RecoveryUsageError,
  resolveLead,
  resolveSessionId,
  scanCandidates,
  sessionDirRel,
  snapshotEvidence,
  startRecoverySession,
  unmarkEvidence,
  writeRecoveryReport,
} from './recovery-session.js';
export type {
  AddEvidenceOptions,
  CandidateArtifact,
  CompletionCriteria,
  MarkEvidenceOptions,
  MarkEvidenceBulkOptions,
  UnmarkEvidenceOptions,
  RecoveryCheckResult,
  RecoveryClock,
  RecoveryCoverage,
  RecoveryIssue,
  StartRecoveryOptions,
} from './recovery-session.js';
export { mapInOrder } from './map-in-order.js';
export { escapeHtml, renderMarkdown } from './markdown.js';
export { buildExplorerHtml } from './explorer.js';
export {
  computeEvidenceCoverage,
  coverageSchemaId,
  coverageStatement,
  coverageStatuses,
  describeStates,
  entryStateLabels,
  entryStates,
  parseCoverageStatuses,
  resolveCoverageScope,
} from './evidence-coverage.js';
export type {
  CoverageDocument,
  CoverageEntry,
  CoverageInput,
  CoverageReport,
  CoverageResult,
  CoverageScope,
  EntryState,
  RequirementLevelResult,
  RollUp,
} from './evidence-coverage.js';
export { renderCoverageMarkdown, renderCoverageText } from './evidence-coverage-render.js';
export { renderCoverageHtml } from './evidence-coverage-html.js';
export type { CoverageHtmlOptions } from './evidence-coverage-html.js';
export type { ExplorerOptions } from './explorer.js';
export { parseArtifactDocument } from './parse.js';
export type { ParseResult } from './parse.js';
export {
  isNotFound,
  isRepositoryRelativePath,
  joinRepositoryPath,
  readRepositoryFile,
  rejectRepositoryRelativePath,
  removeRepositoryFile,
  renameRepositoryFile,
  repositoryRelativeRootPattern,
  RepositoryPathError,
  resolveInRepository,
  toRepositoryRelative,
  writeRepositoryFile,
} from './repo-path.js';
export type { RepositoryPathRejection } from './repo-path.js';
export { allowedTargets, extractEdges, relationshipSpecs } from './relationships.js';
export type { Edge, RelationshipPolarity, RelationshipSpec } from './relationships.js';
export {
  contractPair,
  findRepositoryRoot,
  openRepository,
  validateBaseline,
} from './repository.js';
export type { BaselineValidation, ProductRepository } from './repository.js';
export { SchemaRegistry } from './schema-registry.js';
export type { RawSchema } from './schema-registry.js';
export { validateModel } from './validate.js';
export type { ContractPair, SerializationVersion, SpecVersion } from './contract.js';
export {
  defaultSpecVersion,
  knowledgeWarningsCoverActiveOnly,
  serializationOf,
  specVersions,
} from './contract.js';
export { productArtifactTypesV2 } from './artifact.js';
export { mergeDiagnosticReports } from './diagnostics.js';
export { scanLiveCitations } from './live-citations.js';
export { isEntryCitation } from './citations.js';
export {
  citationStateLabels,
  citationStates,
  computeCitationCoverage,
  defaultCitationKinds,
  parseCitationKinds,
  renderCitationCoverageMarkdown,
  renderCitationCoverageText,
  scanMentions,
} from './citation-coverage.js';
export type {
  ArtifactMention,
  CitationCoverageArtifact,
  CitationCoverageInput,
  CitationCoverageReport,
  CitationCoverageState,
  CitationStateCounts,
} from './citation-coverage.js';
export { verifyEvidence, loadEvidence } from './verification-evidence.js';
export type { EvidenceEvaluation } from './verification-evidence.js';
export { accountImpact, unresolvedImpactDiagnostics } from './impact-accounting.js';
export type { ImpactCause, ImpactAccounting } from './impact-accounting.js';
export {
  applyIdSuffixMigration,
  computeIdRenames,
  countSuffixedIds,
  hasNumericSuffix,
  planIdSuffixMigration,
  rewriteIds,
  stripNumericSuffix,
} from './id-migration.js';
export type {
  IdCollision,
  IdFileMove,
  IdMigrationOptions,
  IdMigrationPlan,
  IdMigrationResult,
  IdRename,
} from './id-migration.js';
export {
  computeConsumerImpact,
  renderConsumerImpactText,
  type ConsumerImpactReport,
  type ConsumerLead,
} from './consumer-impact.js';
