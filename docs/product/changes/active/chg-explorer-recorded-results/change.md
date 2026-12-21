---
id: CHG-EXPLORER-RECORDED-RESULTS
type: product-change
title: Show recorded test results in a Product Explorer generated with evidence
status: proposed
base-revision: 2d8adc7
operations:
  add:
    - FR-EXPLORER-RECORDED-RESULTS
  modify:
    - BR-CANONICAL
    - FR-EXPLORER-CATALOG
    - FR-EXPLORER-ORIENTATION
    - FR-EXPLORER-PAGE
    - FR-EXPLORER-READER
    - UC-EXPLORER-BROWSE
  remove: []
---

## Problem

The evidence coverage view (CHG-EVIDENCE-COVERAGE, #342) is a separate page. A reader who is already in the Product Explorer, reading a Use Case or a requirement, has to leave it and open another file to see which tests cite that artifact and what they reported. Accepted requirements keep evidence out of the Product Explorer today: BR-CANONICAL derives it from canonical files only, FR-EXPLORER-CATALOG forbids filters on properties the model does not record, FR-EXPLORER-ORIENTATION derives the Overview from the compiled model only, and FR-EXPLORER-PAGE ties determinism to model content.

## Intended Product Outcome

A Product Engineer generates the Product Explorer with explicitly selected evidence. A stakeholder then reads recorded test results per verification entry in the Reader, narrows the Catalog by entry state, opens from a bounded context the requirements and behaviours it selects, and sees totals on the Overview, all computed by the same rules as the evidence coverage command. Without evidence the page carries no evidence data. The maps are unchanged.

## Rationale

This is phase 1 of issue #344. It keeps the limits of the coverage view (the unit of status is the verification entry; counts and stacked bars only; no implemented, complete or proof) and adds narrow, named exceptions to the requirements that forbid evidence today, each pointing at FR-EXPLORER-RECORDED-RESULTS. A map overlay would need a change to FR-EXPLORER-PROJECTIONS and is left for after #339.

## Affected Product Areas

Product Explorer generation, Reader, Catalog and Overview. Validation, apply, acceptance and the authored model are untouched.

## Open Questions

Resolved for this change by narrowing scope. Option shape: generation takes `--evidence` and `--evidence-from-config` on `graph --format html`; a separate command is not added. Payload size: the page embeds only entries, states, counts and test identifiers, not the evidence documents. Statuses shown: the same as the coverage command's default. Bounded-context roll-ups are counts only.

## Product Acceptance

For the evidence coverage fixture, the packaged CLI generates a Product Explorer without evidence that carries no evidence data, and one with evidence whose Reader sections, Catalog filter and Overview totals match the JSON of `prodshape evidence coverage` for the same inputs. Repeated generation with the same inputs is byte-identical. A specification version below 0.5.0 is refused. No recorded-results surface uses the forbidden labels. No independent review or execution of this change is claimed by recording it.

## Out of Scope

Any change to the Overview, Focus or Columns maps or the Business Lens; a score, percentage or verdict for any artifact; reading evidence that is not explicitly selected; persisting recorded results as product state; any use of them in validation, apply or acceptance.
