---
id: CHG-EVIDENCE-COVERAGE
type: product-change
title: Report recorded test results per verification entry in a derived coverage view
status: proposed
base-revision: 464259a
operations:
  add:
    - UC-EVIDENCE-COVERAGE
    - FR-EVIDENCE-COVERAGE
  modify: []
  remove: []
---

## Problem

Stakeholders want to see which parts of a product have passing tests, which have failing or outdated ones and which have none. PDaC deliberately records no authored implementation status, and ProductShape has no view that relates Verification Evidence to the verification entries of requirements. `evidence verify` reports the status of each citation, not what the results say about each scenario. Two tools reading the same files could also disagree about which results support which scenario; PDaC 0.5.0 settles that in its Coverage views section (RFC 0183).

## Intended Product Outcome

A Product Engineer runs one read-only command over the model and explicitly selected evidence documents and gets, for each verification entry of each Functional Requirement, Quality Requirement and Structured Behaviour, the recorded results that support it, their outcomes and levels, and a stale count. The same data renders as text, deterministic JSON, a compact Markdown table and one self-contained static HTML page that a stakeholder can open without tooling and that links each artifact to the Product Explorer.

Requirements and Use Cases show counts and a stacked bar of their entries, never a verdict, score or percentage of their own. Every surface says that it reports recorded test results, not proof that behaviour is implemented.

## Rationale

The question "what has passing tests" can be answered honestly from data the product already reads. The specification forbids a single score or verdict and forbids presenting the view as proof, so the unit of status is the verification entry and the roll-ups are counts. The page is separate from the Product Explorer because `FR-EXPLORER-PROJECTIONS` allows exactly three map views and no colour that implies maturity the model does not record, and `FR-EXPLORER-BUSINESS-LENS` forbids presenting what the Explorer does not carry. Moving status into the Explorer would need its own Product Change to those requirements.

## Affected Product Areas

Verification Evidence integration and the generated, non-authoritative views over the model. No accepted artifact changes. The Product Explorer, validation, apply and acceptance are untouched, and the view is never a precondition for any of them.

## Open Questions

- Split topology: when code repositories hold the consumer documents and evidence, how does the model repository read them? CI could copy evidence into a selected location, or ProductShape could read configured consumer repositories at pinned revisions. This change supports only evidence documents passed or configured explicitly.
- Conflicting runs: evidence carries a revision, not a time order, so a current failure is shown next to a current pass. The specification requires this; whether a team wants a different policy is not decided here.
- Tracker items: GitHub or Jira issues cannot carry citations today, so work tracked only in a tracker shows as No evidence.
- Vocabulary: issue #338 settles one vocabulary for "declared example", "linked verifier" and "executed result" across the Business Lens and this view. This change uses "recorded test result" and does not settle it.

## Product Acceptance

For a fixture model and evidence documents, the packaged CLI reports all four entry states, an entry supported through a `scenario-ref`, a stale passed result counted as stale, a current passed and a current failed result reported together on one entry, and an unanchored result reported at requirement level. Repeated runs over identical inputs produce byte-identical JSON. The page shows the state and reason of each entry, the roll-ups and the Explorer links, and is usable at phone width and in dark mode. No independent review or execution of this change is claimed by recording it.

## Out of Scope

A score, percentage or verdict for a requirement, Use Case or product; labels such as implemented, complete or proof; inference of support through relationships; scanning arbitrary JSON for evidence; persistence of the view as product state; any use of the view in apply, acceptance or validation; placing status inside the Product Explorer; and an organisation-level dashboard.
