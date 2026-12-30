# @prodshape/cli

## 0.32.0

### Minor Changes

- 3acbaf4: A repository can keep the product model as its only permanent description of behaviour. `prodshape specs enable` records the OpenSpec and Spec Kit specs that exist, `prodshape specs check` refuses new or changed ones, and the `retire-spec` skill retires them one at a time. Until a repository decides, `doctor` and `integration update` mention its permanent specs.

### Patch Changes

- 944d4e8: The order of generated output no longer depends on the language of the machine. `doctor` fails when the configuration names an AI integration that is not installed. `fix --filenames` renames nothing while a file needs attention.

## 0.31.0

### Minor Changes

- be7e80d: Add a context map, a status filter and Overview marks to the Product Explorer. Deprecated and retired artifacts are hidden when the page opens, with their number stated, until the reader turns them on.

### Patch Changes

- e07d92c: Flush complete CLI output before exiting so large JSON reports remain parseable when a consumer reads them through a pipe.

## 0.30.0

### Minor Changes

- 72c93ed: A Product Explorer generated with evidence or citations shows their counts by state in one line above the Overview map, each count a link to its list. With Coverage on, each artifact of the Focus and Columns maps carries a bar divided between the states of its entries, in place of the count of the most urgent state. The legend has a line of its own, so it no longer breaks or covers the breadcrumb when the side panel is open. The evidence mark in the header opens the recorded test results instead of "No such artifact". The evidence state "Outdated" and the citation state "Cited, out of date" are now "Stale" and "Cited, stale", and `impact --consumers` says "(stale)", the name `citations verify` and the PDaC specification use. JSON output keeps the `outdated` key.

## 0.29.0

### Minor Changes

- b4f9e93: Add `prodshape citations coverage`: a derived, read-only report of which product artifacts are cited and which are not, as `text`, `json` or `markdown`. Each use case, requirement, business rule, constraint and structured behaviour is Cited in code or tests, Mentioned in code or tests, Cited in documents only, Cited out of date or Not cited; active and draft artifacts are counted apart. `--code` and `--tests` name the paths. `graph --format html --citations` shows the same report in the Product Explorer, with a Citations switch on the Focus and Columns maps. `graph --evidence-status` shows recorded test results for draft artifacts too. The evidence coverage view no longer says "Cited by code" when only a document cites an artifact. A missing citation is a reason to look, not a statement that something is not implemented. Model and citation files are now read several at a time.
- b4f9e93: `prodshape impact <ID> --consumers` lists the specifications, code and tests that cite the artifact or one its change puts in question, as leads to review. `prodshape cite --id <ID> --to <file>` writes the citation into the sidecar beside a code or test file. The OpenSpec and Spec Kit integrations and the `bind-consumers` skill ask for those sidecars.

## 0.28.1

### Patch Changes

- 9562336: On a narrow screen, the Coverage switch of a Product Explorer map stays inside the bar, its legend has a line of its own and the breadcrumb wraps. With Coverage on, the legend covered the breadcrumb, and on a phone the switch went off the edge.

## 0.28.0

### Minor Changes

- 2d8adc7: Add `prodshape evidence coverage`, the optional PDaC 0.5.0 coverage view (RFC 0183): a derived, read-only report of the recorded test results per verification entry, as `text`, deterministic `json`, `markdown` or a self-contained static `html` page written with `--output`. Each entry of a Functional Requirement, Quality Requirement or Structured Behaviour is Passing, Failing, Outdated or No evidence; requirements and Use Cases show counts of their entries and never a verdict. Evidence documents are passed with `--evidence` (repeatable) or configured under `extensions.prodshape.evidence.paths`; `--status` selects the artifact statuses (default `active`). `--scope` limits the view to given artifacts, such as a bounded context or a Use Case, and what derives from them; the result is marked as a partial view and no entry changes state. The view reports recorded test results, not proof of implementation, and requires `--spec-version 0.5.0`.
- b779b8e: A Product Explorer generated with evidence has a Coverage switch on the Focus and Columns maps. Turned on, each artifact with verification entries in scope shows one mark: the number of its entries in the most urgent recorded state (Failing, Outdated, No evidence, Passing), with every state's count on pointing and to assistive technology, and a legend. Use Cases and bounded contexts count the entries of their scope. Nothing on the map moves, the Overview map has no marks, the address carries the choice (`o=c`), and a page generated without evidence has no switch.
- b16c401: The Product Explorer has a side panel that follows the selected artifact on every view, in Business or Model wording, and draws domain lifecycles as state diagrams with a numbered list of their transitions. Choosing an artifact on a map selects it without leaving the view; choosing it again opens the panel, and a double-click or `f` opens the Focus view. A plain wheel no longer zooms a map; hold Ctrl or Cmd. The business lens covers every kind and says "illustrated by" for structured behaviours. The visual style is quieter, and the Overview opens on the map.
- 1ffa30e: `prodshape graph --format html` takes `--evidence <path>` (repeatable) or `--evidence-from-config` and shows recorded test results in the Product Explorer, computed exactly as `prodshape evidence coverage` computes them: the evidence revision in the header, totals by entry state on the Overview, a Recorded test results section in the Reader, and a "Recorded results" Catalog filter. Use Cases and bounded contexts show counts only; a bounded context lists the requirements and behaviours it selects. The maps are unchanged, and without an evidence option the page carries no evidence data. Requires `--spec-version 0.5.0`.

### Patch Changes

- b16c401: The Product Explorer names, colours and draws the Domain Lifecycle kind. It was shown as an empty square with a `?` token, in grey, under its raw type name. A test now fails when an artifact kind of the specification has no label, token, colour or icon.

## 0.27.0

### Minor Changes

- 8a80588: Select the PDaC specification version with `--spec-version <0.2.0|0.3.0|0.5.0>`, and report the applied specification/serialization pair as `contract` in the JSON output of `validate`, `change validate` and `citations verify`. Under 0.5.0 (RFC 0182), `PRODUCT103` and `PRODUCT105`-`PRODUCT107` apply to active artifacts only. Without `--spec-version`, `v1alpha2` keeps 0.3.0 and `v1alpha1` keeps 0.2.0, so existing repositories see no change.

## 0.26.1

### Patch Changes

- 4ec9889: Honor explicit PDaC serialization selection when generating initialization configuration. Preserve the configured contract on repeated initialization and reject conflicting selections before writing.

## 0.26.0

### Minor Changes

- 6976836: The Product Explorer's maps and Reader are readable on a phone (CHG-EXPLORER-PHONE). At 40rem wide or narrower:

  - **Overview map:** stacks its kind regions in one column at full label size, and the page scrolls past it.
  - **Columns view:** opens on the selected artifact's column, across the width.
  - **Focus view:** stacks its groups beneath the focus, each neighbour joined by one line, without the faded background.
  - **Fit control:** fits the width.
  - **Boxes:** in the Focus view and the Reader's metadata, boxes name an artifact by its kind and title without repeating its identifier. The identifier stays in the accessible name, the summary card and the Reader's heading.
  - **Reader:** keeps back, previous and next in a bar that stays at the top while the artifact scrolls, and a horizontal swipe steps to the next or previous artifact.

  Wider viewports are unchanged.

### Patch Changes

- 8bd18c9: The Product Explorer is usable on a phone. Below 40rem the header keeps the title, search and a menu button, and the views, business lens and appearance open beneath it on request. Text and controls grow to a comfortable reading and touch size, and the maps keep their pixel scale. A page opened on a phone without an address starts on the artifact catalog, and every address, including `#/` for the Overview, is honoured. The map summary card can be folded to its title so it does not hide the map.

## 0.25.0

### Minor Changes

- 650f752: **BREAKING: the Product Snapshot is now the Product Explorer** (CHG-PRODUCT-EXPLORER).

  - `prodshape graph --format html` is unchanged. It now writes `.product/generated/explorer.html` instead of `snapshot.html`, removes a `snapshot.html` an earlier release left there, and reports `Product Explorer written to …`.
  - The page title is `Product Explorer` (`--product-name Lyceum` gives “Lyceum’s Product Explorer”), and its embedded data block is `#explorer-data`.
  - `@prodshape/core` exports `buildExplorerHtml` and `ExplorerOptions` in place of `buildSnapshotHtml` and `SnapshotOptions`.
  - `prodshape doctor` reports a leftover `snapshot.html` as informational, naming the new file.
  - The `recover-product` skill names the real command for the review preview instead of a `prodshape snapshot` command that does not exist.

  Migration: regenerate with `prodshape graph --format html`, and point any pipeline, script or link that reads `.product/generated/snapshot.html` at `.product/generated/explorer.html`. Library callers rename `buildSnapshotHtml` to `buildExplorerHtml`.

- cd75be6: The Product Explorer gains three map views (CHG-SNAPSHOT-V2):

  - **Overview map.** It opens on every artifact as a chip, grouped by kind, with use cases and domain terms gathered under their bounded context.
  - **Focus view** (`#/focus/ID`). It centres one artifact with its neighbours grouped by kind around it and the rest of the model faded behind, with a breadcrumb.
  - **Columns view** (`#/columns`). It shows one column per kind with every relationship drawn.

  Every map pans, zooms (wheel, pinch, controls, `+ - 0`) and is operable by keyboard. Hovering or focusing an artifact lights its neighbourhood in a neon glow in both appearances.

  A **business lens** (header toggle or `l`) presents a use case in business language. It shows the goal and trigger, who uses it, the rules it must obey, how they are proved, what else it must be, and what a change would put in question, with no identifiers.

  The Focused Topology pane beside the Reader is replaced by the Focus view and a Focus action in the Reader. Addresses from earlier Product Explorer pages keep working: `#/graph/focus/ID` now opens the Focus view.

## 0.24.0

### Minor Changes

- f98823d: **Breaking:** artifact IDs no longer carry a numeric suffix. An ID is `PREFIX-NAME` (`UC-IMPACT`, `FR-CITE`, `BR-IDENTITY`); a number is appended only to break a tie between two IDs that would otherwise be equal, as a plain integer without padding (`FR-ORDERS-CONFIRM-2`). The identifier grammar is unchanged and still accepts `UC-IMPACT-001`, so existing models keep validating. What changes is the convention: the bundled templates, skills and examples, the ID guidance given to AI assistants, and the ProductShape model itself, whose 67 suffixed IDs were renamed (the changelog carries the map and the reason). IDs stay immutable after this one-time migration (BR-IDENTITY).

  Added: `prodshape fix --id-suffixes` and a step of `prodshape integration update` migrate an existing model. They detect IDs ending in a numeric suffix, never rename into a collision (those IDs are reported and left as they are), show the plan (old to new, files renamed, references and citation digests updated), and change nothing without explicit consent: a terminal asks, scripts and CI default to a dry run unless `--apply-id-migration` is passed, and `--dry-run` reports only and exits 1 while a migration is pending. Applying updates frontmatter, relationships, file names, prose references, citations and sidecars and live Product Change overlays as one unit, re-pins only citations that were current, and rolls everything back if validation would get worse. `prodshape doctor` mentions suffixed IDs informationally.

  `prodshape integration update` now also refreshes installed authoring templates under `.product/templates/`: a copy that is identical to a template an earlier release shipped is replaced with the current one (suffix-free example IDs and the ID guidance line), a copy you edited is kept and reported, and `--force` replaces it too. Templates are not installed where there were none. `prodshape doctor` reports outdated templates as informational.

  Migration: run `prodshape integration update` after upgrading, read the plan, and either answer yes or run `prodshape fix --id-suffixes --apply-id-migration`; then `prodshape validate` and `prodshape citations verify`. To opt out, decline or never pass the flag: nothing else in the toolkit requires suffix-free IDs. Completed Product Changes, archived specs and changelog history keep the old IDs. Anything outside the model that mentions an old ID (scripts, docs, other repositories) is yours to update.

## 0.23.0

### Minor Changes

- 29577a8: Allow snapshots to use a project-specific title, link back to ProductShape and show the generating CLI version in the sidebar attribution.

### Patch Changes

- 659784a: Keep every Snapshot header control reachable on narrow screens and contain its relationship matrix in the existing local scroll area, while preserving standalone output and URL-only state.
- 82b580d: Update the dependency graph to remove current security advisories in ProductShape's runtime and development tooling.

## 0.22.1

### Patch Changes

- 1b9e8e6: `prodshape integration add|update|remove openspec` no longer rewrites your `openspec/config.yaml`. Hand-written `context: |` blocks are no longer folded into 80-column `>-` blocks with blank lines between every line, and comments, key order and untouched entries are kept byte-for-byte. Only the PDaC-managed parts of the file change.

## 0.22.0

### Minor Changes

- 8ef0aad: Add the OpenCode provider. `prodshape init --ai opencode` and `prodshape integration add opencode` render the canonical skills and commands where OpenCode looks for them: `.opencode/skills/<name>/SKILL.md` with `references/` inside, and flat `.opencode/commands/product-<name>.md`, since OpenCode has no subdirectory namespacing. `--shorthand` adds `ps-<name>.md` aliases.

  Commands carry a synthesized `description` in their frontmatter, taken from the first prose line of the canonical asset, because the OpenCode TUI lists commands by that field and the canonical assets carry no frontmatter of their own.

  OpenCode also reads `.agents/skills` and `.claude/skills`, so installing `opencode` alongside `codex` or `claude` renders the same skills twice; the providers differ on commands, which OpenCode reads only from `.opencode/commands`.

  Authorized by the roadmap exception recorded on #98 before the work began.

- d5b6777: Redesign the Product Snapshot shell (CHG-SNAPSHOT-005): light and dark appearances with a light / dark / system control held in the address; search as a dialog opened from every view (`/`, `Ctrl+K`) with kind, status and context narrowing, replacing the fixed filter form; active filters shown as removable chips; kind groups that open on the selection and keep it in view; a master area that collapses to a kind rail (`Ctrl+B`); a kind icon beside every kind token; known identifiers linked in metadata and body; previous/next and copy ID/link in the Reader; a Focused Topology laid out in non-overlapping rows whose groups list their members and highlight their Reader counterpart; a resizable Reader/topology split; and an Overview with a kind-by-kind grid and labelled entry points. Addresses from earlier snapshots keep resolving.
- 8ef0aad: `init` detects AI providers and offers them. UC-INIT-001 step 4 requires the AI provider choice to be made through options or, in an interactive terminal, prompts informed by the detection; initialization implemented that for SDD frameworks only and never asked about AI providers.

  `detectAiProviders` inspects the repository for a marker directory per provider (`.claude`, `.github/prompts`, `.agents`, `.opencode`), executing no provider tooling, and `init` reports what it found before the SDD block. An explicit `--ai` flag still wins; an interactive run is asked and informed by the detection; `--dry-run` prompts nothing and decides nothing.

  The `.agents` entry is named for the Agent Skills open standard rather than for one of its clients, because that path is read by OpenAI Codex, OpenCode, Gemini CLI, VS Code, Cursor and others. The `codex` provider id is unchanged.

### Patch Changes

- d5b6777: Fix the Product Snapshot shell: the artifact panes are no longer clipped at the bottom, the topology frame and the keyboard focus ring on graph nodes render again (two malformed style blocks had been dropping them), the selected artifact is scrolled into view in the list, the topology states its gestures on screen, and the document title names the current view.

## 0.21.0

### Minor Changes

- 592a326: Add explicit v1alpha2 support for Domain Lifecycles, accountable one-hop Product Changes, pre-write citation forecasts and external Verification Evidence. Preserve the v1alpha1 contract and restore the working tree when apply execution fails.

## 0.20.0

### Minor Changes

- 145a887: Retire `PRODUCT102`. RFC 0112 made Journey context optional for a Use Case, so an active Use Case outside every Journey is no longer a warning. The pinned specification moves to `b3f44d2` (45 conformance cases; `use-case-without-journey` asserts the absence) and the audit skill's diagnostic list drops the code.

## 0.19.1

### Patch Changes

- 9b8fa60: Output clarity fixes found by the 0.19.0 consumer spikes: hosted `apply --dry-run` reports the projected resulting model; the affected-citation forecast skips the applying change's own container and the host archive; `speckit-product refine` lists the files it wrote; `change validate` counts accepted artifacts explicitly; `integration remove` separates deleted files from files restored to their pre-PDaC content; `doctor` no longer reports "no integrations installed" next to a healthy SDD integration; the citation guidance states that a task depending on a rule's parameter cites the rule itself.

## 0.19.0

### Minor Changes

- 6035af8: Add the Spec Kit-native `pdac-product` PRODUCT authoring extension and host-owned Product Change/recovery adapter paths.
- 1c38d4e: Strengthen the hosted `product-change` workflow with proportional graph-guided clarification, resumable refinement notes, explicit `/product:refine` continuation and packed-consumer coverage. Keep Changesets Action v1 aligned with the repository's Changesets CLI v2 release workflow.
- d0381f5: Hosted apply reports the affected citation set: every citation of a changed artifact with the status it will hold after apply, computed before any write. `prodshape speckit-product apply` and the OpenSpec bridge print it, and the result carries it as `affectedCitations`.
- 07b8de2: Host the PDaC product workflow in OpenSpec. The integration now installs a managed project-local `product` schema (openspec/schemas/product: schema.yaml, authoring templates and the bridge scripts) whose OpenSpec changes host a Product Change delta, and exports the deterministic rails: inspectProductModel, listOpenSpecProductChanges, loadOpenSpecProductChange, validateOpenSpecProductChange (overlay validation with concurrency spanning both change containers), applyOpenSpecProductChange (revalidates configuration, baseline and overlay at apply time, requires the protocol state that records human product approval, fails closed before any write, never archives) and deriveDeliveryContext (fresh post-apply context for a future delivery workflow). Valid OpenSpec 1.11 metadata and the change container's `schema: product` pin are load-bearing; malformed product-shaped containers fail listing and concurrency closed. Managed schema ownership is proven per exact recorded path and digest: metadata is confined to `openspec/schemas/product`, install never adopts a pre-existing file even when byte-identical, update replaces or removes only proven-managed content, and remove preserves and reports unrecorded or diverged files. Compatibility is capability-specific: the product workflow requires OpenSpec 1.7.0 and reports itself unavailable below that floor while the citation lane keeps working. The agentic instructions now stop for user clarification before an ambiguous intent becomes a delta or approval, and keep citations at the consuming proposal boundary rather than in the change manifest or proposed canonical artifacts. The shipped guidance names the two lanes; the citation lane is unchanged. The CLI ships the bundled integration and stages the schema assets into its package.
- 7be7c61: One hosted Product Change rail in `@prodshape/core`, used by both adapters: terminal statuses are inert for concurrency, the live set spans the host's containers and the native `changes/active` directory, and apply revalidates, refuses before any write, executes and returns a fresh validation of the resulting model. The Spec Kit adapter gains all of that. `prodshape speckit-product apply` reports the resulting model and, on refusal, the blocking diagnostics. The OpenSpec adapter delegates with no behaviour change.
- 5baaea2: `prodshape speckit-product create <name> --initial` scaffolds the reserved `CHG-INITIAL` baseline change in the Spec Kit lane. Hosted and native changes now share one scaffold (`scaffoldChangeDocument` in `@prodshape/core`).
- 272930c: `prodshape speckit-product refine <name>` no longer requires a JSON file: it refreshes `impact.json` from the edited change, `--note` appends working memory to `proposal.md`, and `--input` remains for structured refinements. Recorded checked and excluded ids are preserved across refreshes.

### Patch Changes

- 4fd179c: Rename the hosted OpenSpec workload and schema to `product-change`, with safe migration of owned legacy `product` schema installations. Restore the Changesets action to the CLI-v2-compatible release workflow.

## 0.19.0-alpha.4

### Minor Changes

- d0381f5: Hosted apply reports the affected citation set: every citation of a changed artifact with the status it will hold after apply, computed before any write. `prodshape speckit-product apply` and the OpenSpec bridge print it, and the result carries it as `affectedCitations`.
- 7be7c61: One hosted Product Change rail in `@prodshape/core`, used by both adapters: terminal statuses are inert for concurrency, the live set spans the host's containers and the native `changes/active` directory, and apply revalidates, refuses before any write, executes and returns a fresh validation of the resulting model. The Spec Kit adapter gains all of that. `prodshape speckit-product apply` reports the resulting model and, on refusal, the blocking diagnostics. The OpenSpec adapter delegates with no behaviour change.
- 5baaea2: `prodshape speckit-product create <name> --initial` scaffolds the reserved `CHG-INITIAL` baseline change in the Spec Kit lane. Hosted and native changes now share one scaffold (`scaffoldChangeDocument` in `@prodshape/core`).
- 272930c: `prodshape speckit-product refine <name>` no longer requires a JSON file: it refreshes `impact.json` from the edited change, `--note` appends working memory to `proposal.md`, and `--input` remains for structured refinements. Recorded checked and excluded ids are preserved across refreshes.

## 0.19.0-alpha.3

### Minor Changes

- 6035af8: Add the Spec Kit-native `pdac-product` PRODUCT authoring extension and host-owned Product Change/recovery adapter paths.

## 0.19.0-alpha.2

### Minor Changes

- 1c38d4e: Strengthen the hosted `product-change` workflow with proportional graph-guided clarification, resumable refinement notes, explicit `/product:refine` continuation and packed-consumer coverage. Keep Changesets Action v1 aligned with the repository's Changesets CLI v2 release workflow.

## 0.19.0-alpha.1

### Patch Changes

- 4fd179c: Rename the hosted OpenSpec workload and schema to `product-change`, with safe migration of owned legacy `product` schema installations. Restore the Changesets action to the CLI-v2-compatible release workflow.

## 0.19.0-alpha.0

### Minor Changes

- 07b8de2: Host the PDaC product workflow in OpenSpec. The integration now installs a managed project-local `product` schema (openspec/schemas/product: schema.yaml, authoring templates and the bridge scripts) whose OpenSpec changes host a Product Change delta, and exports the deterministic rails: inspectProductModel, listOpenSpecProductChanges, loadOpenSpecProductChange, validateOpenSpecProductChange (overlay validation with concurrency spanning both change containers), applyOpenSpecProductChange (revalidates configuration, baseline and overlay at apply time, requires the protocol state that records human product approval, fails closed before any write, never archives) and deriveDeliveryContext (fresh post-apply context for a future delivery workflow). Valid OpenSpec 1.11 metadata and the change container's `schema: product` pin are load-bearing; malformed product-shaped containers fail listing and concurrency closed. Managed schema ownership is proven per exact recorded path and digest: metadata is confined to `openspec/schemas/product`, install never adopts a pre-existing file even when byte-identical, update replaces or removes only proven-managed content, and remove preserves and reports unrecorded or diverged files. Compatibility is capability-specific: the product workflow requires OpenSpec 1.7.0 and reports itself unavailable below that floor while the citation lane keeps working. The agentic instructions now stop for user clarification before an ambiguous intent becomes a delta or approval, and keep citations at the consuming proposal boundary rather than in the change manifest or proposed canonical artifacts. The shipped guidance names the two lanes; the citation lane is unchanged. The CLI ships the bundled integration and stages the schema assets into its package.

## 0.18.0

### Minor Changes

- 3e44e9c: Repository mutation is now contained, planned before it acts, drift-safe and fails closed (the safety phase of #208).

  Six defects are fixed. A path recorded in `.product/installation.lock.json` could name a target outside the repository and have it deleted: the lock is now validated in full before any entry is used, every recorded path is held to the normalized repository-relative contract, and every read, write, rename and deletion resolves through one containment-checked resolver. `integration add --dry-run` wrote every managed file and then reported that nothing had been written: installation is planned first, a dry run is the plan without the apply, and a dry run predicts a refusal instead of reporting a success the real run would not deliver. `integration remove` deleted managed files a human had edited: removal now compares each file against the digest recorded for it, preserves and reports what has diverged, keeps that file's lock entry so it stays covered by drift detection, and deletes it only under the new `--force`. `extensions.prodshape.generated.root` could resolve outside the repository: it is now held to the same contract as `product-root` and an escaping value is rejected as `PRODUCT050` before command-specific work begins. A malformed, unreadable or off-contract lock was read as "nothing installed": only the not-found condition means absence now, `integration check` and `doctor` fail when a lock exists but cannot be trusted, and configuration that exists but cannot be read is reported instead of silently replaced with defaults. Integration operations are byte-idempotent: a no-op add or update rewrites no managed file, no template, no installation lock and no integration metadata, `installedAt` is preserved as the first-installation moment, and a new optional `updatedAt` records when managed content last actually changed.

  `CHG-MUTATION-SAFETY-001` adds `BR-MUTATION-001` and amends `FR-DISTRIBUTION-001`, `FR-OPENSPEC-001` and `FR-SPECKIT-001` with the report, preservation, fail-closed and idempotence obligations. `@prodshape/core` gains the repository-relative path contract and its resolver; `@prodshape/distribution` gains `src/mutation.ts`, the one module that owns managed-file mutation, and depends on `@prodshape/core` for the resolver so there is exactly one.

  Consumer document roots are deliberately unaffected: they are read-only scan targets, may point outside the repository, and are now documented and tested as such.

  Normative diagnostics, deterministic ordering and the documented exit codes are unchanged.

## 0.17.0

### Minor Changes

- f0d4a86: The recover UX wave, from the first external recovery run (#196-#206, one change per lesson the run taught).

  Recovery sessions grow the operations the run had to improvise: `recover unmark` retracts a wrong finding instead of leaving hand-editing session state as the only repair (#197); `recover mark --glob` / `--sources` applies one identical finding to a whole pending selection in a single state write, all or nothing (#198); the brief's ordered `tiers` drive inventory order so SDD specs and product documentation are served before source code instead of relying on path order (#199); and the brief's `git.branch` opts into checkpoint discipline, where the CLI creates the dedicated recovery branch, refuses a dirty tracked tree, and records one `recover(CHG-INITIAL): <step>` commit per state-mutating command (#205, with FR-RECOVER-001 amended by CHG-RECOVER-GIT-001 to permit exactly that and nothing more).

  Artifact id lists are now validated when they are recorded: `mark --artifacts` splits on commas and whitespace and rejects anything that is not a plausible artifact id, with a hint to quote the list, because the npm PowerShell shim turns an unquoted comma list into one space-joined argument that used to be stored silently and only explode later in `recover check` (#196). `prodshape cite` accepts `SB-` ids: `emitCitation` still carried a pre-RFC-0084 pattern, and the id grammar is now derived from the canonical kind-prefix map so a future kind cannot be forgotten again (#206).

  Two new canonical skills ship with their `/product:bind` and `/product:refine` commands: `bind-consumers` backfills scope declarations and citations into existing SDD consumer documents after an initial baseline, recording drift instead of fixing it, and `refine-product` runs the question-driven refinement interview whose answers become an ordinary Product Change (#202, #203). The recover-product skill is hardened where the external run stumbled (author candidates by copying templates, check after the first candidate, quote artifact lists, `SB-` in the prefix list, map evidence in the same step as creating a candidate) and its handover now offers the next moves: checkpoint commit, snapshot preview, the exact lifecycle commands, and the consumer-binding follow-up (#200, #204).

  Both SDD context blocks now enumerate the whole model, bounded contexts and structured behaviours included; already-integrated repositories pick the wording up through `prodshape integration update` (#201).

  The canonical skills also went through a refinement pass: each SKILL.md is the compressed view and its references own the depth (the authoring chain, the finding classifications, the exploration heuristics, the change template contract, the provenance contract each live in exactly one place), the two H1s that hardcoded shorthand aliases stop doing so (the `/ps:` shorthand itself stays opt-in and configured), the role noun is uniformly "the engineer", and every skill's "When to use" names its neighbouring skills so requests route without a router. `pnpm sync:assets` replaces the manual mirror step between the canonical `skills/`, `commands/` and `templates/` directories and the bundled distribution assets; the byte-identity test remains the gate.

## 0.16.0

### Minor Changes

- 6ef7709: Structured Behaviour lands per RFC 0084: the tenth artifact kind (`SB-`, `structured-behaviour`, under `model/behaviours/`) carries one implementation-independent example with required `illustrates` (use cases, business rules or constraints), one `when`, one or more `then` outcomes, optional `given` context and `uses-terms`, required `Intent` and `Boundaries` body sections, and a schema-level ban on a leading GIVEN, WHEN, THEN or AND keyword in any letter case. Functional and Quality Requirement `verification[]` entries accept a `scenario-ref` alongside the unchanged inline form; the new relationships ride the existing diagnostics with the exact `verification[].scenario-ref` attribution, and the journey step relationship now reports its canonical `steps[].use-case` spelling everywhere an edge kind appears. The PRODUCT105 and PRODUCT106 relationship sets are exact: counting relationships must be authored by non-retired artifacts, an incoming `illustrates` never consumes a rule, and retired rules and terms leave the warning populations. Anchors into a Structured Behaviour do not resolve (`PRODUCT063`); direct citations use the whole-artifact digest. Every validation command now reports the whole repository's verdict: `validate` includes live-change overlay diagnostics, `citations verify` includes them too, and the new `--consumers <path>` option on `validate` and `change validate` brings a consumer scope's citation defects into the exit code, which is how the pinned conformance harness invokes them. The snapshot renders the new kind with its own hue and SB token, `prodshape template structured-behaviour` prints the authoring template, `init --full` scaffolds `behaviours/`, and the recovery flow treats structured behaviours as a probeable family.
- 043725f: `PRODUCT002` and parsed-configuration `PRODUCT050` diagnostics locate the failure with an escaped RFC 6901 JSON Pointer in `field`, per RFC 0085: array indexes are ordinary pointer segments, a missing or additional property is identified as though it were present, and the empty string points at the document root. `citations verify` refuses to verify against a product model with validation errors: it reports those errors and exits 1 instead of computing citation statuses over broken input (`change validate` already reports baseline errors and fails the same way; this closes the one command that silently verified against a broken model). The core API's `compareCodeUnits` is replaced by `compareCodePoints`, and the deterministic diagnostic ordering now compares by Unicode code point, the order the validation contract mandates; for ASCII output nothing changes.
- 0e563ce: Impact analysis understands the vocabulary's impact polarity per RFC 0093. Every canonical relationship row carries its `Polarity` (`dependency` or `governance`), and `analyzeImpact` reports `questioned`: the artifacts one authored hop away that a change to the analyzed artifact puts in question. A dependency edge questions its source when its target changes, a governance (`applies-to`) coupling questions either end, and a changed dependency source never questions what it cited, so a changed Quality Requirement's constrained use cases now surface even though a reverse walk never reaches them. `prodshape impact` prints the set with its coupling edge and polarity, before the reachability sections, as assistance and never authority.

## 0.15.0

### Minor Changes

- 4c2675a: Enforce the citation carriers per the frozen citation contract, with the normative `PRODUCT067`. The payload grammar is closed (`id`, `digest`, optional `anchor`, in that order, double-quoted, nothing else) and a malformed `pdac:cite` candidate is reported at its line instead of disappearing as prose. Sidecars are validated against the normative `citation-sidecar` schema: one YAML document, exactly one non-empty `citations` sequence of closed records, no forbidden YAML features; a malformed sidecar file is one diagnostic and its consumer file must exist. A consumer using both payloads and a sidecar gets one `PRODUCT067` with the citation statuses of both carriers suppressed until resolved, and a consumer document now reads its adjacent sidecar directly. `parseCitations` returns `{ records, diagnostics, suppressed }` and `scanCitations` returns `{ records, diagnostics }`. The never-emitted `unsupportedOpenSpecStore` code is retired; legacy brace citations and bare-sequence ledgers remain readable as non-conforming extensions.
- da2a96c: Make first adoption a minimal citation-first workflow. `prodshape init` now installs the kernel only: the configuration, the model home, the live-change home and a README, four files before the first artifact. The full reference profile (per-kind model layout, change archives, template library) installs with `prodshape init --full`, and selecting an AI integration implies it because the installed skills author from the templates. Templates stay discoverable on demand through the new `prodshape template <kind>` command; `prodshape schema <kind>` keeps printing the frontmatter contract. Validating an empty model now states that no product definition exists yet and names the CHG-INITIAL route, instead of presenting emptiness as completed adoption, and the JSON summary carries an `artifacts` count. The governed citation-first walkthrough is documented in the CLI README and exercised from the packed binary in CI; the repository quickstart is labelled as the disposable non-governed sandbox it is. Existing repositories need no migration: the earlier full layout remains valid, and the adoption guide documents the optional cleanup.
- b5f54df: Adopt the normative v1alpha1 configuration contract. `.product/config.yaml` is now the kernel shape (`version`, `product-root`, `validation.warnings-as-errors`, `extensions`) validated against the vendored specification schema, with every ProductShape setting under `extensions.prodshape` (generated, integrations, citations). An invalid file produces exactly one `PRODUCT050` and exit `2` before any other work, with no fallback to defaults. Discovery walks parents for the configuration file, then applies defaults at the enclosing git root; `docs/product` alone no longer marks a root. `warnings-as-errors` now fails the command while emitted severity stays `warning` (`escalateWarnings` is replaced by `blockingDiagnostics`), and the `require-journey-for-use-case` and `require-requirement-reachability` toggles are removed because configuration cannot suppress the normative warnings PRODUCT102 and PRODUCT103. Existing repositories migrate by moving tool settings under `extensions.prodshape` and replacing the `schema` key with `version: v1alpha1`.
- 02f4fef: Align diagnostics with the frozen PDaC validation contract. Diagnostics gain `change`, `line` and `entry`; a Product Change ID now appears in `change` and a cited ID in `target` with its payload line or sidecar entry, never in `artifact`. Ordering is by file, then line and entry (absent before present, numerically), then code, field, target, artifact and change. `PRODUCT002` emits once per distinct invalid instance path, `PRODUCT003` carries `field: type` and the consumer scope diagnostics carry `field: scope`.
- c8bd0b0: Align apply and citation writing with the frozen PDaC kernel contracts. The exact `CHG-INITIAL`/`0000000` pair now skips Git resolution, every ordinary revision must resolve even for add-only changes, and an unresolved revision produces one `PRODUCT027`. `prodshape cite` now writes the canonical ordered payload by default or the canonical mapping-form sidecar, rewrites the legacy inline request to a payload, and refuses to emit an unverifiable empty marker block. Generated context and integration instructions wrap payloads in native Markdown comments.
- ac94763: `init` can now write the regenerable-output rules into `.gitignore` instead of only recommending them. It never does so unasked: `--gitignore` requests it, an interactive run asks first, and a non-interactive run without the option writes nothing. The write is additive and idempotent, existing content is preserved exactly, a rule already present in an equivalent form is not repeated, and the generated rule follows the configured `generated.root`. `--dry-run` reports the outcome as `Would extend` and performs none of it. The printed next steps now also state which parts of the installation belong in version control, so ignoring `.product/` wholesale stops looking like the tidy answer.
- 060b5e1: Complete population-aware scope declarations per the frozen citation contract. Every current consumer document needs exactly one explicit declaration: `pdac-scope: cited` with at least one citation (bound), or `pdac-scope: none` with a non-empty human-authored reason (exempt), written as `pdac-scope-reason:` in frontmatter or `reason="..."` in the comment form. Citations alone no longer bind; an undeclared or unrecognized declaration is unclassified (`PRODUCT064`), and an exemption without a reason or contradicted by citations is one `PRODUCT066` per document. Provider verification now excludes archived history by default (`--include-archived` verifies its citations as warnings, scope gate current-only) and reports the provider identity and integration version; `SddIntegrationProvider` gains a required `version`.

### Patch Changes

- cbd0602: Re-vendor the normative schemas and diagnostic registry at the finished Wave 2 specification revision (`9ff12df`). The common schema gains the citation record and anchor definitions and the byte-digest wording, the registry extract now defines `PRODUCT064` to `PRODUCT067` normatively (leaving only the OpenSpec adapter codes implementation-specific), and the README certification claim names the current pins (spec `9ff12df`, pdac-lint `0.2.0`).

## 0.14.0

### Minor Changes

- 0dd6320: Spec Kit bridge: a new `@prodshape/integration-speckit` package configures existing Spec Kit workspaces (managed guidance at `.specify/memory/pdac.md`, CI example, metadata; the constitution, templates, scripts and feature directories are never written) and enumerates the `spec.md`, `plan.md` and `tasks.md` of every feature directory for `citations verify --provider speckit` and `drift --provider speckit`. New `prodshape context` command renders a deterministic, cited context projection of requested product artifacts and their structural neighborhood for delivery intake. `init`, `integration add/update/check/remove` and `doctor` route Spec Kit workspaces into the integration.

### Patch Changes

- f47c886: Run OpenSpec commands with safely escaped argument arrays across platforms, eliminating Node 24 DEP0190 warnings from provider commands.

## 0.13.0

### Minor Changes

- fb9b7b6: OpenSpec citation coverage (CHG-OPENSPEC-COVERAGE-001, -002 and -003, FR-OPENSPEC-001):

  - The merged proposal rules now require an impact pass before any proposal content is written: compare the change's intent (the backlog item, if there is one) with the whole product definition to find every artifact the change depends on, alters or contradicts; widen that list with `prodshape impact <ID>`; record the list in the proposal; cite every impacted artifact from each document that uses it; and name the neighbours that were checked and left out.
  - The merged proposal rules now require surfacing product-definition drift: when the change's goals contradict or go beyond the definition, the divergence is recorded in the proposal as an explicit warning naming the artifacts involved — with the marker `<!-- pdac-drift ids="..." summary="..." -->` on its own line — and the decision (a Product Change, or an adjusted change) belongs to humans. Drift is never fixed quietly.
  - New `prodshape drift` command: list every recorded drift warning across consumer documents (`--provider openspec` covers the whole population, archived material marked), reporting document, artifacts (with whether each still exists in the model) and summary. A report, never a gate: recorded drift exits 0.
  - `citations verify --provider openspec` now always includes archived changes and checks their citations, reporting everything found in archived material as a warning (archived history cannot be edited; its drift is information). The scope gate keeps applying to current documents only. `--include-archived` now applies the full gate — scope declarations and error severities — to archived documents too.

## 0.12.0

### Minor Changes

- cd1b100: Conformance and robustness polish (issue #65).

  - **The diagnostic registry now tracks a pinned spec revision.** `docs/specification/.source.json` records the spec commit the local code tables are checked against, `pnpm registry:sync` vendors the normative code-to-severity extract as `docs/specification/.spec-registry.json`, and the conformance test compares the local tables and every emission against it instead of against themselves. Codes ProductShape issues beyond the normative registry (`PRODUCT070`–`PRODUCT075`) are declared explicitly, so divergence is a reviewed decision rather than a silent one. The precise extraction also surfaced a real gap: `PRODUCT061` (stale citation) was explained in prose but had no row in the warning-code table, and now has one.
  - **`citations verify` consumer roots are configurable.** The scan root was hardcoded to `openspec/`, so a repository keeping its consumer documents anywhere else had to name the directory on every invocation. `citations.consumer-roots` (default `['openspec']`) now names the directories scanned when no target is given, several may be listed, and a configured root that does not exist is an error rather than an empty pass. The JSON result reports `targets` (the list actually scanned) in place of the single `target` field.
  - **`validate` no longer writes as a side effect.** A read-only verdict mutated the tree to produce it, leaving untracked `.product/generated` directories wherever it ran — including inside other repositories' conformance fixtures. Generation is now opt-in via `validate --write-generated`; `prodshape graph` remains the dedicated generator.
  - **`change list --all` help text** now names the `superseded` history it has always included.
  - **`PRODUCT108` section matching is exact.** The Open Questions heading is anchored to a line start and to exactly two hashes, so a `### Open Questions` subsection of another section is no longer read as the change's own, and list items inside fenced code blocks are no longer counted as open questions.
  - **`PRODUCT025` compares every pair of changes.** Self-exclusion matched on `id`, so two changes both missing an `id` skipped each other and a real overlap disappeared behind the missing-id defect. Identity is now the change document.

## 0.11.0

### Minor Changes

- 376afcd: Five CLI paper cuts from issue #106. `-v` joins `--version`. `prodshape change create <CHG-ID>` scaffolds a draft Product Change under `changes/active/<id>/` — prompt-free and CI-safe, with `base-revision` resolved from the repository HEAD (or the `0000000` CHG-INITIAL sentinel outside Git history), every required body section present so `prodshape change validate` accepts the scaffold as-is, an optional `--title`, `--format json`, and a refusal (exit 2) to overwrite an existing change. `PRODUCT002` now names the offending field: an additional-properties violation appends the property (`document must NOT have additional properties ('bogus-field')`) and property-level failures fill the diagnostic's `field` with the dotted path. The `--provider openspec` upsell tip after `citations verify` prints only where an OpenSpec workspace exists and the ProductShape integration is not wired yet, so unrelated repositories and already-integrated ones stay quiet. `validate` and `citations verify` gain `--root <dir>` to name the product repository explicitly instead of discovering upward from the working directory — a directory without repository markers is refused with exit 2 — and `examples/minimal` ships its own `.product/config.yaml`, making it directly runnable with `prodshape validate --root examples/minimal`.
- df69fb8: Consumer-verification diagnostics leave the reserved band: `PRODUCT070`/`PRODUCT074`/`PRODUCT075` become `PRODUCT064`/`PRODUCT065`/`PRODUCT066`, matching the numbering spec RFC 0042 allocates for unclassified documents, bound documents without citations and invalid scope declarations, and the OpenSpec adapter mechanics `PRODUCT071`/`PRODUCT072`/`PRODUCT073` become `PRODUCT067`/`PRODUCT068`/`PRODUCT069` beside them. `PRODUCT070`-`PRODUCT079` returns fully to the reservation RFC 0021 states for model-repository resolution. The conditions, severities and precedence are unchanged; only the numbers move, while they are hours old and nothing external depends on them.

## 0.10.0

### Minor Changes

- 885e4b0: `change apply` and `change apply --dry-run` report the affected citation set before the change is accepted (RFC 0048). After computing the product diff, apply intersects it with the repository's citation index — every citation record grouped by target artifact — and reports each citation whose target the diff reports as added, modified or removed: the consumer document's repository-relative path, the point of use (file and line for a payload-carried citation, ledger file and entry for a sidecar citation), the target id with its anchor, and the prospective status the citation will hold against the applied result, computed under the existing citation-status precedence (typically `stale` for a modified target, `unresolved` for a removed one). An empty set is stated explicitly as `Affected citations: 0` — absence of impact is a claim, not silence. The set appears in both the human-readable and the `--format json` apply output, ordered deterministically by consumer path, point of use, target id and anchor; it is recomputed output like the product diff, never persisted into the archived change, and never a veto — apply proceeds however many citations go stale. Core gains `buildCitationIndex`, `computeAffectedCitations` and `appliedArtifacts`, and exports the locale-independent `compareCodeUnits` comparator diagnostics ordering uses.
- 2a8b48c: Add `prodshape --version`, sourced from the installed CLI package manifest, and enforce the primary documented init and citation-drift quickstart against a packed tarball installed without workspace links.
- 3f591ca: Provider-aware OpenSpec citation enforcement. A reusable, framework-neutral SDD integration-provider contract now lives in core (`SddIntegrationProvider`): a provider enumerates the expected current native consumer documents of its workspace, and core classifies each enumerated document into exactly one effective scope state — `bound` (carries citations or declares `pdac-scope: cited`), `exempt` (a human declared `pdac-scope: none`), or `unclassified` (neither, which fails). OpenSpec enumeration (the `openspec/` layout, changes/archive lifecycle split and the `openspec` CLI) moved out of core into `@prodshape/integration-openspec`, which implements the contract as the first adapter; core no longer exports `discoverOpenSpecPopulation`. `prodshape citations verify --provider openspec` verifies the enumerated population instead of globbing for citation syntax: an unclassified current document fails (`PRODUCT070`), a bound document with zero citations fails (new `PRODUCT074`), an invalid or contradicted scope declaration fails (new `PRODUCT075`), a valid exemption passes but stays visible in text and JSON results, archived changes stay excluded unless `--include-archived`, and a workspace with current documents can never pass vacuously because zero citations were discovered. The provider JSON result uses the `citations-provider/v1alpha1` schema with document states and per-state totals. `integration add openspec` now also teaches the scope model through `openspec/config.yaml` guidance, states the exact provider-aware verification command, and installs a CI-ready example at `.product/integrations/openspec.ci.yml` that makes the repository's configured stale-citation policy explicit without ever changing it; `update`, `check` and `remove` manage that file alongside the rest. The gate never invokes `openspec validate`, and it establishes citation grounding and population coverage only — not semantic completeness or implementation conformance.
- 3b331a5: SDD-aware initialization. `prodshape init` detects SDD frameworks present in the repository (OpenSpec via `openspec/`, Kiro via `.kiro/`, Spec Kit via `.specify/`) and reports them; `--sdd openspec` wires the OpenSpec integration in the same run, bootstrapping the workspace first (`openspec init --tools none`, through `npx -y @fission-ai/openspec@1` when the CLI is not installed) when none exists. Kiro and Spec Kit receive printed setup guidance because they install through their own tooling. In an interactive terminal a bare `init` asks, informed by the detection; with an explicit `--sdd` value, `--sdd none`, or no terminal it never prompts, and `--dry-run` describes the SDD actions without executing anything. `doctor` now points at `prodshape integration add openspec` when a workspace exists without the integration. The OpenSpec integration records the exact strings it injects into `openspec/config.yaml`, so a later update replaces outdated PDaC entries instead of accumulating duplicates, `detectOpenSpecVersion` consults the repository's `node_modules/.bin` so a devDependency install counts, and the CLI-not-found message names the real package (`@fission-ai/openspec`).

### Patch Changes

- 0170f81: Align generated initialization, recovery and OpenSpec guidance with the independent Product Change lifecycle: overlay validation, human product approval, explicit apply, pull-request review and merge acceptance remain distinct from implementation and delivery evidence.
- de5e199: Accept both bare-array and `citations:` mapping YAML sidecar ledgers, and let `prodshape citations verify` check a supported consumer file directly while reporting missing or unsupported targets as invalid invocations.
- 213d2e1: Order diagnostics by file, code, and target with locale-independent UTF-16 code-unit comparison, including complete citation-verification, Product Change apply, and managed-integration results.
- d4c2ba8: Fix `change apply --dry-run` skipping the entire preflight. The preflight (reading every write source, confirming every delete target, verifying the archive destination is absent) lived only inside `executeApply`, which a dry run never called, so a dry run could report "Would apply" for a plan that would fail immediately for real — for example when the archive destination already exists. `executeApply`'s preflight is now a separate exported `preflightApply`, and `--dry-run` runs it too, so it reports the identical refusal a real apply would while still writing nothing.

## 0.9.0

### Minor Changes

- bcb8edc: Brownfield recovery sessions. `prodshape recover` manages deterministic, resumable recovery state under `.product/generated/recovery/<session-id>/`: evidence inventory with content hashes (repository, user-provided and explicitly authorised external sources), bounded batches, per-source classification, leads, user questions with persisted answers, staleness detection, CHG-INITIAL overlay revalidation, coverage, completion criteria and a final report. Semantic extraction stays with the rewritten self-contained recover-product skill, whose candidates live only in the proposed overlay of CHG-INITIAL and are never accepted by tooling.

## 0.8.1

### Patch Changes

- 08cd643: Digest the bytes, never a decoded string, so ProductShape and pdac-lint cannot disagree (spec issue #32).

  `spec/validation.md` defines a content digest as SHA-256 over the artifact's UTF-8 bytes with CRLF and CR normalized to LF. `contentDigest` was applied to a string that had already been decoded by `readFile(path, 'utf8')`, so every invalid UTF-8 sequence became U+FFFD and the digest covered bytes the file does not contain. pdac-lint hashed the bytes and was correct. The two implementations therefore produced different digests for the same file, with nothing detecting it: a citation could be reported `current` by one tool and `stale` by the other.

  `contentDigestBytes(data: Buffer)` is now the only hash, and `contentDigest(content: string)` is defined in terms of it, so a string and its UTF-8 encoding cannot diverge. Every site that digests content from disk or from Git now passes the bytes: artifact loading, Product Change loading, `prodshape cite --file`, and the `PRODUCT027` baseline-drift check. `gitShowBytes` is added for that last one, because `gitShow` decodes as UTF-8 and is the same trap.

  No digest changes for any valid UTF-8 file, so no existing citation, pin or baseline is affected. Both repositories now assert the same four known-answer vectors, including one invalid UTF-8 case and the lossy digest it must not produce, so a future divergence fails a test instead of passing silently.

## 0.8.0

### Minor Changes

- 5c00292: Acceptance criteria live in `verification[]`: stop requiring a body section that restates them

  The specification accepted [RFC 0022](https://github.com/product-definition-as-code/spec/blob/main/rfcs/0022-criteria-in-verification-list.md) (spec PR #24). A requirement's acceptance criteria are carried by `verification[]`, and the body SHOULD NOT restate them, so `## Acceptance Scenarios` left the required body sections of a Functional Requirement and `## Verification` left those of a Quality Requirement.

  `requiredBodySections` drops both. This only widens what validates: an artifact that carries the section is still valid, because additional sections have always been permitted, and an artifact that omits it no longer reports `PRODUCT009`. No repository that validated before this change stops validating.

  The `functional-requirement` and `quality-requirement` templates stop scaffolding the section, so a newly authored artifact no longer starts life restating its own criteria.

  Before this change every case in the spec's conformance tests failed against `prodshape validate`, because the test fixtures had already dropped the sections the specification no longer requires.

- 527c213: Citation status precedence: tampered wins over stale, and the JSON envelope carries diagnostics

  The specification determined the citation status precedence (spec PR #19, closing spec issue #17): invalid digest, unresolved target, unresolved anchor, tampered, stale, current, first match wins, and a citation carries the diagnostic of its status and no other.

  `verifyCitation` previously gated the tamper check on the target's digest still matching the recorded one, so a hand-edited embedded projection whose cited target had also changed fell through to staleness. A citation that used to report `stale` (`PRODUCT061`, a warning, exit `0`) for that combination now reports `tampered` (`PRODUCT062`, an error, exit `1`). A consumer pipeline that was green on this combination can turn red; that is the point of the fix, since the defect it now surfaces was there all along.

  `prodshape citations verify --format json` now carries a `diagnostics` array alongside `citations` and `summary`, escalated the same way `validate` and `change validate` already report theirs. The array was already computed and spent only on summary counts, so `PRODUCT042` and `PRODUCT060` through `PRODUCT063` were unreachable to any machine reader of the citations command. They are reachable now.

## 0.7.0

### Minor Changes

- 5c1b1ac: Product Changes: `PRODUCT028`, a `superseded/` archive, and a product diff that names its impact

  The specification's second refinement of RFC 4 determined the five points that previously did not fix an implementation's behaviour. Two of them override the defaults this toolkit chose, and three are confirmed with the behaviour made explicit.

  - **`PRODUCT028`** — applying a Product Change whose status is not `approved` now reports the diagnostic `PRODUCT028` instead of a codeless error. It exits `1` (the invocation is well formed; the finding is about the model), is evaluated before anything is written, and leaves the working tree untouched. `ApplyPlan.blockers` is gone: both apply preconditions are diagnostics now, so there is no second, codeless channel for a refusal.
  - **`changes/superseded/`** — `prodshape change archive` files a `superseded` change under `docs/product/changes/superseded/` rather than alongside refusals in `rejected/`. `superseded` is reachable from `approved`, so filing it as a refusal recorded a decision nobody made. One directory per terminal status; `change list --all` reports the new state, and `prodshape init` scaffolds the directory.
  - **The product diff names its impact** — every entry carries `kind` (`added`, `modified` or `removed`) alongside the artifact and, for an addition or a modification, the resulting digest. A removal leaves no content and so carries no digest. Both the text and the JSON report carry all three facts per entry. The diff is still computed from the applied result rather than read off the declared operations, is still reported rather than written into the archived change, and its determinism is semantic rather than byte-level.
  - **`PRODUCT108`** — the warning is state-based and syntactic, as it already was in substance: it is reported on every validation of a change in status `approved`, not only at the transition. An unresolved question is any Markdown list item under `## Open Questions` at any nesting depth, bullet or ordered, counted regardless of content — task-list checkboxes included, since nothing in the syntax says who checked one. Ordered and `+` markers were previously missed. Prose is not a question, so `None.` and an empty section stay silent.
  - **Baseline drift** — confirmed unchanged: it covers `operations.modify` and `operations.remove` only, and an artifact counts as changed when its normalized content digest differs from its digest at `base-revision`, so a formatting-only commit is not drift and an addition is never drift-checked.

## 0.6.0

### Minor Changes

- 705f623: Retire the delivery pipeline and implement the citation contract (RFC #4). The Product Definition evolves through Product Changes: validated as overlays, approved by a human, materialized by an explicit apply, and accepted when a human merges the pull request carrying the result.

  **Breaking changes:**

  - Removed `prodshape handoff` and `prodshape coverage` commands, and `prodshape change promote` in favour of `prodshape change apply`.
  - Removed `--change` and `--sdd` options from `prodshape validate` and `prodshape init`.
  - Removed core modules: `slices.ts`, `promote.ts`, `handoff.ts`, `references.ts`, `closure.ts`.
  - Removed schemas: `delivery-slice`, `product-handoff`, `product-coverage`.
  - Removed templates: `delivery-slice.yaml`, `product-context.md`, `product-handoff.yaml`.
  - Removed skills: `slice-product-change`, `prepare-sdd-handoff`.
  - Removed hooks: `validate-product-change`, `validate-before-handoff`, `verify-traceability`, `check-handoff-staleness`.
  - Removed config key `integrations.sdd`.
  - `adapter-openspec` reduced to `locateOpenSpecChange` only (removed `checkCoverage`, `checkSliceEvidence`, `findChangeHandoffDirs`).
  - Retired diagnostics PRODUCT030-032, 040, 041, 043, 044, 109 and 110 (codes reserved, never reused).
  - The `product-change` status enum is `draft`, `proposed`, `approved`, `applied`, `rejected`, `superseded`. `in-progress` and `implemented` are gone: whether accepted intent has been built is a fact about delivery, not about the product.
  - Change directories are `changes/active/<chg-id>/` with `proposed/`, archived to `changes/completed/` or `changes/rejected/`.

  **New features:**

  - `prodshape cite` emits a citation record (inline, marker-block, or sidecar-ledger form).
  - `prodshape citations verify` scans consumer documents and reports citation statuses.
  - `prodshape change validate [id]` compiles each live change into an overlay on the baseline and validates the result end to end, touching no baseline file.
  - `prodshape change apply <id> [--dry-run]` materializes an approved change, reports the product diff with each impacted artifact's resulting digest, and archives the change. It creates no commit and merges nothing: applying is not accepting.
  - `prodshape change list [--all]` lists live changes, or the whole change history.
  - `prodshape change archive <id>` files a rejected or superseded change.
  - `verification[].id`: optional stable scenario id on FR and QR artifacts, citable via anchor.
  - New diagnostics: PRODUCT020-027 for Product Changes and their overlays, PRODUCT060 (unresolved citation), PRODUCT061 (stale citation, warning), PRODUCT062 (tampered projection), PRODUCT063 (anchor not found), PRODUCT108 (approved with unresolved open questions, warning). PRODUCT042 generalized to citation digests.
  - Schema vendoring: `pnpm schemas:sync` copies the normative schemas, including `product-change`, from the spec repository.
  - `init` scaffolds `docs/product/changes/{active,completed,rejected}/`.

  See [RFC #4](https://github.com/product-definition-as-code/spec/blob/main/rfcs/0004-delivery-model-reset.md) and [issue #52](https://github.com/juangcarmona/productshape/issues/52) for details.

## 0.5.0

### Minor Changes

- 100b7bc: The Product Snapshot becomes a navigable graph. Every artifact reference on the generated page is now a link in both directions — the declared frontmatter references and the derived reverse views ("referenced by") no authored file states. An inline SVG visualization presents the model's shape: selecting a node highlights its relationships and jumps to the artifact. Client-side search over artifact IDs, titles and content works fully offline. Still one self-contained, read-only, byte-identical file with no external resources and no dependencies.

  This completes `CHG-SNAPSHOT-001` (second and final delivery slice): the full snapshot scope — browse, read, follow, visualize, search — is delivered.

## 0.4.0

### Minor Changes

- e58311c: Add the Product Snapshot: `prodshape graph --format html` generates one static, self-contained, read-only HTML page projecting the whole product model — every artifact rendered and organized by kind with visible status badges, frontmatter metadata, anchor navigation, and the source revision stamped on the page. The file opens from local disk with no server, no network and no scripts, and regenerating from identical model content yields a byte-identical file.

  This is the first delivery slice of `CHG-SNAPSHOT-001`: it introduces the Product Explorer — the person who wants to understand the product deeply without cloning a repository or running a CLI. Relationship links, the graph visualization and client-side search arrive with the second slice.

  `@prodshape/core` gains `buildSnapshotHtml` and a minimal deterministic Markdown renderer (`renderMarkdown`, `escapeHtml`) with no new dependencies.

## 0.3.0

### Minor Changes

- 01303f8: Add `ps:explore` — a product-graph-aware thinking partner before `ps:change`.

  **New skill: `explore-product`.** Before committing to a Product Change, engineers can invoke `/ps:explore` (or `/product:explore`) to clarify a fuzzy idea against the existing product model. The skill reads the full product graph upfront, reasons from a high-altitude structural view to surface gaps, inconsistencies, and affected artifacts, and ends with an explicit offer to hand off to `ps:change`. When the model is absent or minimal it explains ProductShape's artifact vocabulary instead (greenfield mode). If `ps:change` detects that a request is ambiguous, it warns the user and recommends `ps:explore` before proceeding.

  This fills the missing entry point in the ProductShape workflow: product engineers previously had no guided way to explore a fuzzy idea before `ps:change` required a well-formed request.

## 0.2.0

### Minor Changes

- d8841a0: Improvements from the first adoption outside this repository.

  **Discoverable authoring contract.** Artifacts accept an optional `provenance` object recording the evidence behind recovered knowledge (`source` and `confidence` required, `recovered-from` optional), and a `draft` artifact resting on `confidence: low` reports the new warning `PRODUCT111`. `docs/specification/frontmatter-reference.md` documents every field of all 13 document kinds, generated from the schemas, and `prodshape schema <kind>` prints the same contract without needing a repository. A conformance test fails the build if the document and the schemas drift.

  **`prodshape fix --filenames`** resolves `PRODUCT101` by renaming artifact files to match their ID casing, including on Windows and macOS where a case-only rename is otherwise a silent no-op. `--dry-run` exits non-zero when anything would change, so filename drift finally has a CI gate.

  **`prodshape init --dry-run`** reports what initialization would create, preserve, regenerate or overwrite without writing anything, and exits non-zero on conflicts. Scaffolded directories now carry `.gitkeep` so the recommended layout survives a commit, and `--flat` opts out of it. `doctor` gains model validation and an authoring-templates check.

  **The `ps:*` command shorthand is now opt-in** via `integrations.shorthand-commands` (default `false`); `init --shorthand` sets it. Provider installation now deletes managed files it no longer generates, guarded by digest, so opting out does not strand them.

  Breaking for library consumers: `installProvider` and `updateIntegrations` take an options object instead of positional arguments, and `InstallResult` gains `removed`. The CLI's behaviour is unchanged apart from the new commands and flags.

### Patch Changes

- c48d95f: Fix `prodshape fix --filenames --dry-run` writing to disk.

  Recovery of a rename interrupted between its two steps ran before the dry-run check, so asking what the command _would_ do renamed the leftover file and then reported `Dry run: nothing was changed.` That contradicted the command's own contract (`FR-FIX-001`) and the guarantee the sibling `init --dry-run` is built on.

  Recovery is now split into `planFilenameRecovery` (read-only classification) and `applyFilenameRecovery`, matching the plan/apply pairs used elsewhere in the toolkit. A dry run reports `would recover <path>` and performs no rename; a pending recovery still counts toward the non-zero exit code, so the CI gate is unaffected. `--format json` gains a `wouldRecover` field so a planned recovery is distinguishable from a performed one.

## 0.1.0

### Patch Changes

- 84f6dbf: Conformance fixes for the v0.1 release candidate (fix-v01-conformance):

  - Promotion now requires coverage evidence per completed delivery slice (FR-PROMOTE-001). `planPromotion` accepts a `coverageProvider` port; the OpenSpec adapter discovers handoff sidecars deterministically (`findChangeHandoffDirs`, `checkSliceEvidence`); missing or unverifiable evidence is the new `PRODUCT044`; repositories without an SDD adapter must pass the new `--accept-external-evidence` flag explicitly.
  - `applyPromotion` is two-phase: a preflight that touches nothing on failure, then execution with the change-directory move last, so a failed promotion cannot leave a partially promoted baseline.
  - The CLI package installs the `product-definition` binary alias again (identical to `prodshape`), which generated skills and hooks invoke.
  - Coverage evidence is hardened: covered/partial entries need non-empty `specification` and `verification` arrays, evidence paths cannot be absolute or escape the repository, and entries for requirements outside `handoff.implements` are rejected.
  - `installProvider` preflights every target: files not owned by the installation lock, or owned but hand-edited, block `init --ai`, `integration add` and `integration update` (with the full conflict list) unless `--force`; refusals leave files and lock untouched.
  - `validation.warnings-as-errors` is enforced uniformly via `escalateWarnings` across baseline validate, change validate, handoff generation, graph generation and promotion.

- 3bdfce6: Graduate the CLI to a stable release: promote `0.1.0-alpha.1` to `0.1.0` on the `latest` dist-tag. This is the first stable CLI now that the supporting packages (`@prodshape/core`, `distribution`, `adapter-openspec`, `integration-claude`, `integration-copilot`) are published at `0.1.0`.
