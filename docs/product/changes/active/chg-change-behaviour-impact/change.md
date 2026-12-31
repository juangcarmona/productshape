---
id: CHG-CHANGE-BEHAVIOUR-IMPACT
type: product-change
title: Make every Product Change account for the Structured Behaviours it touches
status: draft
base-revision: 'ef05aa9'
operations:
  add:
    - FR-CHANGE-BEHAVIOURS
    - SB-CHANGE-NAMES-AFFECTED-BEHAVIOURS
  modify:
    - UC-CHANGE
  remove: []
---

## Problem

The change workflow asks the AI assistant to find the artifacts an outcome requires added, modified or removed, and says nothing about Structured Behaviours. The assistant therefore treats them like any other artifact and usually leaves them out: it writes the requirement and forgets the example. The examples are what end-to-end tests are written from and what recorded evidence supports, so a change that leaves them behind leaves its tests checking the old meaning. In a pilot, more than a third of the use cases one pull request touched had no Structured Behaviour at all.

## Intended Product Outcome

Every Product Change the AI assistant elaborates or refines says which Structured Behaviours illustrate what it touches and what happens to each. A new or changed observable outcome arrives with its example, or with an open question that says why it has none. Variants get one example each, as a Structured Behaviour or a verification scenario with an id. The tests that cite the affected examples are named as leads. A case an example leaves undecided becomes an open question of a change, never drift; when it is found outside any change, while reading code or writing a test, whoever finds it opens a draft change for it. Nothing of this is a validation rule: a change without an example still validates.

## Rationale

Structured Behaviours are the part of the definition that is checkable outcome by outcome, which makes them the shared ground between the product model and its end-to-end tests. The place to keep them current is the moment the change is elaborated, when the meaning is being decided anyway.

It stays guidance because whether an outcome needs an example is a judgement about meaning, and a warning on every change without one would be noise on the changes that rightly have none. If the guidance proves too weak in practice, a later change can propose a diagnostic with that evidence.

Decided in review: the accounting also applies when `refine-product` edits a live change, because an interview answer can alter an outcome as much as the first draft can.

Decided in review: an undecided case found outside any change leads to a draft Product Change that modifies the Structured Behaviour and lists the case as an open question. An issue alone would leave the model looking settled, and a new marker would be one more format outside the model.

Decided in review: a test states which variants it checks only through what it cites, a Structured Behaviour or an anchored scenario. A free-text declaration in the citation sidecar was considered and dropped, because the sidecar's contract admits no new field without a change to the PDaC specification.

The modified `UC-CHANGE` changes only steps 2 and 3 of its main flow; the rest of the flow, the gates and the lifecycle are unchanged.

## Affected Product Areas

Elaborating and refining a Product Change with the AI assistant, the change and refine skills it executes, and the guidance the OpenSpec and Spec Kit integrations and the binding skill give when a Structured Behaviour turns out to leave a case undecided.

## Open Questions

None.

## Product Acceptance

A reader of the accepted definition can tell that a change elaborated with the AI assistant lists the Structured Behaviours of what it touches, proposes one per new or changed outcome or records why not, splits variants, names the tests as leads, keeps undecided cases out of drift, and that none of this blocks validation.

## Out of Scope

A validation diagnostic for changes without Structured Behaviours, generating tests or `.feature` files from Structured Behaviours, the pull request report, and the format of test citations, which belong to other changes.
