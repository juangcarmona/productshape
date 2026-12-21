---
id: FR-SHORTEN
type: functional-requirement
title: Issue a resolving short link for every accepted URL
status: active
derived-from:
  - UC-SHORTEN
  - BR-VALID-URL
verification:
  - id: S1
    scenario: Submitting a well-formed URL returns a short link that resolves to it
  - id: S2
    scenario: Submitting a malformed URL is rejected with a reason
  - scenario: Query strings are preserved in the resolved URL
  - scenario-ref: SB-REJECT-MALFORMED
---

## Requirement

For every accepted URL, the service MUST issue a short link that resolves to exactly that URL.

## Rationale

Resolution is the whole value of a short link.

## Acceptance Scenarios

A well-formed URL yields a working short link; a malformed URL is rejected with a reason.
