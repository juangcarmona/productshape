---
id: SB-CHANGE-NAMES-AFFECTED-BEHAVIOURS
type: structured-behaviour
title: A Product Change names the Structured Behaviours of the rule it changes
status: draft
illustrates:
  - UC-CHANGE
uses-terms:
  - TERM-PRODUCT-ARTIFACT
given:
  - A business rule is illustrated by two Structured Behaviours
  - A requested change alters the outcome one of them describes
when: The AI assistant elaborates the Product Change
then:
  - The change modifies the Structured Behaviour whose outcome changes and carries its complete proposed version
  - The assistant reports the other Structured Behaviour as unchanged
  - The assistant reports the tests that cite either one as leads to review
---

## Intent

Make the examples of a rule move with the rule. A changed outcome whose example is left as it was keeps every test that cites it checking the old meaning.

## Boundaries

This example does not require a Structured Behaviour for every change, and it does not say how the assistant finds the tests: it says that they are reported, as leads.
