---
id: CHG-TEST-CITATIONS
type: product-change
title: Record test results per test, with the artifacts each test checks
status: draft
base-revision: 'ef05aa9'
operations:
  add:
    - UC-RECORD-TEST-RESULTS
    - FR-TEST-RESULTS
    - SB-FAILING-TEST-AFFECTS-ITS-OWN
    - SB-SKIPPED-TEST-NO-RESULT
  modify: []
  remove: []
---

## Problem

The evidence coverage view reads verification evidence, and nothing in ProductShape produces it: each team writes its own converter from its test framework's results. Those converters can only copy the citations of a test file's sidecar to every test of the file, because the sidecar speaks for the whole file, so one failing test marks every Structured Behaviour of the file as failing. Skipped tests have no place in the evidence contract, so a skipped test and a deleted one look the same. In a pilot, tests cited only a few percent of the Structured Behaviours, and the team had to build converters for Playwright and Visual Studio results before the view showed anything.

## Intended Product Outcome

ProductShape converts JUnit XML, JUnit Open Test Reporting, Visual Studio results, xUnit XML and Playwright JSON reports into verification evidence with `prodshape evidence record`, that conforms to the PDaC contract unchanged. A test can declare, in its own framework metadata, which artifacts of its file's sidecar it checks, and where the result format carries that metadata its result cites only those; the digests still come from the sidecar. Test identity survives renames, parameterised tests fail on any case, and a pass after a retry is inconclusive. A run summary beside the evidence lists the tests found, skipped or not run, and the environment, so a cited test that is gone is reported as Test not found, apart from one that did not run.

## Rationale

The PDaC evidence contract already allows one result per test with its own citations, so per-test evidence needs no specification change; only the way to say which test checks what was missing. Splitting it keeps both contracts: the author pins the digest in the sidecar, and the test names the artifact in metadata its framework already writes into the result file. A test that declares nothing behaves exactly as before.

The run summary is a ProductShape file and not part of the evidence because the evidence contract is closed and this change leaves the specification alone. If the summary proves its value, it is the data for a later proposal to PDaC.

Decided in review: the command is `prodshape evidence record`, beside `evidence coverage`, because the product already calls what it reads recorded test results; `import` would suggest that evidence enters the model.

Decided in review: a citation whose test no run finds is in the state Test not found, plain words in the style of No evidence and Stale.

Decided in review: a framework without test metadata needs no other carrier. Its tests cite their whole file, as today, and a team that needs precision puts one test per file. A separate map would be one more source to keep in step, and an identifier in a test name is a mention, not a citation.

Decided in review: the run summary also marks the tests found that carry no citation, as leads for binding, because linking tests to the model is where the pilot was weakest.

Decided in review: where a result file cannot show retries, its passes stay `passed` and the run summary says that retries could not be detected there. Marking every pass inconclusive would paint a healthy suite as failing, and refusing the file would leave its users without evidence.

Decided in review: per-test declarations are read only from result formats that carry test metadata. Sources suggest that xUnit traits do not reach Visual Studio results and JUnit tags do not reach classic JUnit XML, while the xUnit XML format, JUnit Open Test Reporting and Playwright's JSON report carry them. From the others, results cite their whole file and the run summary says so.

Converters are part of the product, not of each team, because every team was building the same ones, with the same mistakes: reading display names as identities, counting retried tests as passes and copying file citations to every test.

## Affected Product Areas

Delivery integration: turning test results into verification evidence, the guidance the OpenSpec and Spec Kit integrations and the binding skill give about citing from tests, and the evidence coverage view, which reads the evidence without any change to its states.

## Open Questions

- Which formats carry test metadata in practice must be confirmed with real output from current versions of each framework before approval: xUnit v3 with Visual Studio results and with its own XML format, JUnit 5 with classic XML and with Open Test Reporting, and Playwright's JSON report.

## Product Acceptance

A reader of the accepted definition can tell which frameworks are converted, where a citation's digest comes from, how a test narrows its file's citations, how identity is formed per framework, how each outcome maps, that skipped tests produce no result and appear in the run summary, and that the evidence contract is unchanged.

## Out of Scope

Any change to the PDaC verification evidence contract or the sidecar contract, running tests, a score or merge gate, mutation testing, and the pull request report, which reads this change's output and belongs to another change.
