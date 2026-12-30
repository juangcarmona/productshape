---
id: FR-SPECS-SINGLE-SOURCE
type: functional-requirement
title: Keep the product model as the only permanent description of behaviour
status: active
derived-from:
  - UC-SPECS-RETIRE
  - BR-SDD
  - BR-CANONICAL
  - BR-MUTATION
verification:
  - id: S1
    scenario: Without a decision, the health report and the integration update say how many permanent specs exist and how to start, and their exit code does not change because of it
  - id: S2
    scenario: When the team decides to keep its specs, no notice appears and nothing is checked
  - id: S3
    scenario: Turning the mode on records every permanent spec and every spec of finished work in a committed list, and a report of the change can be read first without writing anything
  - id: S4
    scenario: The mode is refused while the product model is empty or does not validate
  - id: S5
    scenario: With the mode on, the check fails on a permanent spec that is not in the list
  - id: S6
    scenario: With the mode on, the check fails when the text of a listed spec changes, and passes when only its citations, scope declaration or drift markers change
  - id: S7
    scenario: A spec of unfinished work passes, and the same spec fails when every task of that work is done
  - id: S8
    scenario: Compared with a target branch, the check fails when the list gained a spec or accepted a changed text
  - id: S9
    scenario: Hosted Product Changes and archived work are never reported as specs
---

## Requirement

The product MUST let a repository decide whether the product model is its only permanent description of behaviour. The decision is one setting with three states: undecided, on and off. Nothing MUST turn it on except an explicit action of the maintainer.

While the decision is not made, the health report and the integration update MUST say how many permanent specs the repository keeps, that they can disagree with the model, and how to start. The notice MUST NOT change the outcome of the command. When the decision is off, the product MUST stay silent.

Turning the mode on MUST record the specs that exist in a committed list, MUST be reportable without writing, and MUST be refused while the model is empty or does not validate, because the specs would then have nothing to give way to.

With the mode on, a deterministic check MUST fail when:

- a permanent spec is not in the list;
- the text of a listed spec changed. Citations, scope declarations and drift markers are not part of that text, because they must follow the model;
- a spec belongs to work whose tasks are all done and is not in the list.

A spec that belongs to unfinished work MUST pass. Given a target branch, the check MUST also fail when the list gained a spec or accepted a changed text since the branches separated. Hosted Product Changes and archived work MUST NOT count as specs.

What counts as a permanent spec, and when work is finished, is knowledge of each framework integration.

## Rationale

Most repositories meet this mode with many specs already in place. A mode that demanded an empty folder would be turned on by nobody. A list that only gets shorter protects the repository from the first day and shows what is left.

The text of a listed spec is frozen because a team that edits it is still using it as a source of truth. New behaviour belongs in the model.

The comparison with the target branch closes the easy way around the check, which is to add the new spec to the list in the same change.

## Acceptance Scenarios

- A repository with 94 specs upgrades. The health report says so in one line and still succeeds. The maintainer turns the mode on, and the check passes with all 94 in the list.
- A pull request adds a spec and also adds it to the list. The check fails and names the spec.
- A pull request delivers part of an issue and carries its draft spec, with tasks still open. The check passes. The pull request that closes the last task fails until the draft is deleted.
