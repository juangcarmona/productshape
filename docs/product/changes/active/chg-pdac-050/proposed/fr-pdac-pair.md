---
id: FR-PDAC-PAIR
type: functional-requirement
title: Select and report the PDaC specification/serialization pair
status: active
derived-from:
  - UC-VALIDATE
  - UC-CHANGE
  - UC-CITATIONS-VERIFY
verification:
  - id: S1
    scenario: An explicit 0.5.0 selection with v1alpha2 applies the active-only knowledge warning populations
  - id: S2
    scenario: A v1alpha2 repository with no explicit specification selection keeps the 0.3.0 populations
  - id: S3
    scenario: A specification version inconsistent with the selected serialization is rejected before model discovery
  - id: S4
    scenario: Machine-readable validation output reports the specification and serialization versions applied
---

## Requirement

The product MUST accept an explicit specification version beside the serialization version. The supported pairs are 0.2.0 with `v1alpha1`, 0.3.0 with `v1alpha2` and 0.5.0 with `v1alpha2`. An unsupported or inconsistent pair MUST be rejected as an invalid invocation before model discovery. Without an explicit specification version, the product MUST apply the pair it applied before this requirement: 0.2.0 for `v1alpha1` and 0.3.0 for `v1alpha2`.

Under 0.5.0, the `PRODUCT103`, `PRODUCT105`, `PRODUCT106` and `PRODUCT107` populations MUST contain active artifacts only, while every non-retired artifact still counts as a relationship source and reachability still runs over the whole product graph. Under 0.2.0 and 0.3.0 the populations MUST stay as released.

Validation, Product Change validation and citation verification MUST report the applied pair in their machine-readable output.

## Rationale

A conformance claim and a diagnostic set are both statements about a pair. When two specification versions share a serialization, only an explicit selection keeps the diagnostics of an unchanged repository stable across tool upgrades.
