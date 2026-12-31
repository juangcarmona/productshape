---
id: SB-RECOVER-LABEL-CLASSIFIED
type: structured-behaviour
title: A per-claim label that describes a defect leaves the candidate as a proposed issue
status: draft
illustrates:
  - UC-RECOVER
uses-terms:
  - TERM-PRODUCT-ARTIFACT
given:
  - A recovered candidate body labels one claim as observed in the code
  - The same body carries a note that the current code does not enforce another claim
when: The assistant hands the initial change over to the engineer
then:
  - The handover lists both labels with a proposed class for each
  - The observed label is proposed as evidence for the initial change's evidence record
  - The note about the code is proposed as a defect for an issue
  - The candidate body is unchanged until the engineer confirms the classes
---

## Intent

Keep per-claim bookkeeping out of the accepted model without losing what it says: evidence keeps its detail in the change's evidence record, and a defect reaches a ticket instead of hiding in a model file.

## Boundaries

This example does not say how the engineer opens the issue, and it does not cover a model that was accepted with labels already in it, which an ordinary Product Change cleans up.
