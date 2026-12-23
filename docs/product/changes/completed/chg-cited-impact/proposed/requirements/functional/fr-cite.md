---
id: FR-CITE
type: functional-requirement
title: Emit citation records in three forms
status: active
derived-from:
  - UC-CITE
  - BR-SDD
verification:
  - id: S1
    scenario: An inline structured reference is emitted and parseable
  - id: S2
    scenario: A Markdown marker block is emitted with embedded text
  - id: S3
    scenario: A YAML sidecar ledger is emitted and parseable
  - id: S4
    scenario: Naming a code or test file records the citation in the sidecar beside it at the artifact's current digest, keeps the other entries, and leaves the named file byte-identical
  - id: S5
    scenario: A sidecar that does not parse, an unknown artifact or anchor, a Markdown or YAML document, or a file outside the repository is refused and nothing is written
---

## Requirement

The product MUST emit citation records carrying the target artifact ID, a content digest, and an optional scenario anchor. A citation MAY exist as an inline structured reference, a Markdown marker block (optionally embedding canonical text delimited by machine-readable markers), or a YAML sidecar ledger. The `prodshape cite` command MUST produce a citation in any of the three forms on request.

The command MUST also be able to record a citation for a named code or test file in the sidecar beside it, reading the digest from the product model. Recording the same artifact and anchor again MUST update that entry's digest and MUST NOT change any other entry. The named file MUST NOT be modified. The result MUST be reportable without writing it, and recording a citation that is already current MUST change no byte. A document that carries its citation in a comment of its own MUST be refused, because a consumer uses one carrier.

## Rationale

Consumer documents reference product artifacts without re-stating them. A citation records what was cited and at what content digest, so that drift between a consumer document and the canonical model is machine-detectable rather than silent. Three forms accommodate different consumer workflows: inline references for single-line citations, marker blocks for embedded projections, and sidecar ledgers for bulk citation management.

## Acceptance Scenarios

- S1: an inline structured reference is emitted and parseable
- S2: a Markdown marker block is emitted with embedded text
- S3: a YAML sidecar ledger is emitted and parseable
- S4: a citation is recorded beside a test, another one is added later, and both verify as current while the test file is unchanged
- S5: a sidecar with invalid YAML is reported and left as it was
