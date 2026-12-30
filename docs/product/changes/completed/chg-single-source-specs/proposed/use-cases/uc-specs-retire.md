---
id: UC-SPECS-RETIRE
type: use-case
title: Retire the permanent specs of a repository, one at a time
status: active
primary-actor: ACT-REPOSITORY-MAINTAINER
supporting-actors:
  - ACT-PRODUCT-ENGINEER
  - ACT-AI-ASSISTANT
bounded-context: BC-DELIVERY-INTEGRATION
governed-by:
  - BR-SDD
  - BR-CANONICAL
  - BR-CHANGE
  - BR-AI
uses-terms:
  - TERM-CITATION
  - TERM-CURRENT-PRODUCT-MODEL
---

## Goal

The product model is the only permanent description of what the product does, and no behaviour or decision was lost on the way.

## Trigger

The health report or an integration update tells the Repository Maintainer that the repository keeps permanent specs.

## Preconditions

- The repository has a product model that validates and is not empty.
- It uses an SDD framework that ProductShape integrates with.

## Main Flow

1. The maintainer looks at the specs the repository keeps, grouped by area.
2. The maintainer turns the mode on. The specs that exist are recorded in a list, and new permanent specs are refused from then on.
3. The maintainer names one spec, or takes the one the product proposes.
4. The engineer, with an AI assistant if useful, compares each part of the spec with the model, the architecture and the code.
5. Each part ends in one place: the model with a test, the architecture, an issue, or dropped with a reason. New product behaviour enters the model through a Product Change.
6. When no part is pending, a person approves the removal, and the spec leaves the repository and the list.
7. The actors repeat steps 3 to 6 until the list is empty.

## Alternative Flows

- The spec is large: the work stops after some parts and continues later, or with another person, from the recorded progress.
- The spec is not about the product, repeats another one or describes something that no longer exists: a person confirms it, and its parts end in the architecture or are dropped with a reason.
- Two specs disagree: a person decides which one is right.
- The team decides to keep its specs: the maintainer turns the notice off.

## Failure Conditions

- A permanent spec is added, or the text of a recorded one changes, while the mode is on.
- A spec is removed while one of its parts is still pending.

## Postconditions

- The retired spec is gone, and each of its parts has a recorded place.
- Specs that were not named are unchanged.
