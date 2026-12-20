---
id: FR-EXPIRY
type: functional-requirement
title: Short links can expire
status: draft
derived-from:
  - UC-SHORTEN
verification:
  - scenario: An expired short link reports that it expired
---

## Requirement

A short link MAY carry an expiry time after which it MUST stop resolving.

## Rationale

Temporary campaigns should not leave links alive forever.

## Acceptance Scenarios

An expired link reports that it expired.
