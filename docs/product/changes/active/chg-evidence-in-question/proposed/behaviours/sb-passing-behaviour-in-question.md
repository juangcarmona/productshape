---
id: SB-PASSING-BEHAVIOUR-IN-QUESTION
type: structured-behaviour
title: A passing Structured Behaviour that a live change questions keeps its state and carries a note
status: draft
illustrates:
  - UC-EVIDENCE-COVERAGE
uses-terms:
  - TERM-CITATION
given:
  - A Structured Behaviour has one current passed result and no other result
  - A live Product Change modifies that Structured Behaviour and lists an open question
when: The evidence coverage view is generated
then:
  - The Structured Behaviour's entry is Passing
  - Beside its state, the entry carries a note that names the change and marks that it has an open question
  - The counts of its use case are the same as without the change
---

## Intent

Let a reader see that a passing example is about to change, or is still undecided, without letting that turn into a state the specification does not define.

## Boundaries

This example does not cover a change without open questions, whose note is not marked, and it does not say what the reader should do about the question.
