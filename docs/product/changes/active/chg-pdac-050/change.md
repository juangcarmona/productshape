---
id: CHG-PDAC-050
type: product-change
title: Select and report the PDaC specification/serialization pair, including v0.5.0
status: proposed
base-revision: 73206cd
operations:
  add:
    - FR-PDAC-PAIR
  modify: []
  remove: []
---

## Problem

PDaC 0.3.0 and 0.5.0 share serialization `v1alpha2`, so the serialization a repository declares no longer determines the semantic contract. RFC 0182 (accepted for 0.5.0) narrows the `PRODUCT103` and `PRODUCT105`-`PRODUCT107` populations to active artifacts; under 0.3.0 the same repository keeps the wider populations. The specification requires a tool supporting several versions to select and report the specification/serialization pair. ProductShape selects only the serialization, infers the specification version from it, and reports neither.

## Intended Product Outcome

A user selects the specification version explicitly when it is not implied by the serialization, and every validating command reports the pair it applied. Repositories that select nothing keep the contract they have today.

## Rationale

A conformance claim names a pair, and a diagnostic set is only reproducible when the pair that produced it is known. Making the selection explicit keeps an existing v0.3 repository from changing its warnings on upgrade.

## Affected Product Areas

Validation, Product Change validation and citation verification.

## Open Questions

None.

## Product Acceptance

The packaged CLI passes the v0.5.0 conformance cases under a 0.5.0 claim and the released 147 v0.3.0 cases under a 0.3.0 claim, with no skipped case.

## Out of Scope

Migration of this repository's own baseline, a configuration key for the specification version, and any change to the v1alpha1 contract.
