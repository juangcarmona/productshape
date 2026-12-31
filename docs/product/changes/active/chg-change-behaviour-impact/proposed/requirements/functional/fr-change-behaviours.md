---
id: FR-CHANGE-BEHAVIOURS
type: functional-requirement
title: Account for Structured Behaviours in every Product Change the AI assistant elaborates or refines
status: draft
derived-from:
  - UC-CHANGE
  - BR-AI
verification:
  - id: S1
    scenario: For each artifact a change adds, modifies or removes, the AI assistant lists the Structured Behaviours that illustrate it and says for each whether it stays, is modified, is removed or no longer holds
  - id: S2
    scenario: For each new or changed observable outcome, the change carries a proposed Structured Behaviour, or an open question that says why the outcome has no example yet
  - id: S3
    scenario: A behaviour that differs by variant is proposed as one Structured Behaviour, or one verification scenario with an id, per variant, so a test can cite exactly the variants it checks
  - id: S4
    scenario: The AI assistant reports the tests that cite each affected Structured Behaviour as leads to review, outside the change
  - id: S5
    scenario: A case an existing Structured Behaviour leaves undecided is recorded as an open question of the change that modifies it, and never as drift
  - id: S6
    scenario: A change without any Structured Behaviour still validates, and no diagnostic reports it
  - id: S7
    scenario: When an answer given while refining a live change alters an observable outcome, the AI assistant updates or proposes the Structured Behaviour for it in the same change
  - id: S8
    scenario: A case a Structured Behaviour leaves undecided, found while writing a test outside any change, leads to a draft Product Change that modifies that Structured Behaviour and lists the case as an open question
---

## Requirement

When the AI assistant elaborates a Product Change, or refines a live one through an interview, it MUST account for the Structured Behaviours of what the change touches. In a refinement, this applies to every answer that adds or alters an observable outcome or the set of artifacts the change touches. For each artifact the change adds, modifies or removes, the assistant MUST list the Structured Behaviours that illustrate it, using the product graph, and MUST say for each one whether it stays as it is, is modified by the change, is removed by the change, or no longer holds and needs a decision. A Structured Behaviour the change modifies or removes MUST be under the matching operation, with its complete proposed artifact for a modification.

For each observable outcome the change adds or alters, the change MUST carry a proposed Structured Behaviour that makes it concrete, or an open question that names the outcome and says why it has no example yet. Where a behaviour differs by variant, such as a rule that applies daily, weekly, monthly or yearly, the assistant MUST propose one Structured Behaviour per variant, or one verification scenario with an `id` per variant in the requirement, rather than one example that covers them all. Either lets a test cite exactly the variants it checks, by the Structured Behaviour or by the scenario's anchor; no other declaration of checked variants exists.

The assistant MUST report, outside the change, the tests that cite each affected Structured Behaviour, as leads to review and not as the extent of the work.

A case that an existing Structured Behaviour leaves undecided is a gap inside the product model, not a difference between a consumer and the model. The assistant MUST record it as an open question of the change that modifies that Structured Behaviour, and MUST NOT record it as drift. When the gap is found outside any change, such as while reading code, writing a test or binding consumer documents, the assistant MUST open a draft Product Change that modifies that Structured Behaviour and lists the case under its open questions, linking the ticket that tracks it when one exists. The OpenSpec and Spec Kit integrations and the binding skill MUST direct the consumer to do the same. A draft change decides nothing: it makes the gap visible to every report that shows Structured Behaviours put in question by a live change.

This is guidance for the assistant. A change without a Structured Behaviour MUST still validate, and no diagnostic reports the absence: whether an outcome needs an example is a product decision.

## Rationale

Structured Behaviours are the part of the definition a test can check outcome by outcome, so they are where end-to-end tests come from and where recorded evidence lands. A change that alters behaviour and leaves its examples untouched leaves the tests that cite them checking the old meaning, and the citations going stale is the only signal. Asking the assistant to account for them while it elaborates the change puts the question where the decision is made.

In a pilot, more than a third of the use cases a pull request touched had no Structured Behaviour at all, and a defect hid in a behaviour whose example said nothing about which day a monthly rule falls on while its weekly test passed. One example per variant lets a test cite exactly what it checks, and an uncited variant then shows as untested.

The rule is guidance and not a diagnostic because whether an outcome deserves an example is a judgement about meaning. Deterministic tools enforce structure, the assistant does the understanding, humans decide; a warning on every change without an example would be noise on the changes that rightly have none.

An undecided case is kept out of drift because drift counts disagreements between a consumer and the model. Mixing in gaps of the model itself would make that count mean two things.

## Acceptance Scenarios

- A change modifies a business rule that two Structured Behaviours illustrate. The assistant lists both, proposes a modified version of the one the new rule contradicts and says the other stays as it is.
- A change adds a monthly variant to a repeating rule. The assistant proposes one Structured Behaviour for the monthly case, next to the existing weekly one.
- While a live change is refined, the engineer answers that a refund window is 14 days instead of 30. The assistant modifies the Structured Behaviour that stated 30 days in the same change.
- While writing a test, the author finds that a Structured Behaviour does not say which day a monthly rule falls on. A draft Product Change that modifies that Structured Behaviour is opened with the question, and the behaviour shows as put in question until the change is decided.
- A change adds an outcome nobody can state an example for yet. The change carries an open question naming the outcome, and it validates.
