---
id: CHG-SPEC-KNOWLEDGE
type: product-change
title: Bring into the model what only the specs of this repository said
status: applied
base-revision: 'd29d43b'
operations:
  add: []
  modify:
    - CON-BRAND
    - FR-DISTRIBUTION
    - FR-DOCTOR
    - FR-ENGINEERING-PORTAL
    - FR-EXPLORE
    - FR-EXPLORER-ADDRESSING
    - FR-EXPLORER-BUSINESS-LENS
    - FR-EXPLORER-CATALOG
    - FR-EXPLORER-LIFECYCLE
    - FR-EXPLORER-ORIENTATION
    - FR-EXPLORER-PAGE
    - FR-EXPLORER-PROJECTIONS
    - FR-EXPLORER-READER
    - FR-EXPLORER-TOPOLOGY
    - FR-GRAPH
    - FR-INIT-PRESERVE
    - FR-INSPECT
    - FR-PARSE
    - FR-SCHEMA
    - FR-VALIDATE-DIAGNOSTICS
    - UC-INIT
    - UC-RECOVER
    - UC-VALIDATE
  remove: []
---

## Problem

ProductShape kept 17 permanent specs beside its product model. Before they are retired (#364), each of their parts was compared with the model and the code. The specs described some behaviour that the model did not mention, and in a few places the model said something that the product does not do.

## Intended Product Outcome

The model says everything that the product does and only the specs recorded. Where the model and the product disagreed, and the spec and the product agreed, the model is corrected. No behaviour of the product changes with this Product Change, except one that FR-DOCTOR now states: the health report fails when the configuration names an AI integration that is not installed.

## Rationale

A spec can only be deleted when its knowledge lives somewhere else. Each sentence was added to the artifact that already owns its subject, after reading the code that does it.

Rules of the PDaC specification, such as ID prefixes, status values and diagnostic codes, are not repeated here. The specification owns them and `docs/specification/` references it.

Two corrections matter most. Initialization preserves an existing file, reports it and continues; the model said that it stopped and asked. A relationship line lights only when it touches the artifact that the reader attends to; the model could be read as lighting the lines between its neighbours too.

## Affected Product Areas

The Product Explorer, initialization, the distribution of AI integrations, the health report, validation and exploration.

## Open Questions

None.

## Product Acceptance

The model validates, and every part of the retired specs that describes product behaviour names an artifact that says it.

## Out of Scope

Behaviour that the specs described and the product does not have. It is recorded in issues.
