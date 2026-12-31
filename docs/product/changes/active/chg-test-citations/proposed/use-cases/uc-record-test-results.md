---
id: UC-RECORD-TEST-RESULTS
type: use-case
title: Record test results as verification evidence, one result per test
status: draft
primary-actor: ACT-PRODUCT-ENGINEER
supporting-actors:
  - ACT-REPOSITORY-MAINTAINER
bounded-context: BC-DELIVERY-INTEGRATION
governed-by:
  - BR-SDD
  - BR-CANONICAL
  - BR-MUTATION
uses-terms:
  - TERM-CITATION
  - TERM-PRODUCT-ARTIFACT
---

## Goal

Verification evidence in which each test result supports exactly the product artifacts that test checks, taken from the result files a test framework already writes, together with a record of the tests that were found, skipped or not run, so a reader can tell a test that did not run from a test that is gone.

## Trigger

A test suite has run, usually in continuous integration, and the Product Engineer wants its results to count as evidence for the Structured Behaviours and requirements its tests cite.

## Preconditions

- The product model is loaded and valid.
- The test files cite product artifacts from their citation sidecars, at digests read from the model.
- The test framework wrote its result file in one of the converted formats. Per-test declarations are read only from a format that carries test metadata.

## Main Flow

1. Where a test file holds tests of different behaviours, each test declares which of its file's citations it checks, by identifier and, for an anchored scenario, by anchor, in its framework's own test metadata.
2. The engineer runs `prodshape evidence record` on the result file, naming the framework and where the citation sidecars are.
3. For each test, the product takes the test's identity from the result file, its outcome, and the citations of its file that the test declares; a test that declares none receives every citation of its file.
4. The product writes a verification evidence document that conforms to the PDaC contract, and beside it a run summary with the tests found, the tests skipped or not run with their reason, the environment of the run, the results cited at file level and the cases of each parameterised test.
5. The engineer passes the evidence and the run summary to the evidence coverage view or to the pull request report.

## Alternative Flows

- The result file does not carry test metadata: every result cites its whole file, and the run summary says that declarations could not be read.
- No test declares its artifacts: every result cites its whole file, as before this use case existed, and the run summary says so.
- A cited artifact is no longer in any test's declaration and no test of the file ran: the run summary reports the citation and no result supports it.
- No run summary is passed to a view: the view says it cannot tell a skipped test from a missing one.

## Failure Conditions

- The result file cannot be read or is not of the named framework: nothing is written and the reason is reported.
- A test declares an artifact its file does not cite: nothing is written for that test's declaration and the mismatch is reported, because the digest belongs to the sidecar.
- Two results share one identity: nothing is written and both are reported.

## Postconditions

- The evidence document conforms to the PDaC verification evidence contract, which this use case does not change.
- No test file, sidecar or product artifact was modified.
- The evidence and the run summary record what ran, not that the behaviour is implemented.
