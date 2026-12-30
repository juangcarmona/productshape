---
id: FR-SPECS-RETIRE
type: functional-requirement
title: Retire one permanent spec at a time, with recorded progress
status: active
derived-from:
  - UC-SPECS-RETIRE
  - BR-SDD
  - BR-CHANGE
  - BR-AI
  - BR-MUTATION
verification:
  - id: S1
    scenario: The overview groups the specs by framework and area and keeps a readable length in a repository with a thousand specs, and every spec can be listed on request
  - id: S2
    scenario: The product proposes one spec to continue with and states the reason
  - id: S3
    scenario: A spec is addressed by its name, and a name that two frameworks share is refused with the names that tell them apart
  - id: S4
    scenario: A spec is divided into parts, one for each scenario and one for the text around them, and nothing in its documents is left outside a part
  - id: S5
    scenario: Recording that a part is in the model names artifacts that exist and a test that cites one of them, or a reason why no test applies
  - id: S6
    scenario: Recorded progress survives the session, and a part whose text changed is pending again
  - id: S7
    scenario: A spec with a pending part, or with changes that version control does not hold, is not removed
  - id: S8
    scenario: Removing a spec deletes only its own files, its progress and its entry in the list, and can be reported first without writing anything
  - id: S9
    scenario: Other specs that seem to describe the same behaviour are shown as leads, never as a verdict
  - id: S10
    scenario: An assistant that retires specs works on one named spec, and asks a person before a product decision and before the removal
---

## Requirement

The product MUST support retiring the permanent specs of a repository one at a time. It MUST NOT offer an operation that retires several.

It MUST give an overview of the specs by framework and area that stays readable with a thousand specs, and MUST propose one spec to continue with and say why. A person can sort specs before the detailed work as product, engineering, duplicate or obsolete. The sorting is recorded and orders the work. It never removes a spec by itself.

It MUST divide a spec into parts: each scenario, and the text around the scenarios. Every part MUST end with one recorded outcome:

- in the model, naming the artifacts and a test that cites one of them, or a reason why no test applies;
- in the architecture, naming the document;
- in an issue, naming it;
- dropped, with a reason.

Progress MUST be recorded in the repository, one record for each spec, so that another person or assistant can continue and two people can work on different specs. A part whose text changed since it was recorded MUST be pending again.

Removal MUST be refused while a part is pending, and while version control does not hold the current text of the spec. It MUST delete only the files of that spec, its progress and its entry in the list.

The product MUST show other specs that seem to describe the same behaviour as leads to read. Which one is right is a decision of a person.

The assistant workflow MUST work on one spec, named by the person or proposed and then confirmed. It MUST check differences against the code, take new behaviour through a Product Change, and ask a person before any product decision and before the removal.

## Rationale

Comparing texts finds few defects. In the project where this procedure was tried, most of them appeared when a test had to check every outcome of a behaviour. That is why a part that stays in the model names its test.

The text around the scenarios is a part of its own because a few words in it can hold a rule that no scenario repeats.

Whether a sentence of a spec and an artifact mean the same is a question no tool can answer. The product records the answer, checks that what it names exists, and leaves the judgement to people.

## Acceptance Scenarios

- A maintainer names a spec with 200 scenarios. After a day, 60 parts are recorded and committed. A colleague continues with the next one the following week.
- An engineer records a scenario as covered by a behaviour and names a test that does not cite it. The record is refused and says how to add the citation.
- A maintainer asks to remove a spec with one pending part. The product refuses, names the part and deletes nothing.
