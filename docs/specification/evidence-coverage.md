# `prodshape evidence coverage`

> Available since `@prodshape/cli@0.28.0`. It implements the optional _Coverage views_ section of the PDaC 0.5.0 [Verification Evidence](https://github.com/product-definition-as-code/spec/blob/main/spec/verification-evidence.md#coverage-views) chapter ([RFC 0183](https://github.com/product-definition-as-code/spec/blob/main/rfcs/0183-evidence-coverage-by-verification-entry.md)). Read [what this view is and is not](../methodology/evidence-coverage.md) first.

```bash
prodshape --spec-version 0.5.0 evidence coverage [options]
```

The command is derived and read-only. It reads the model and the evidence documents you name, writes nothing to the repository (only the file you pass to `--output`), and nothing it reports is a precondition for validation, apply or acceptance.

## Options

| Option | Meaning |
| --- | --- |
| `--format <format>` | `text` (default), `json`, `markdown` or `html`. `html` needs `--output`. |
| `--evidence <path>` | An evidence document to read. Repeatable. Relative paths resolve from the working directory. When present, it replaces the configured paths. |
| `--status <statuses>` | Artifact statuses to include, comma-separated from `active`, `draft`, `deprecated`, `retired`. Default `active`. Other statuses are shown as separate groups after the active one, never mixed into its counts. |
| `--scope <ids>` | Limit the view to these artifact IDs (repeatable or comma-separated). See [Partial views](#partial-views). |
| `--output <file>` | Write the result to this file instead of standard output. |
| `--explorer-url <url>` | Base URL of a published Product Explorer. Each artifact on the page links to `<url>#/artifacts/<ID>`. Without it the page has no links. |
| `--root <dir>` | Product repository root, as for the other commands. |
| `--spec-version <0.5.0>` | Global option. Coverage views are defined by 0.5.0; any other pair is refused with exit code `2` before the model or any evidence is read. A repository that selects nothing applies 0.3.0, so pass `--spec-version 0.5.0` explicitly. |

Evidence documents are always named, never discovered: the Verification Evidence chapter forbids scanning arbitrary JSON as evidence. The global `--current-evidence` option is unrelated and keeps its meaning for `citations verify` and `change apply`.

## Partial views

`--scope` limits the view to part of the model, for example one bounded context, one Use Case or one requirement, so a run can answer a narrower question. Each ID is selected together with what belongs to it or derives from it:

- a bounded context selects the artifacts whose `bounded-context` names it;
- anything derived from a selected artifact (`derived-from`) is selected, transitively;
- the Structured Behaviours that a selected requirement references with `scenario-ref` are selected.

The selection only chooses what to show. An entry has the same state in a partial view as in the whole one, because support is never inferred through these relationships. A Use Case appears with counts only when the Use Case itself is selected, so its counts never describe part of its requirements. `--status` still applies: an ID whose status is left out is named in a notice.

A partial view says so. The JSON carries `scope` (`requested`, in code-point order, and every selected `artifacts` ID) only when `--scope` is used, every format carries a "Partial view" notice, and its counts say nothing about the rest of the model. An ID that is not in the model is refused (exit 2) instead of printing an empty view. The same IDs in any order give byte-identical output.

## Configuration

Evidence paths and the Explorer URL can be configured under ProductShape's own namespace of the reserved `extensions` key in `.product/config.yaml`, so you do not pass them on every run:

```yaml
version: v1alpha2
extensions:
  prodshape:
    evidence:
      paths:
        - docs/evidence/verification-evidence.json
      explorer-url: https://example.org/product/explore/
```

Paths resolve from the configuration root. Unknown keys under `evidence` and malformed values are `PRODUCT050`, so a misspelt key cannot silently select no evidence. The configuration never changes the meaning of a diagnostic.

## Entries and states

The unit is the **verification entry**: each item of a Functional or Quality Requirement's `verification` list, and the one implicit entry of each Structured Behaviour. Support follows the specification exactly:

| Entry                                   | Supported by a citation of                        |
| --------------------------------------- | ------------------------------------------------- |
| inline scenario with an `id`            | the requirement, with `anchor` equal to that `id` |
| inline scenario without an `id`         | the requirement, with no `anchor`                 |
| `scenario-ref`                          | the referenced Structured Behaviour               |
| a Structured Behaviour's implicit entry | that Structured Behaviour                         |

Nothing else supports an entry, and support is never inferred through relationships. A citation of a requirement with no anchor, on a requirement that has no inline entry without an `id`, supports no entry and is reported as a **requirement-level result**.

Each entry gets one state:

| State | Rule |
| --- | --- |
| Passing | At least one current `passed` result, and no current `failed` or `inconclusive` one. |
| Failing | At least one current `failed` or `inconclusive` result. A current pass next to it is reported and cancels nothing. |
| Stale | No current result, and at least one `stale` result (its citation names an older digest of the artifact). |
| No evidence | No supporting result. When a consumer document cites the artifact, the reason says "Cited in a consumer document, no test evidence". |

Only results whose citation is `current` count as support. Stale results are counted separately. Results whose citation is `tampered` or `unresolved` support nothing and are counted as unusable in the document summary. Verification **level** (`domain`, `manual`, `exploratory`, and so on) is reported beside each result and by level in the JSON; it is never merged into the outcome.

Requirements show the counts of their entries by state, for example "2 of 3 scenarios passing, 1 failing". A Use Case shows the counts of the entries of the requirements derived from it, in the group of those requirements' status. Neither has a state, score, percentage or verdict of its own.

## Output

- `text`: header, notices and warnings, then each status group with its Use Case roll-ups, requirements and entries with their reasons.
- `markdown`: a compact table per status group, one square per entry (🟩 passing, 🟥 failing, 🟨 stale, ⬜ no evidence) and the counts in text, then the failing and stale entries. Use it for a GitHub job summary or a PR comment, which cannot embed the page.
- `json`: deterministic. Top-level keys are `schema` (`prodshape/evidence-coverage/v1alpha1`), `contract` (`{ specification, serialization }`, the pair applied), `statement`, `statuses`, `modelRevision`, `documents`, `notices`, `warnings`, `entries`, `requirementLevelResults`, `requirements`, `useCases`, `summary` and `diagnostics`. Entries are ordered by artifact ID in Unicode code-point order, then by position. Identical repository content, configuration and evidence documents give byte-identical output.
- `html`: one self-contained page with the data embedded as JSON, a legend, filter buttons (all, needs attention, all entries passing, some without evidence), stacked bars per requirement and Use Case, and Explorer links. It reuses the Product Explorer's design tokens and kind icons, follows the system light or dark appearance and is laid out for a phone. It is a separate page; the Product Explorer can show the same data, as the next section describes.

## In the Product Explorer

`prodshape --spec-version 0.5.0 graph --format html --evidence <path>` (repeatable), or `--evidence-from-config` to read `extensions.prodshape.evidence.paths`, generates the Product Explorer with the same coverage this command computes for active artifacts. Add `--evidence-status active,draft` for other statuses. The two surfaces share one computation, so they never disagree about an entry. On that page:

- the header names the evidence run revision;
- the Overview shows the totals of entries by state, each a link to the Catalog filter;
- the Reader of a Functional Requirement, Quality Requirement or Structured Behaviour lists each entry with its state, reason and tests;
- the Reader of a Use Case or bounded context shows counts and a stacked bar, never a state of its own. A bounded context also lists the requirements and behaviours it selects (the same selection as `--scope`), each with its counts;
- the Catalog offers a "Recorded results" filter by entry state (`r=` in the address), which combines with the other filters;
- the Overview, Focus and Columns maps offer a **Coverage** switch in their bar, off by default (`o=c` in the address). Turned on, each artifact with entries in scope carries one bar across the foot of its box, divided between the states of its entries in proportion to their number (Failing, Stale, No evidence, Passing). The bar is always as wide as the box: it is not a progress bar and has no percentage. Pointing at it lists every state's count. The legend has a line of its own under the switches. The Overview map has no marks;
- the Overview opens with one line above its map: the count of entries in each state present, each a link to the Catalog filter. With `--citations` the same line counts the covered artifacts by citation state.

Without an evidence option the page carries no evidence data and no Coverage switch. No map changes until the switch is on. Evidence below specification 0.5.0, or with a format other than `html`, is refused with exit code 2. This implements `CHG-EXPLORER-RECORDED-RESULTS` and `CHG-EXPLORER-COVERAGE-MAPS` (phases 1 and 2 of issue #344).

## Warnings and exit codes

- When an evidence document records a revision other than the model's, the report warns that the results were "recorded at X, not at this commit". Evidence for another revision is the most common cause of misleading output.
- With no evidence document, every entry is No evidence, a plain notice says so and the exit code is `0`. On inline entries, No evidence often means the test recorder cannot cite requirements (for example, it finds only Structured Behaviour IDs in test titles), not that nothing is tested.
- `0`: the view was produced. `1`: the model is invalid, or a selected evidence document has an error (`PRODUCT080` malformed, `PRODUCT081` duplicate test ID or disallowed cited kind, or a citation error); the view is still printed. `2`: invalid invocation or configuration, including a specification version below 0.5.0.
