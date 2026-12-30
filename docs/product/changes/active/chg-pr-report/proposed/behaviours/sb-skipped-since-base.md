---
id: SB-SKIPPED-SINCE-BASE
type: structured-behaviour
title: A test that failed at the base and is skipped at the head is reported
status: draft
illustrates:
  - UC-PULL-REQUEST-REPORT
uses-terms:
  - TERM-CITATION
given:
  - At the base revision, a test that cites a Structured Behaviour recorded a failed result
  - At the head revision, the same test is skipped, and the run summary gives the reason
when: The pull request report is generated with evidence and run summaries for both revisions
then:
  - The report lists the Structured Behaviour as skipped since the base, with the reason
  - The report gives the pull request no state, score or verdict
---

## Intent

Keep a skipped test from turning a failure into silence. A skipped test produces no evidence, so only the comparison with the base shows that a result disappeared.

## Boundaries

This example does not judge whether the skip is justified, and it does not block the pull request: the reviewer decides.
