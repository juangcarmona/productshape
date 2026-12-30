---
id: SB-REACHES-APART
type: structured-behaviour
title: The declared and the cited reach of a pull request are reported apart
status: draft
illustrates:
  - UC-PULL-REQUEST-REPORT
uses-terms:
  - TERM-CITATION
  - TERM-PRODUCT-ARTIFACT
given:
  - A pull request carries a Product Change that modifies a business rule
  - The pull request also changes a test file that cites the same business rule and a use case
when: The pull request report is generated
then:
  - The declared reach lists the business rule
  - The cited reach lists the business rule and the use case
  - No count in the report adds the two reaches together
  - The report says that code without citations is not in the cited reach
---

## Intent

Keep what a change declares apart from what citations suggest. The declaration is certain; a citation is a lead, and code without one is invisible to it.

## Boundaries

This example does not say how the reviewer should weigh the two reaches, and it does not cover the gaps the report lists for each.
