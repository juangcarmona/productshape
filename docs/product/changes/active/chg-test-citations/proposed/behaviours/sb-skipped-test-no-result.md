---
id: SB-SKIPPED-TEST-NO-RESULT
type: structured-behaviour
title: A skipped test produces no result and is listed in the run summary
status: draft
illustrates:
  - UC-RECORD-TEST-RESULTS
uses-terms:
  - TERM-CITATION
given:
  - A test that cites a Structured Behaviour is skipped because no database is available
when: The test results are converted into verification evidence
then:
  - The evidence carries no result for that test
  - The run summary lists the test as skipped, with the reason and the environment of the run
  - The Structured Behaviour is not reported as passing
---

## Intent

A skipped test must never count as a pass, and its absence must not look like a test that was deleted. The run summary keeps the two apart and says why the test did not run.

## Boundaries

This example does not say whether a skip is acceptable; that is the team's call. It does not cover a test that passed only after a retry, which is inconclusive.
