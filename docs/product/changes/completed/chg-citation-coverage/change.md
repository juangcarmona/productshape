---
id: CHG-CITATION-COVERAGE
type: product-change
title: Report where product artifacts are cited and which are not
status: applied
base-revision: 7eeb1d8
operations:
  add:
    - UC-CITATION-COVERAGE
    - FR-CITATION-COVERAGE
    - FR-EXPLORER-CITATIONS
  modify:
    - BR-CANONICAL
    - FR-EXPLORER-ADDRESSING
    - FR-EXPLORER-CATALOG
    - FR-EXPLORER-ORIENTATION
    - FR-EXPLORER-PAGE
    - FR-EXPLORER-PROJECTIONS
    - FR-EXPLORER-READER
    - FR-EXPLORER-RECORDED-RESULTS
  remove: []
---

## Problem

Teams ask what is left to build. PDaC records no implementation status, and the evidence coverage view only answers for products that record test results. Most products do not record them yet, but their specifications already cite the artifacts they deliver. ProductShape verifies each citation it finds and never says which artifacts have none, so a team cannot see where to look first.

The evidence coverage view comes close: on an entry without results it says "Cited by code, no test evidence". That text is wrong when the citation is in a specification, which is the usual case: it makes something specified read as something built.

The Product Explorer also shows recorded results for active artifacts only. A product whose model was recovered and is still draft sees an empty page.

## Intended Product Outcome

A Product Engineer runs one read-only command and gets every use case, requirement, business rule, constraint and structured behaviour in one of five states: Cited in code or tests, Mentioned in code or tests, Cited in documents only, Cited out of date, or Not cited. Draft and active artifacts are counted apart. Each artifact that is not cited shows what its provenance records, so a person can check it: cite it when the product already does it, or take it to the backlog when it does not. The Product Explorer can show the same report beside the recorded test results, with a switch on the maps for each.

## Rationale

A missing citation is a reason to look, not an answer. The view therefore reports references and never says implemented, complete or proof. It keeps a verified citation apart from a bare identifier found in code or tests, because an identifier carries no digest and cannot go stale.

Decided at approval: actors, journeys, terms, bounded contexts and domain lifecycles stay out of the default kinds, because a delivery document has no reason to cite each one, and `--kind` selects them. Coverage and Citations stay two switches, of which one can be on. The code and test paths are given on the command line and are not configuration.

## Affected Product Areas

Citations and the generated, non-authoritative views over the model. Validation, citation verification, apply and acceptance are untouched, and the view is never a precondition for any of them.

## Open Questions

None.

## Product Acceptance

For a fixture model, the packaged CLI tells an artifact cited in code from one cited in documents only, one mentioned in code and one nothing cites, and the Product Explorer generated with the same options embeds the same states. Repeated runs over identical inputs produce identical JSON. Without `--citations` the page carries no citation data.

## Out of Scope

A score or percentage; inferring that an artifact is cited because a related one is; creating backlog items; any change to the Overview map or to the layout of any map; any use of the view in validation, apply or acceptance.
