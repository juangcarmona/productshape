# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

The supported published CLI baseline is `@prodshape/cli@0.32.0`. Every stable public CLI release from `0.1.0` through that baseline is recorded below; package-specific dependency changes remain in each package's changelog.

## [Unreleased]

## [0.32.0]

### Added

- A repository can keep the product model as its **only permanent description of behaviour**. `prodshape specs enable` turns the mode on and records the specs that exist. `prodshape specs check` then fails on a new permanent spec, on changed text in an old one, and on finished work that still has its spec. It works with OpenSpec and Spec Kit, and it is off until you turn it on. See [One source of truth](docs/adoption/single-source.md).
- The `retire-spec` skill (`/product:retire-spec <name>`) retires one spec at a time. It records where each part went, and the CLI refuses to delete a spec while a part has no place. `specs status`, `specs next`, `specs show` and `specs sort` help with a repository that has hundreds.
- `doctor` and `integration update` say how many permanent specs a repository keeps, until it sets `extensions.prodshape.specs.single-source`. The outcome of both commands does not change.

### Changed

- `doctor` fails when `integrations.ai` names an integration that is not installed. Before, it reported a healthy repository whose assistants had no commands or skills. Run the command it shows, or take the name out of the configuration.
- The `explore-product` skill speaks in business language and ends every session with an offer to write a Product Change. The `analyze-product-change` skill recommends exploring first when a request is not clear.

### Fixed

- The order of the graph, impact and Product Explorer output no longer depends on the language of the machine. The order of some lists changes once, when you generate them again.
- `fix --filenames` no longer completes interrupted renames while another file needs attention.
- The frontmatter reference had 14 links to documents that moved to the PDaC specification.

### Upgrade notes

- ProductShape before 0.32 rejects a configuration with `extensions.prodshape.specs`. Update every developer and CI job before you turn the mode on.

## [0.31.0]

### Added

- The Overview of a Product Explorer opens a **context map** from the Bounded Contexts region, on a model with two or more bounded contexts. It draws one box per context with the count of artifacts of each kind that name it, and a numbered line between contexts whose artifacts are related. A number lists its relationships. `v=c` in the address opens it.
- A **status filter** in the header of a Product Explorer shows or hides active, draft, deprecated and retired artifacts on every map, in the artifact list and in search (`t=` in the address). The Reader still shows an artifact of any status with every relationship.
- The **Coverage** and **Citations** switches also mark the Overview map. On the context map each context shows both as a bar.

### Changed

- A Product Explorer hides deprecated and retired artifacts when it opens, and says how many. Turn them on in the status filter.
- The status filter replaces the status choice in the search dialog. Addresses with `s=` still work.
- Coverage marks on use cases and bounded contexts count only artifacts whose status is shown.

### Fixed

- The CLI no longer cuts large output when another process reads it through a pipe. `--format json` reports over 64 KB could arrive incomplete and fail to parse.

## [0.30.0]

### Changed

- A Product Explorer generated with evidence or citations opens with their counts by state in one line above the Overview map. Each count links to its list.
- With **Coverage** on, each artifact on the Focus and Columns maps carries a bar divided between the states of its entries, instead of the count of the most urgent state only.
- "Outdated" and "out of date" are now "Stale" in the evidence and citation coverage views, `impact --consumers` and the Product Explorer. It is the name `citations verify` and the PDaC specification use. JSON output keeps the `outdated` key.

### Fixed

- With the side panel open, the legend of a Product Explorer map no longer breaks into several lines or covers the breadcrumb. It has a line of its own.
- The evidence mark in the header of a Product Explorer opens the recorded test results on the Overview. It opened "No such artifact".

## [0.29.0]

### Added

- `prodshape citations coverage` reports where each use case, requirement, business rule, constraint and structured behaviour is cited: in code or tests, in documents only, out of date, or not at all, as `text`, `json` or `markdown`. An ID in code or tests without a citation is reported as a mention. Active and draft artifacts are counted apart. It reports references, not implementation. See [the reference](docs/specification/citation-coverage.md).
- `prodshape graph --format html --citations` shows the same report in the Product Explorer: counts on the Overview, a Catalog filter, a Citations section in the Reader and a **Citations** switch on the Focus and Columns maps (`o=u` in the address).
- `prodshape graph --evidence-status <statuses>` shows recorded test results in the Product Explorer for other statuses than active, for example `active,draft`.
- `prodshape impact <ID> --consumers` lists the specifications, code and tests that cite the artifact or one its change puts in question. They are leads to review, not a verdict. `--code` and `--tests` also find files that only mention an ID. See [citing from code and tests](docs/specification/citing-from-code.md).
- `prodshape cite --id <ID> --to <file>` records a citation in `<name>.citations.yml` beside a code or test file, with the digest read from the model. The source file is not touched. `--dry-run` shows the result.

### Changed

- The OpenSpec and Spec Kit integrations ask for these sidecars on tests of product behaviour and on source files where a rule is decided, and for a review of the files `impact --consumers` lists. The `bind-consumers` skill can add them to an existing repository. Run `prodshape integration update` to get the new text.

### Fixed

- `prodshape evidence coverage` and the Product Explorer say "Cited in a consumer document, no test evidence" instead of "Cited by code, no test evidence". The citation is often in a specification. Citations inside the product definition no longer count for that text.

## [0.28.1]

### Fixed

- On a narrow screen, the Coverage switch of a Product Explorer map stays inside the bar, its legend has a line of its own and the breadcrumb wraps. The legend covered the breadcrumb, and on a phone the switch went off the edge.

## [0.28.0]

### Added

- `prodshape evidence coverage` implements the optional PDaC 0.5.0 coverage view (RFC 0183). It reports the recorded test results per verification entry as `text`, deterministic `json` (with `contract: { specification, serialization }`), `markdown` or a self-contained `html` page, and is derived and read-only. Requirements and Use Cases show counts of their entries, never a state, score or verdict. It requires `--spec-version 0.5.0`, takes evidence documents from `--evidence` or `extensions.prodshape.evidence.paths`, and shows active artifacts by default (`--status`). `--scope` limits it to a bounded context, Use Case or requirement and what derives from it, as a partial view that says so. It reports recorded results, not proof of implementation. See [the reference](docs/specification/evidence-coverage.md).
- `prodshape graph --format html --evidence <path>` (or `--evidence-from-config`) shows the same recorded test results in the Product Explorer: totals on the Overview, a Recorded test results section in the Reader, and a "Recorded results" Catalog filter. Use Cases and bounded contexts show counts only, and without the option the page carries no evidence data. Requires `--spec-version 0.5.0`.
- On such a page the Focus and Columns maps have a **Coverage** switch (`o=c` in the address). Turned on, each artifact shows one mark with the number of its entries in the most urgent state present, and a legend; the layout does not change and the Overview map has no marks.
- The Product Explorer has a side panel that follows the selected artifact on every view, opened by one header control or `l`. It reads the artifact in Business wording (the former business lens, now for every kind, including who a structured behaviour relates to) or in Model wording (identifier, metadata, typed relationships).
- The Product Explorer draws a domain lifecycle as a state diagram, with a numbered list that states each transition's origins, destination, trigger, actors, rules, use cases and covering behaviours.

### Changed

- Choosing an artifact on a Product Explorer map selects it without leaving the view; choosing it again opens the panel, and a double-click or `f` opens the Focus view. A plain wheel scrolls past the Overview map and pans the other maps; Ctrl or Cmd with the wheel zooms.
- The Product Explorer has a quieter visual style. The Overview opens on the map, with labels at full size and the totals below it. The business lens says "illustrated by" for structured behaviours, never "proved by". Several relationships between the same two artifacts share one line.

### Fixed

- The Product Explorer names, colours and draws the Domain Lifecycle kind, which was shown as an empty square under its raw type name.

## [0.27.0]

### Added

- `--spec-version <0.2.0|0.3.0|0.5.0>` selects the PDaC specification version beside `--serialization-version`. The supported pairs are 0.2.0 with `v1alpha1`, and 0.3.0 and 0.5.0 with `v1alpha2`. An inconsistent or unknown selection stops with exit code 2 before model discovery. Without the option, `v1alpha1` keeps 0.2.0 and `v1alpha2` keeps 0.3.0, so existing repositories see no change.
- The JSON output of `validate`, `change validate` and `citations verify` reports the applied pair as `contract: { specification, serialization }`.

### Changed

- Under PDaC 0.5.0 (RFC 0182), `PRODUCT103` and `PRODUCT105`-`PRODUCT107` apply to `active` artifacts only. Draft, deprecated and retired artifacts still count as relationship sources, and reachability still runs over the whole graph. 0.2.0 and 0.3.0 behaviour is unchanged.

## [0.26.1]

### Fixed

- Explicit PDaC v1alpha2 initialization now writes the selected serialization contract. Repeated initialization preserves the configured version, and conflicting selections stop before writing.

## [0.26.0]

### Added

- The Product Explorer's maps and Reader are readable on a phone (`CHG-EXPLORER-PHONE`). At 40rem wide or narrower:
  - the Overview map stacks its kind regions in one column at full label size;
  - the Columns view opens on the selected artifact's column, across the width;
  - the Focus view stacks its groups beneath the focus without the faded background;
  - the fit control fits the width;
  - boxes in the Focus view and in the Reader's metadata name an artifact by its kind and title, without repeating its identifier;
  - the Reader keeps back, previous and next at the top while the artifact scrolls, and a horizontal swipe steps through the list.

  `FR-EXPLORER-PROJECTIONS`, `FR-EXPLORER-TOPOLOGY`, `FR-EXPLORER-READER` and `QR-PRESENTATION` now state this behaviour. Wider viewports are unchanged.

### Fixed

- The Product Explorer is usable on a phone, as QR-PRESENTATION and FR-EXPLORER-READER already required. Below 40rem the header keeps the title, search and a menu button, and the views, business lens and appearance open beneath it. Text and controls grow to a comfortable size. A page opened on a phone without an address starts on the artifact catalog, and the map summary card folds to its title.

## [0.25.0]

### Changed

- **BREAKING: the Product Snapshot is now the Product Explorer.** The generated page and the experience of opening it have one name, from the model to the file name. Product Change `CHG-PRODUCT-EXPLORER` retires the snapshot-named artifacts and replaces them with Explorer-named ones carrying the same requirements (`FR-SNAPSHOT-*` became `FR-EXPLORER-*`, `JRN-SNAPSHOT` became `JRN-EXPLORER`, `UC-SNAPSHOT` became `UC-EXPLORER-GENERATE`, `UC-SNAPSHOT-EXPLORE` became `UC-EXPLORER-BROWSE`), folds `TERM-PRODUCT-SNAPSHOT` into `TERM-PRODUCT-EXPLORER`, and renames the reader actor to the Product Stakeholder (`ACT-PRODUCT-STAKEHOLDER`, replacing `ACT-PRODUCT-EXPLORER`). The retired IDs are not reused. The Architecture Snapshot is a different output and keeps its name.
- `prodshape graph --format html` writes `.product/generated/explorer.html` (was `snapshot.html`) and removes the old file; `prodshape doctor` reports a leftover `snapshot.html`. `@prodshape/core` exports `buildExplorerHtml` and `ExplorerOptions` (were `buildSnapshotHtml` and `SnapshotOptions`).
- ProductShape's own publication follows: the engineering workflow is `.github/workflows/engineering-portal.yml` (was `snapshot.yml`), the engineering manifest is schema version 3 with `productExplorer` (was `productSnapshot`), the public-site builder takes `--explorer-source`, and the scripts are `pnpm measure:explorer` and `pnpm shots:explorer`.

### Migration

**What changed.** The name of the generated page and of the file it is written to. The command is the same.

**How to upgrade.**

```bash
prodshape graph --format html   # writes .product/generated/explorer.html and removes snapshot.html
prodshape doctor                # reports a snapshot.html that is still there
```

Then point every pipeline, script, hosting step or link that reads `.product/generated/snapshot.html` at `.product/generated/explorer.html`. Code that calls `@prodshape/core` directly renames `buildSnapshotHtml` to `buildExplorerHtml` and `SnapshotOptions` to `ExplorerOptions`. Links into an earlier page (`#/artifacts/ID`, `#/focus/ID`, bare `#ID`) keep working in the new one. Completed Product Changes and archived specs keep the name they were written with.

## [0.24.0]

### Changed

- **BREAKING: artifact IDs no longer carry a numeric suffix.** An ID is `PREFIX-NAME` (`UC-IMPACT`, `FR-CITE`, `BR-IDENTITY`); a number is appended only to break a tie between two IDs that would otherwise be equal, as a plain integer without padding (`FR-ORDERS-CONFIRM-2`). The suffix (`-001`) was a habit inherited from the alpha templates; the identifier grammar never required it and still accepts it, so existing models keep validating. The bundled templates, skills and examples, and the ID guidance given to AI assistants, follow the new convention. Product Change `CHG-ID-NOSUFFIX` records the decision (`BR-ID-FORM`, `UC-ID-MIGRATE`, `FR-ID-MIGRATION`, and a one-time exception noted in `BR-IDENTITY`). Released as a minor bump while the project is 0.x: CLI 0.24.0, core 0.26.0, distribution 0.18.0.
- ProductShape's own model was migrated in one pass: 68 IDs lost their suffix (67 in the baseline model and `FR-PDAC-030` in the live change `CHG-PDAC-030`), with file names, relationships, prose, OpenSpec citations and their digests updated together. The fourteen requirements that would have collided each took a name from their title (for example `FR-CHANGE-001` and `FR-CHANGE-002` became `FR-CHANGE-VALIDATE` and `FR-CHANGE-APPLY`, and `FR-SNAPSHOT-001` to `FR-SNAPSHOT-009` became `FR-SNAPSHOT-PAGE`, `-READER`, `-ORIENTATION`, `-SEARCH`, `-PROJECTIONS`, `-ADDRESSING`, `-CATALOG` and `-TOPOLOGY`). The complete map is in `docs/product/changes/completed/chg-id-nosuffix/rename-map.md`. Historical entries below, completed Product Changes and archived specs keep the IDs they were written with.

### Added

- `prodshape integration update` now also refreshes installed authoring templates under `.product/templates/`: a copy that is identical to a template an earlier release shipped is replaced with the current one (suffix-free example IDs and the ID guidance line), a copy you edited is kept and reported, and `--force` replaces it too. Templates are not installed where there were none. `prodshape doctor` reports outdated templates as informational.
- `prodshape fix --id-suffixes` and a step of `prodshape integration update` migrate an existing model to suffix-free IDs. They detect IDs ending in a numeric suffix, never rename into a collision (those IDs are reported and left as they are), show the plan (old to new, files renamed, references and citation digests updated) and change nothing without explicit consent: a terminal asks, scripts and CI default to a dry run unless `--apply-id-migration` is passed, and `--dry-run` reports only and exits 1 while a migration is pending. Applying updates frontmatter, relationships, file names, prose references, citations, sidecars and live Product Change overlays as one unit, re-pins only citations that were current, and rolls everything back if validation would get worse. `prodshape doctor` mentions suffixed IDs as informational. The `audit-product-model` skill makes an AI assistant show the plan and ask before applying it.

### Migration

**What changed.** The ID convention (above). Nothing is forced: IDs with a numeric suffix are still valid.

**Why.** The number encodes nothing, makes IDs harder to read in lists and citations, and invites gaps and renumbering. IDs are otherwise immutable, so the rename is a one-time, consent-based exception.

**How to run it.**

```bash
prodshape integration update            # refresh managed files; prints the plan and asks in a terminal
prodshape fix --id-suffixes --dry-run   # report only; exits 1 while a migration is pending
prodshape fix --id-suffixes --apply-id-migration   # apply without being asked (scripts, CI)
prodshape validate && prodshape citations verify
```

Commit the result in its own change. IDs that would collide when the suffix is removed (`FR-INIT-001` and `FR-INIT-002`) are left as they are; rename them by hand if you want names, through a Product Change. Anything outside the model that names an old ID (scripts, documents, other repositories, a talk) is yours to update; completed Product Changes and archived specs are deliberately not rewritten.

**How to opt out.** Decline the prompt, or never pass `--apply-id-migration`: a non-interactive run changes nothing. `prodshape doctor` keeps reporting the suffixes as informational and never fails on them.

## [0.23.0]

### Changed

- Public pages and engineering architecture publications share compact ProductShape navigation and appearance controls while retaining distinct destinations and the standalone Product Snapshot.
- Publication builds validate their local routes, assets and profile boundaries before retaining review artifacts, with source metadata and an explicit public 404. The manual Cloudflare handoff documents preview, rollback and owner-controlled domain activation.

## [0.22.1]

### Fixed

- `prodshape integration add|update|remove openspec` now preserves hand-written formatting, comments, key order and untouched entries in `openspec/config.yaml` while updating PDaC-managed content (CLI patch `1b9e8e6`).

## [0.22.0]

The redesigned Product Snapshot and the OpenCode provider.

### Added

- The OpenCode provider: `prodshape init --ai opencode` and `prodshape integration add opencode` render the canonical skills to `.opencode/skills/<name>/SKILL.md` and the commands to flat `.opencode/commands/product-<name>.md`, with `ps-<name>.md` aliases under `--shorthand` (PR #263).
- `init` detects AI providers from their marker directories (`.claude`, `.github/prompts`, `.agents`, `.opencode`), reports them, and offers them in an interactive run; an explicit `--ai` still wins and `--dry-run` decides nothing (PR #263).

### Changed

- The Product Snapshot Explorer is redesigned through Product Change `CHG-SNAPSHOT-005`: light and dark appearances with a light / dark / system control held in the address; search as a dialog on every view (`/`, `Ctrl+K`) with kind, status and context narrowing; removable filter chips; kind groups that open on the selection and a master area that collapses to a kind rail (`Ctrl+B`); kind icons beside every kind token; linked identifiers, previous/next and copy ID/link in the Reader; a Focused Topology in non-overlapping rows with straight lines from one anchor port each and a member list per open group; and an Overview with a kind-by-kind grid and labelled entry points. Addresses from earlier snapshots keep resolving (PR #269).

### Fixed

- Product Snapshot: the artifact panes are no longer clipped at the bottom, the topology frame and the keyboard focus ring on graph nodes render again, the selected artifact stays in view in the list, and the document title names the current view (PR #269).

## [0.21.0]

### Changed

- Add explicit PDaC v0.3 support through the selected `v1alpha2` contract: Domain Lifecycles, accountable one-hop Product Changes, pre-write citation forecasts, external Verification Evidence, and rollback of failed apply execution. The existing `v1alpha1` contract remains supported.

## [0.20.0]

### Changed

- `PRODUCT102` (active use case in no journey) is retired: [RFC 0112](https://github.com/product-definition-as-code/spec/blob/main/rfcs/0112-optional-use-case-journey-context.md) made Journey context optional for a Use Case. The pinned specification moves to `b3f44d2`, whose 45 conformance cases include `use-case-without-journey`, and the self-model validates with zero warnings (PR #260).

## [0.19.1]

Output clarity from the two consumer spikes run against the published 0.19.0, one on Spec Kit and one on OpenSpec. No contract change: normative diagnostics, deterministic ordering and the documented exit codes are unchanged.

### Changed

- Hosted `apply --dry-run` prints the projected `resulting model:` line, validated in memory with the validator the real apply runs on disk (PR #256).
- The affected-citation forecast skips the applying change's own container and the host archive, so apply and `citations verify` name the same documents to re-ground (PR #256).
- `prodshape integration remove openspec|speckit` separates deleted files from files restored to their pre-PDaC content and reports hand-edited files it kept (PR #256).
- Citation guidance for tasks, in the Spec Kit memory and tasks template and in the OpenSpec `tasks` rules: a task that depends on a business rule's parameter cites the rule itself, not only the requirement derived from it (PR #256).

### Fixed

- `prodshape speckit-product refine` lists the files it wrote instead of naming `change.md` (PR #256).
- `prodshape change validate` reports `accepted artifact(s)`, so an additions-only change no longer reads as "0 artifact(s)" (PR #256).
- `prodshape doctor` says `no AI integration installed` instead of `no integrations installed` beside a healthy OpenSpec or Spec Kit integration (PR #256).
- The `product-change` schema notes that OpenSpec's archive warning about a missing `## What Changes` section comes from the spec-driven parser and needs no action; a duplicated sentence in the schema was removed (PR #256).

## [0.19.0]

The hosted product workflow release. A Product Change can be authored, validated and applied inside the SDD host that owns delivery work, with one deterministic rail shared by every host and `docs/product/model` as the only accepted truth.

### Added

- OpenSpec hosts the product workflow: `prodshape integration add openspec` installs a managed project-local `product-change` schema whose changes carry a Product Change delta, with bridge scripts that validate the overlay and apply through `@prodshape/integration-openspec` (PR #216, renamed to `product-change` in PR #230). Graph-guided clarification and resumable refinement notes for hosted changes (PR #232), and brownfield recovery hosted in OpenSpec through the `product-recovery` schema.
- Spec Kit hosts the product workflow through the separate `pdac-product` extension and `prodshape speckit-product create|refine|validate|apply|archive|recover` (PR #238). `create --initial` scaffolds the reserved `CHG-INITIAL` (PR #246); `refine` works on the edited change and `--note` records working memory (PR #247).
- Hosted apply reports the affected citation set: every citation of a changed artifact with the status it will hold after apply, computed before any write (PR #245).
- A `release drift` CI check that fails when a package's shipped source differs from the tag of its current version and no changeset names it (PR #241).

### Changed

- One hosted Product Change rail in `@prodshape/core` (`loadLiveChanges`, `assessHostedProductChange`, `applyHostedProductChange`): terminal statuses are inert for concurrency, the live set spans the host's containers and the native `changes/active` directory, and apply revalidates, refuses before any write, executes and returns a fresh validation of the resulting model. Both adapters delegate to it (PR #243).
- `FR-SPECKIT-001` states the hosted lane as a third mechanism, applied through `CHG-SPECKIT-003`; `FR-OPENSPEC-001` states its hosted workflow through `CHG-OPENSPEC-PRODUCT-001`.
- `@prodshape/integration-copilot` renders skills in the Agent Skills layout, `.github/skills/<name>/SKILL.md` with the references beside it.

### Fixed

- The published `@prodshape/integration-speckit` and `@prodshape/integration-openspec` resolve against a `@prodshape/core` that exports the shared rail; the alpha builds imported symbols the published core did not have (PR #241).
- `prodshape speckit-product apply` prints the blocking diagnostics on refusal and the resulting model verdict on apply, instead of only the outcome (PR #243).

Normative diagnostics, deterministic ordering and the documented exit codes are unchanged.

## [0.18.0]

The repository-mutation safety release (PR #210, the safety phase of #208, which stays open for the architecture and performance work it also tracks). Every mutation this CLI performs on a repository is now contained inside that repository, planned before it acts, drift-safe over content a human has touched, and closed against state it cannot trust.

### Added

- `prodshape integration remove <provider> --force`: the explicit destructive path. Without it, removal preserves and reports every managed file whose content has diverged from the digest recorded for it, and keeps that file's lock entry so it stays covered by drift detection instead of being left behind unowned.
- An optional `updatedAt` in the OpenSpec and Spec Kit integration metadata, recording when managed content last actually changed, reported by `prodshape integration check` alongside `installedAt`.
- `BR-MUTATION-001` in the product definition, applied by `CHG-MUTATION-SAFETY-001`, which also amends `FR-DISTRIBUTION-001`, `FR-OPENSPEC-001` and `FR-SPECKIT-001` with the report, preservation, fail-closed and idempotence obligations.

### Changed

- `prodshape integration add --dry-run` and `prodshape integration remove --dry-run` report every target by outcome (would create, would regenerate, would overwrite, would remove, preserved, already absent) and predict a refusal rather than reporting a success the real run would not deliver. A report that disagrees with the outcome is worse than none, because it is the one a maintainer consults before risking the real run.
- `extensions.prodshape.citations.consumer-roots` is documented and tested as a read-only scan target: it may point outside the repository, deliberately unlike the writable roots below, because scanning a consumer document tree writes nothing.

### Fixed

- A path recorded in `.product/installation.lock.json` could name a target outside the repository and have it deleted. The lock is now validated in full before any entry is used, every recorded path is held to the normalized repository-relative contract, and every read, write, rename and deletion of a managed file resolves through one containment-checked resolver.
- `prodshape integration add --dry-run` wrote every managed file and then reported that nothing had been written: it installed before it checked the flag. Installation is planned first, and a dry run is that plan without the apply, so the report and the outcome come from one computation.
- `prodshape integration remove` deleted managed files a human had edited. The digest that distinguishes the product's own untouched output from someone's work was recorded, present and ignored.
- `extensions.prodshape.generated.root` could resolve outside the repository, after which graph generation wrote there. It now carries the same normalized repository-relative contract the kernel states for `product-root`, and an escaping value is refused as `PRODUCT050` before command-specific work begins.
- A malformed, unreadable or off-contract installation lock read as "nothing installed", so drift checking reported that every managed file matched a record it could not read, and the next install rewrote files whose recorded digests had just been discarded. Only the not-found condition means absence now: `prodshape integration check` and `prodshape doctor` fail when a lock exists but cannot be trusted, and a configuration file that exists but cannot be read is reported as `PRODUCT050` instead of being silently replaced with defaults.
- Integration operations are byte-idempotent. A no-op add or update rewrites no managed file, no merged template, no installation lock and no integration metadata, and `installedAt` keeps the moment of first installation instead of being restamped on every invocation, so a command that reports no changes no longer leaves the working tree dirty.

Normative diagnostics, deterministic ordering and the documented exit codes are unchanged.

## [0.17.0]

The recover UX release: every change comes from the first external recovery run (a 1103-source session over a real OpenSpec repository) and closes issues #196 through #206 in one wave (PR #207).

### Added

- `prodshape recover unmark --source <id> --last|--index <n>|--all`: retract a wrong finding through the CLI and return the source to pending; session state is never edited by hand.
- Bulk classification on `prodshape recover mark`: `--glob '<glob>'` (repeatable) and `--sources <ids>` apply one identical finding to a whole pending selection in a single state write, validation-first and all-or-nothing.
- Ordered evidence `tiers` in the recovery brief: the inventory is enumerated tier by tier, so `recover next` serves SDD specs and product documentation before source code instead of relying on path order.
- Opt-in git checkpoint discipline via the brief's `git.branch`: `recover start` creates the dedicated recovery branch (refusing modified tracked files) and every state-mutating recover command records one `recover(CHG-INITIAL): <step>` commit, making a session auditable step by step and disposable by deleting the branch. FR-RECOVER-001 was amended accordingly by CHG-RECOVER-GIT-001.
- Two canonical skills with their commands: `bind-consumers` (`/product:bind`) backfills scope declarations and citations into existing SDD consumer documents once a baseline exists, recording drift instead of fixing it; `refine-product` (`/product:refine`) interviews the engineer through the model's weak spots (the PRODUCT111 queue, drift, deferred questions) and turns the answers into an ordinary Product Change.

### Changed

- `recover mark --artifacts` splits on commas and whitespace and validates every id against the canonical artifact-id pattern at record time, failing with a hint to quote the list: the npm PowerShell shim turns an unquoted comma list into one space-joined argument that previously persisted silently and only surfaced later in `recover check`.
- Both SDD context blocks now enumerate the whole model, bounded contexts and structured behaviours included; integrated repositories pick the wording up through `prodshape integration update`.
- The recover-product skill authors candidates by copying templates, checks after the first candidate, and closes its handover with the next moves (checkpoint commit or ready branch, snapshot preview, the lifecycle commands, the consumer-binding follow-up). The canonical skills went through a single-source-of-truth pass: each SKILL.md is the compressed view, the references own the depth, the role noun is uniformly the engineer, and every skill's "When to use" names its neighbours.
- The adoption guides follow the workflow: the OpenSpec guide's Step 3 is now the binding step (existing documents are unclassified until bound; ship the applied `CHG-INITIAL` and the bindings in one pull request), and the recovery narratives cover tiers, bulk marking, retraction and the git discipline.

### Fixed

- `prodshape cite` accepts `SB-` ids: `emitCitation` still carried a pre-RFC-0084 pattern; the id grammar is now derived from the canonical kind-prefix map so a future artifact kind cannot be missed again.

## [0.16.0]

Version 0.15.0 was prepared but never published: the release-contract gate refused its empty root-changelog section (the issue #120 defect class), so no `0.15.0` package ever reached npm. Its changes are included in this release, published directly after `0.14.0`, together with the v0.2.0 specification alignment below.

PDaC v0.2.0 alignment, certified by the pinned gate: all 44 conformance cases pass and all 12 pinned digests verify against spec revision `7feb4ec` with `pdac-conformance@1.0.0`, claimed as specification `0.2.0` on serialization `v1alpha1`.

### Added

- Structured Behaviour (`SB-`, `model/behaviours/`), the tenth artifact kind per RFC 0084: one implementation-independent example with required `illustrates`, one `when`, one or more `then` outcomes, optional `given` and `uses-terms`, `Intent` and `Boundaries` body sections, and a schema-level ban on leading GIVEN, WHEN, THEN or AND keywords in any letter case. Functional and Quality Requirement `verification[]` entries accept a `scenario-ref` alongside the unchanged inline form; anchors into a Structured Behaviour report `PRODUCT063`. The snapshot renders the kind with its own hue, `prodshape template structured-behaviour` prints the authoring template, `init --full` scaffolds `behaviours/`, and recovery treats structured behaviours as a probeable family.
- `--consumers <path>` on `validate` and `change validate`: the citation defects of a consumer scope join the command's verdict, which is how the pinned conformance harness invokes them.
- Impact polarity per RFC 0093: every canonical relationship row carries `dependency` or `governance`, and `prodshape impact` reports the artifacts one authored hop away that a change puts in question, so a changed Quality Requirement's constrained use cases surface even though a reverse walk never reaches them.

### Changed

- Every validation command reports the whole repository's verdict: `validate` and `citations verify` include live-change overlay diagnostics (deduped against the baseline report), `citations verify` refuses on model errors the way invalid configuration stops every command, and baseline warnings ride its report.
- `PRODUCT002` and parsed-configuration `PRODUCT050` locate failures with escaped RFC 6901 JSON Pointers per RFC 0085; the deterministic diagnostic ordering compares by Unicode code point.
- `uses-terms` is authored by every permitted semantic source per RFC 0072 (Business Rules, Domain Terms, Functional and Quality Requirements, Constraints join Use Cases and Structured Behaviours), and `PRODUCT106` reads "Domain term has no incoming uses-terms relationship".
- The journey step relationship reports its canonical `steps[].use-case` spelling everywhere an edge kind appears, and the `PRODUCT105`/`PRODUCT106` relationship sets are exact: counting relationships need non-retired authors, an incoming `illustrates` never consumes a rule, and retired rules and terms leave the warning populations.
- The self-model adopts the new kind through `CHG-SB-ADOPT-001`: three Structured Behaviours, one verification scenario converted to a `scenario-ref`, and every affected consumer citation re-cited.

The 0.15.0 release train's own changes, first published here:

#### From the 0.15.0 train, added

- Kernel-first adoption: `prodshape init` installs four files (configuration, model home, live-change home, README); `--full` installs the per-kind layout, change archives and template library, and selecting an AI integration implies it. `prodshape template <kind>` prints any bundled authoring template, and validating an empty model names the `CHG-INITIAL` route instead of presenting emptiness as success.
- `init --gitignore` writes the regenerable-output ignore rules it previously only recommended: append-only, idempotent, never unasked, following the configured `generated.root`.

#### From the 0.15.0 train, changed

- Diagnostics align with the frozen validation contract: `change`, `line` and `entry` fields, a cited ID in `target` (never `artifact`), deterministic eight-key ordering, `PRODUCT002` once per distinct invalid instance path, `PRODUCT003` with `field: type`.
- Configuration adopts the kernel `v1alpha1` contract: tool settings live under `extensions.prodshape`, an invalid file is exactly one `PRODUCT050` with exit `2` and no fallback to defaults, and `blockingDiagnostics` replaces `escalateWarnings` (severity stays `warning`).
- Citation carriers are the two normative forms with the closed payload grammar and the sidecar schema; a consumer using both gets one `PRODUCT067` with both carriers' statuses suppressed, and `prodshape cite` writes the canonical payload or mapping-form sidecar.
- Provider verification enforces population-aware scope declarations: every current document is `bound` (`pdac-scope: cited` with citations) or `exempt` (`pdac-scope: none` with a human-authored reason), citations alone never bind, archived history is excluded by default and verified as warnings under `--include-archived`.
- Apply honors the exact `CHG-INITIAL`/`0000000` no-baseline sentinel; every ordinary `base-revision` must resolve, and an unresolved one is a `PRODUCT027`.
- The vendored schemas and diagnostic registry track spec revision `9ff12df`, and the README certification claim names the current pins.

## [0.14.0]

### Added

- Spec Kit integration (`@prodshape/integration-speckit`): `citations verify --provider speckit` and `drift --provider speckit` enumerate the `spec.md`, `plan.md` and `tasks.md` of every feature directory under `specs/` and apply the bound/exempt/unclassified scope gate, so verification over a Spec Kit workspace runs on a known population and never passes vacuously. `prodshape integration add/update/check/remove speckit` manage a guidance file at `.specify/memory/pdac.md`, sentinel-delimited Product Grounding blocks merged into the workspace's spec, plan and tasks templates (carried into every generated document), a CI-ready example and integration metadata; the constitution, Spec Kit scripts and feature directories are never written. `init` and `doctor` detect and route Spec Kit workspaces.
- `prodshape context <ID> [<ID>...]`: a deterministic, derived, non-canonical cited context projection of the requested artifacts' canonical text (ready inline citations included) plus their structural neighborhood, in Markdown and JSON, so delivery work starts from cited product text instead of paraphrase.
- The pdac Spec Kit extension (`extensions/speckit-pdac`): context and verify commands plus optional hooks after the specify, plan and tasks phases, installable through Spec Kit's own tooling.

### Fixed

- OpenSpec provider commands run with safely escaped argument arrays across platforms, eliminating Node 24 DEP0190 warnings.

## [0.13.0]

### Added

- `prodshape drift`: lists every recorded product-definition drift warning across consumer documents, reporting the document, the artifacts involved (with whether each still exists in the model) and the summary. `--provider openspec` covers the whole population, with archived material marked. Drift is reported, never gated: a recorded warning exits `0`.
- The merged-proposal rules require an impact pass before any proposal content is written: compare the change's intent with the whole product definition to find every artifact the change depends on, alters or contradicts, widen that list with `prodshape impact <ID>`, record it in the proposal, cite every impacted artifact, and name the neighbours that were checked and left out.
- The merged-proposal rules require surfacing product-definition drift explicitly: when a change's goals contradict or go beyond the definition, the divergence is recorded in the proposal as a warning naming the artifacts involved, marked with `<!-- pdac-drift ids="..." summary="..." -->` on its own line. Drift is never fixed quietly; the decision belongs to humans.

### Changed

- `citations verify --provider openspec` always includes archived changes and checks their citations, reporting anything found in archived material as a warning (archived history cannot be edited, so its drift is informational). `--include-archived` now applies the full gate, scope declarations and error severities included, to archived documents too.

## [0.12.0]

### Added

- The diagnostic registry tracks a pinned spec revision: `docs/specification/.source.json` records the spec commit the local code tables are checked against, `pnpm registry:sync` vendors the normative code-to-severity extract, and the conformance test compares the local tables and every emission against it instead of against themselves. `PRODUCT061` (stale citation) now has a row in the warning-code table.
- `citations.consumer-roots` (default `['openspec']`) names the directories `citations verify` scans when no target is given. Several roots may be listed, and a configured root that does not exist is an error rather than an empty pass; the JSON result reports `targets` in place of the single `target` field.

### Changed

- `validate` no longer writes `.product/generated` as a side effect. Generation is opt-in via `validate --write-generated`; `prodshape graph` remains the dedicated generator.
- `change list --all` help text names the `superseded` history it has always included.

### Fixed

- `PRODUCT108`'s Open Questions heading match is exact: anchored to a line start and to exactly two hashes, so a nested `### Open Questions` subsection is no longer read as the change's own, and list items inside fenced code blocks are no longer counted.
- `PRODUCT025` compares every pair of changes. Self-exclusion previously matched on `id`, so two changes both missing an `id` skipped each other and a real overlap disappeared behind the missing-id defect.

## [0.11.0]

Version 0.10.0 was prepared but never published: the release workflow could not complete without the OpenSpec CLI it shells out to (fixed below), so no `0.10.0` package ever reached npm. Its changes are included in this release, published directly after `0.9.0`.

### Added

- `change apply` and `change apply --dry-run` report the affected citation set before the change is accepted: every citation whose target the product diff reports as changed, with consumer path, point of use, target id and the prospective status under the existing precedence. An empty set is stated explicitly. The report is recomputed output, never persisted, and never a veto.
- Provider-aware OpenSpec citation enforcement: `citations verify --provider openspec` verifies the enumerated consumer-document population (`bound` / `exempt` / `unclassified`) instead of globbing for citation syntax, so a workspace with current documents can never pass vacuously through zero discovered citations (`PRODUCT064`, `PRODUCT065`, `PRODUCT066`).
- SDD-aware initialization: `prodshape init` detects OpenSpec, Kiro and Spec Kit; `--sdd openspec` wires the OpenSpec integration in the same run.
- `prodshape --version`, sourced directly from the CLI package manifest and verified from the packed tarball.
- A release-contract smoke gate that packs the CLI, installs the tarball without workspace links, and executes the primary documented init, validation, citation, current-verification and stale-verification workflow in a clean repository.
- `prodshape change create <CHG-ID>` scaffolds a valid draft Product Change: frontmatter with `status: draft` and a `base-revision` resolved from the repository head (or the `CHG-INITIAL` sentinel outside git history), every required body section, and a `proposed/` directory. It validates the ID before writing and refuses to overwrite an existing change.
- `-v` as the short form of `--version`.
- `--root <dir>` on `validate` and `citations verify`: an explicit root replaces upward discovery but must carry the discovery markers, so a mistyped path cannot open an empty repository and read as a pass. `examples/minimal` carries its own `.product/config.yaml` and runs directly via `prodshape validate --root examples/minimal`.

### Changed

- Product Change guidance now follows the normative lifecycle: overlay validation, human product approval, explicit apply on a working branch, pull-request review, and merge acceptance of the resulting baseline. Apply is not acceptance, and neither apply nor merge attests implementation, verification, release or deployment.
- The sidecar citation ledger is accepted in both the bare-array and the `citations:` mapping form, and `citations verify` can check a supported consumer file directly.
- `PRODUCT002` names the offending field: JSON Schema violations for additional and missing properties carry the dotted property path in the message and the diagnostic `field`.
- The OpenSpec integration tip after `citations verify` prints only in an OpenSpec workspace without the integration installed, and never in JSON output.

### Fixed

- `change apply --dry-run` runs the full preflight, so a dry run reports the identical refusal a real apply would instead of "Would apply" for a plan that cannot execute.
- Diagnostics are ordered by file, code and target with locale-independent UTF-16 code-unit comparison across citation verification, Product Change apply and managed-integration results.
- The Release workflow installs the OpenSpec CLI before `pnpm run version`, whose `integration update` step shells out to it; without it every version-PR run failed and no release could be prepared.
- The stable publish job now configures a git identity before `changeset publish`. Without one, the annotated tags changesets creates (`git tag <name> -m <name>`) failed for every package, and the failure was silent because `tagPublish` discards what `git.tag` returns. The v0.2.0 release published six packages and pushed zero tags without failing. The push step now also verifies that every published version has a tag on the remote, rather than trusting a push that reports `Everything up-to-date` whether or not there was anything to push.

## [0.9.0]

### Added

- Deterministic, resumable brownfield recovery sessions under `.product/generated/recovery/<session-id>/`, including evidence hashes, bounded batches, classifications, leads, questions, checkpoints, staleness detection, `CHG-INITIAL` overlay validation and a final report. Semantic extraction remains human/AI-assisted and never becomes canonical automatically.

## [0.8.1]

### Fixed

- Content digests now hash file bytes rather than a lossy decoded string, keeping ProductShape and `pdac-lint` aligned even for invalid UTF-8 input without changing valid UTF-8 digests.

## [0.8.0]

### Changed

- Functional and quality requirement acceptance criteria live in `verification[]`; the old body-section restatements are no longer required.
- Citation status precedence is deterministic: invalid digest, unresolved target, unresolved anchor, tampered, stale, current. JSON citation output now includes diagnostics.

## [0.7.0]

### Added

- `PRODUCT028` for apply attempts on changes that are not approved, a distinct `changes/superseded/` archive, and product-diff entries carrying impact kind and resulting digest.

### Changed

- `PRODUCT108` and baseline-drift behaviour were aligned with the refined Product Change contract.

## [0.6.0]

### Changed

- Replaced the delivery-slice, handoff, coverage and promotion pipeline with the Product Change and Citation contracts. Product Changes are overlay-validated, human-approved, explicitly applied and accepted only when the resulting baseline is merged.
- Removed `handoff`, `coverage` and `change promote`; added `cite`, `citations verify`, `change validate`, `change apply`, `change list` and `change archive`.
- The OpenSpec library still used the legacy `@prodshape/adapter-openspec` name in this release. Current releases use `@prodshape/integration-openspec`.

## [0.5.0]

### Added

- A navigable offline Product Snapshot with bidirectional relationship links, graph visualization and client-side search over IDs, titles and content.

## [0.4.0]

### Added

- `prodshape graph --format html`, generating a static, self-contained, read-only and byte-deterministic Product Snapshot.

## [0.3.0]

### Added

- The `explore-product` skill and `/product:explore` command, with opt-in `/ps:explore` shorthand, for graph-aware clarification before drafting a Product Change.

## [0.2.0]

The first round of improvements from adoption outside this repository, plus the audit pass that followed merging them. 226 tests pass and CI runs on Linux, Windows and macOS across Node 22 and 24.

Published as `@prodshape/cli` 0.2.0, `core` and `distribution` 0.3.0, `integration-claude` and `integration-copilot` 0.2.0, and `adapter-openspec` 0.2.1 — the packages are versioned independently, so they carry different numbers.

### Added

- Artifacts accept an optional `provenance` object recording the evidence behind recovered knowledge (`source` and `confidence` required, `recovered-from` optional). A `draft` artifact resting on `confidence: low` reports the new warning `PRODUCT111`, so the queue of candidates needing human validation is derivable from validation output. Previously the methodology required provenance that the schemas had nowhere to put, and `recover-product` worked around it by writing provenance into body prose (`add-provenance-field`).
- [Frontmatter reference](docs/specification/frontmatter-reference.md): the allowed properties of all 13 document kinds, with permitted values and identifier patterns, generated from the canonical schemas and drift-tested against them (ADR 0009). `prodshape schema <kind>` prints the same contract, and needs no repository — the moment it is wanted is before `init` (`document-frontmatter-schema`).
- `prodshape fix --filenames` resolves `PRODUCT101` by renaming artifact files to match their ID casing. It renames through an intermediate name so it works on case-insensitive filesystems, where a casing-only rename is otherwise a silent no-op and the warning was unfixable by hand. `--dry-run` exits non-zero when anything would change, giving filename drift its first CI gate (`add-fix-filenames`).
- `prodshape init --dry-run` reports every path it would create, preserve, regenerate or overwrite without writing anything, and exits non-zero on conflicts. Initialization is now a plan that carries its own content, so the report and the applied result cannot diverge (`add-init-dry-run-and-doctor-checks`).
- `prodshape init --flat`, and a tracked placeholder in every scaffolded directory so the recommended per-kind layout survives a commit. The layout is documented for the first time, and pinned by a test to the directories promotion writes into (`scaffold-model-structure`).
- `doctor` reports model validation and the state of the authoring templates.

### Changed

- The `/ps:*` command shorthand is now **opt-in** via `integrations.shorthand-commands` (default `false`); `init --shorthand` sets it. The canonical `/product:*` commands are always generated. Provider installation now deletes managed files it no longer generates, guarded by digest, so opting out does not strand them — this also fixes a latent bug where renaming any canonical asset orphaned files silently (`make-shorthand-opt-in-and-document-lockfile`).
- Breaking for library consumers: `installProvider` and `updateIntegrations` take an options object instead of positional arguments, and `InstallResult` gains `removed`. CLI behaviour is unchanged apart from the new commands and flags.

### Fixed

- `docs/adoption/existing-repository.md` claimed `init` creates `.product/generated/` and `.product/cache/` (it does not — they appear when a command writes them), that it adds two lines to `.gitignore` (it does not, and will not: that file belongs to the adopter), and that `product.model` is relative to `product.root` (it is repository-relative, so the documented values would not have worked). The first two claims had been copied into the greenfield guide.
- `docs/specification/artifacts.md` forbade the metadata `provenance` records. Amended so the specification and the schemas agree: Git history remains the record of authorship, while provenance records the evidence behind a claim.
- The role of `.product/installation.lock.json` is documented — what it records, that it is committed, what verifies it, and what breaks without it.
- `prodshape fix --filenames --dry-run` wrote to disk and then reported that it had not: recovery of an interrupted rename ran before the dry-run check. Recovery is now a plan/apply pair, a dry run renames nothing, and the pending recovery still counts toward the non-zero exit.
- The frontmatter reference rendered `product-coverage.requirements` as an opaque object: the describer ignored `patternProperties`, so the entry contract was invisible in the document and in `prodshape schema`.
- The `product-definition` → `prodshape` rename is finished across the documentation and the generated AI assets (131 invocations). Both binaries still ship; the alias remains valid through v0.x.
- `docs/limitations-v0.1.md` is now `docs/limitations.md`, so a version-named file stops documenting a different version each release.
- Corrections found by auditing the release: `--ai` is comma-separated and was documented as repeatable; `coverage check` was shown without its required argument; two guides pointed at `templates/` and `schemas/` paths that do not exist in an adopting repository; two carried pre-release text claiming the CLI and the skills had not shipped; the architecture overview still said `.product/generated/` was gitignored by default; and ADR 0009 was attributed to Gate 0.
- `docs/specification/identifiers.md` claimed IDs are unique across all kinds, which the generated `HOF-` derivation contradicts; the derivation and the collision are now documented (`OD-009`).

## [0.1.0]

### Added

- Founding methodology, normative specification, architecture decision records, artifact schemas, templates and the self-hosted product model (`establish-product-definition-foundation`).
- The `product-definition` CLI with graph compilation, derived reverse relationships, deterministic validation with stable diagnostic codes, `inspect` and structural `impact` (`implement-product-graph-core`).
- Product Change overlay validation, delivery slices, handoff generation with content digests, staleness detection, coverage checking and explicit promotion (`implement-product-change-and-handoff`).
- Six canonical AI skills, seven `/product:*` commands, four hook descriptors, generated Claude Code and GitHub Copilot integrations with managed headers and lock-file drift detection, the OpenSpec adapter, `init`, `integration add`/`update` and `doctor` (`package-ai-and-sdd-integrations`).
- End-to-end self-application: Product Change `CHG-TRACEABILITY-001` delivered through slice `SLI-TRACEABILITY-001` and handoff `HOF-GITHUB-1` into a native OpenSpec change, implemented, covered by `product-coverage.yaml` evidence and explicitly promoted into the baseline (56 artifacts, zero diagnostics), with a conformance test pinning the full traceability chain.
- The reference implementation adopted the public brand ProductShape (the methodology name Product Definition as Code is unchanged): npm scope `@prodshape/*`, binary `prodshape` with `product-definition` kept as a temporary v0.x alias, and an optional `/ps:*` shorthand for the canonical `/product:*` commands (`CHG-BRAND-001` / `SLI-BRAND-001`).

### Fixed

- `change promote` now refuses without verifiable coverage evidence (FR-PROMOTE-001): evidence is discovered from the SDD workspace per completed slice, missing or unverifiable evidence is `PRODUCT044`, and repositories without an SDD adapter need an explicit `--accept-external-evidence` (`fix-v01-conformance`).
- The published CLI installs the `product-definition` alias its generated skills and hooks invoke, guarded by a packed-tarball test of both binaries.
- Coverage evidence is hardened: covered/partial entries require non-empty evidence arrays, evidence paths cannot escape the repository, and entries for requirements the handoff does not implement are rejected.
- `init`, `integration add` and `integration update` preflight every target and refuse to overwrite unmanaged or hand-edited files without `--force`.
- Promotion applies its plan in two phases (preflight, then execute with the change-directory move last), so a failed promotion no longer leaves a partially promoted baseline.
- `validation.warnings-as-errors` is enforced uniformly across baseline validate, change validate, handoff generation, graph generation and promotion.

[unreleased]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.32.0...HEAD
[0.32.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.31.0...@prodshape/cli@0.32.0
[0.31.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.30.0...@prodshape/cli@0.31.0
[0.30.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.29.0...@prodshape/cli@0.30.0
[0.29.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.28.1...@prodshape/cli@0.29.0
[0.28.1]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.28.0...@prodshape/cli@0.28.1
[0.28.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.27.0...@prodshape/cli@0.28.0
[0.27.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.26.1...@prodshape/cli@0.27.0
[0.26.1]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.26.0...@prodshape/cli@0.26.1
[0.26.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.25.0...@prodshape/cli@0.26.0
[0.25.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.24.0...@prodshape/cli@0.25.0
[0.24.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.23.0...@prodshape/cli@0.24.0
[0.23.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.22.1...@prodshape/cli@0.23.0
[0.22.1]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.22.0...@prodshape/cli@0.22.1
[0.22.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.21.0...@prodshape/cli@0.22.0
[0.21.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.20.0...@prodshape/cli@0.21.0
[0.20.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.19.1...@prodshape/cli@0.20.0
[0.19.1]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.19.0...@prodshape/cli@0.19.1
[0.19.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.18.0...@prodshape/cli@0.19.0
[0.18.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.17.0...@prodshape/cli@0.18.0
[0.17.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.16.0...@prodshape/cli@0.17.0
[0.16.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.15.0...@prodshape/cli@0.16.0
[0.15.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.14.0...@prodshape/cli@0.15.0
[0.14.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.13.0...@prodshape/cli@0.14.0
[0.13.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.12.0...@prodshape/cli@0.13.0
[0.12.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.11.0...@prodshape/cli@0.12.0
[0.11.0]: https://github.com/juangcarmona/productshape/compare/@prodshape/cli@0.9.0...@prodshape/cli@0.11.0
[0.9.0]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.9.0
[0.8.1]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.8.1
[0.8.0]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.8.0
[0.7.0]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.7.0
[0.6.0]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.6.0
[0.5.0]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.5.0
[0.4.0]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.4.0
[0.3.0]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.3.0
[0.2.0]: https://github.com/juangcarmona/productshape/releases/tag/@prodshape/cli@0.2.0
[0.1.0]: https://github.com/juangcarmona/productshape/releases/tag/v0.1.0
