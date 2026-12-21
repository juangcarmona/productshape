---
id: UC-EVIDENCE-COVERAGE
type: use-case
title: See which verification entries have recorded test results
status: active
primary-actor: ACT-PRODUCT-ENGINEER
supporting-actors:
  - ACT-PRODUCT-STAKEHOLDER
bounded-context: BC-DELIVERY-INTEGRATION
governed-by:
  - BR-CANONICAL
  - BR-SDD
uses-terms:
  - TERM-CITATION
  - TERM-PRODUCT-ARTIFACT
  - TERM-CURRENT-PRODUCT-MODEL
---

## Goal

A derived, read-only report of what explicitly selected Verification Evidence records for each verification entry of the Functional Requirements, Quality Requirements and Structured Behaviours of the product, with counts for requirements and Use Cases and no verdict of their own.

## Trigger

The Product Engineer runs `prodshape evidence coverage`, directly or in continuous integration, to answer "what has passing tests" for themselves or for a Product Stakeholder. The Stakeholder reads the generated page or the Markdown summary and never runs the command.

## Preconditions

- The product model is loaded and valid.
- The specification version in force is 0.5.0, which defines coverage views.
- Evidence documents, when any, are passed explicitly or configured explicitly.

## Main Flow

1. The actor runs `prodshape evidence coverage` and selects the output format.
2. The product loads the model and each selected evidence document and evaluates every evidence citation.
3. Each result is attached to the verification entries it supports under the specification's rules.
4. Each entry is reported with its state, its reason, its current results by outcome and level, and its stale count.
5. Requirements and Use Cases are reported with the counts of their entries by state.

## Alternative Flows

- No evidence document is selected: every entry reports No evidence, a plain notice says so and the command succeeds.
- An evidence document records a revision other than the model revision: the report warns that the results were recorded at another commit.
- The actor selects draft or deprecated artifacts as well as active ones: their entries are grouped by artifact status and separated from the active ones.

## Failure Conditions

- A selected evidence document is malformed or cites an artifact that is not a Structured Behaviour, Functional Requirement or Quality Requirement (PRODUCT080, PRODUCT081).
- The selected specification version is below 0.5.0.

## Postconditions

- Nothing is written to the product model, and nothing the command reports is used as a precondition for apply or acceptance.
