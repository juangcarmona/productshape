---
id: CHG-PUBLIC-EXAMPLE-RESULTS
type: product-change
title: Show recorded test results, citations and a rule change in the public example
status: applied
base-revision: 0f93302
operations:
  add: []
  modify:
    - FR-PUBLIC-SITE
  remove: []
---

## Problem

The public site is generated with a CLI that shows recorded test results and citation coverage, but its example Product Explorer is generated without either. A reader cannot see what the current release adds. In a healthy example every result is passing or missing, so the example also never shows what ProductShape does when a rule changes.

## Intended Product Outcome

A reader opens the example product on the public site and sees its recorded test results and which artifacts its code and tests cite. A second page shows the same product after one business rule changes and its code, tests and specification do not. There, the reader sees outdated test results and citations.

## Rationale

The rule change is the case ProductShape exists for, and the example already has the code and tests to show it. Generating both pages from one authored model on every build keeps them true to the release that publishes them.

## Affected Product Areas

The public site and its example product. The Product Explorer, the CLI and the engineering portal do not change.

## Open Questions

None.

## Product Acceptance

From the public home page, a reader reaches both pages. The first shows recorded results and citations. The second says it is a changed version of the example and marks the affected results and citations as out of date.

## Out of Scope

Recorded test results and citation coverage for ProductShape's own model.
