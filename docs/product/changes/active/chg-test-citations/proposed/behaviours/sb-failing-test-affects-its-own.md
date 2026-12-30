---
id: SB-FAILING-TEST-AFFECTS-ITS-OWN
type: structured-behaviour
title: A failing test affects only the Structured Behaviour it declares
status: draft
illustrates:
  - UC-RECORD-TEST-RESULTS
uses-terms:
  - TERM-CITATION
given:
  - A test file's citation sidecar cites two Structured Behaviours at their current digests
  - Each of the file's two tests declares, in its own metadata, one of the two
  - The first test failed and the second passed
when: The test results are converted into verification evidence
then:
  - The failed result cites only the first Structured Behaviour
  - The passed result cites only the second Structured Behaviour
  - The evidence coverage view reports the first as Failing and the second as Passing
---

## Intent

Keep one failing test from marking every behaviour of its file as failing. A file-wide citation made a single failure look like many, which taught readers to ignore the view.

## Boundaries

This example does not cover a test that declares nothing, which cites every artifact of its file as before. It does not say the second behaviour is implemented: the view reports a recorded result.
