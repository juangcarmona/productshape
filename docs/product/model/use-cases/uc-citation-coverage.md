---
id: UC-CITATION-COVERAGE
type: use-case
title: See which product artifacts nothing cites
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

A list of the product artifacts that no consumer document cites, so that a person can check each one and either cite it or plan it.

## Trigger

The Product Engineer runs `prodshape citations coverage`, directly or in continuous integration, to answer "what should we look at next". The Stakeholder reads the Product Explorer or the Markdown summary.

## Preconditions

- The product model is loaded and valid.

## Main Flow

1. The actor runs `prodshape citations coverage`, and names the code and test paths to search when they want them read.
2. The product verifies the citations in the consumer documents, and looks for artifact identifiers in the named paths.
3. Each artifact is reported in one state, with the documents and files that refer to it.
4. For each artifact that is not cited, the actor checks the product. They cite the artifact when the product already does it, or take it to the backlog when it does not.

## Alternative Flows

- No code or test path is named: the report says that only documents were read.
- Some citations are tampered or unresolved: they are not counted, and the report says how many there are.

## Failure Conditions

- The product model is invalid.
- A named path does not exist.

## Postconditions

- Nothing is written to the product model, and nothing the command reports is used as a precondition for apply or acceptance.
