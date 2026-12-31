---
id: FR-TEST-RESULTS
type: functional-requirement
title: Turn test framework results into per-test verification evidence and a run summary
status: draft
derived-from:
  - UC-RECORD-TEST-RESULTS
  - BR-SDD
  - BR-CANONICAL
  - BR-MUTATION
verification:
  - id: S1
    scenario: A test that declares one artifact of its file's sidecar produces a result that cites only that artifact, at the digest the sidecar records
  - id: S2
    scenario: A failing test in a file that cites two Structured Behaviours affects only the one it declares
  - id: S3
    scenario: A test that declares nothing produces a result that cites every artifact of its file's sidecar, and the run summary marks that result as cited at file level
  - id: S4
    scenario: A test identity read from a Visual Studio results file uses the class and method of the test method element and never the display name
  - id: S5
    scenario: A Playwright test identity uses the file, the full title path and the project, and the same test in two projects gives two results
  - id: S6
    scenario: A parameterised test produces one result for its method that fails when any case fails, and the run summary keeps the outcome of each case
  - id: S7
    scenario: A skipped or not-run test produces no result in the evidence and is listed in the run summary with its reason
  - id: S8
    scenario: A test that passed only after a retry produces an inconclusive result, and a result file that cannot show retries produces passed results with a run summary that says so
  - id: S9
    scenario: A citation that no found test carries is reported by the conversion as Test not found, distinct from a skipped test, and the evidence coverage states are unchanged
  - id: S10
    scenario: The evidence document validates against the PDaC verification evidence contract, and the run summary is a separate file with its own versioned schema
  - id: S11
    scenario: Converting the same result file twice gives byte-identical evidence and run summary, and no test file, sidecar or artifact changes
  - id: S12
    scenario: The run summary marks the tests found that carry no citation as leads for binding
  - id: S13
    scenario: A JUnit XML test identity uses the test case's class name and name, and the run summary says so when that name may be a display name
  - id: S14
    scenario: From a result file that does not carry test metadata, every result cites its whole file, and the run summary says that declarations could not be read
  - id: S15
    scenario: A test that declares an artifact identifier with a scenario anchor produces a result that cites only that anchored entry of its file's sidecar
  - id: S16
    scenario: Conversion can report the two files it would write without writing them, and refuses to overwrite an existing file unless asked explicitly
---

## Requirement

The product MUST provide `prodshape evidence record`, which converts the result files of common test frameworks into verification evidence: at least JUnit XML, the JUnit Open Test Reporting format, Visual Studio test results (`.trx`), the xUnit XML format and Playwright's JSON report. The evidence document MUST conform to the PDaC verification evidence contract without additions.

**Which artifacts a result cites.** The digest of a citation MUST come from the citation sidecar beside the test file, because the author pins it when they decide what the test checks; the product MUST NOT read the digest from the model when it converts results, or a citation could never go stale. A test MAY declare which entries of its file's sidecar it checks, in its framework's own test metadata, such as a trait or a tag: by artifact identifier, and by identifier and scenario anchor when the sidecar cites anchored entries, so a test can select exactly the variants it checks. A declaration never carries a digest. A result MUST then cite exactly the sidecar entries its test declares, provided the result file carries that metadata. A test's declaration can be read only from a format that carries test metadata, such as the xUnit XML format, the JUnit Open Test Reporting format and Playwright's JSON report; Visual Studio results and classic JUnit XML are not known to carry it. From a format that does not, every result cites its whole file, and the run summary MUST say that declarations could not be read from that file. A test that declares nothing MUST cite every entry of its file's sidecar, and the run summary MUST mark that result as cited at file level; the evidence document has no place for that mark. A declaration of an artifact the sidecar does not cite MUST be reported and MUST NOT produce a citation. A framework without test metadata needs no other carrier: its tests cite their whole file, and one test per file gives the same precision.

**Test identity.** The identity of a result MUST survive a change of display name. For Visual Studio results it MUST be the fully qualified class and the method, read from the test method element, never from the test name. For Playwright it MUST be the file, the full title path and the project; results of different projects MUST stay apart. For the xUnit XML format and the JUnit Open Test Reporting format it MUST be the fully qualified class and the method. For JUnit XML it MUST be the test case's class name and name. Some producers write a display name there instead of the method; when the file cannot tell one from the other, the run summary MUST say that the identity of that file's results may not survive a rename, rather than present it as stable. A parameterised test MUST produce one result for its method that fails when any case fails; its cases MUST NOT be results of their own, and the run summary MUST keep the outcome of each case.

**Outcomes.** A test that passed only after a retry MUST produce `inconclusive`, and otherwise a passed test produces `passed`. A failure or error MUST produce `failed`. A skipped or not-run test MUST produce no result. When a result file cannot tell a pass after a retry from a clean pass, its passed tests produce `passed`, and the run summary MUST say that retries could not be detected in that file, so a reader knows that a pass there may hide a flaky test.

**Run summary.** Beside the evidence, the product MUST write a run summary in a separate file with its own versioned schema: the identity of every test found, every test skipped or not run with the reason the framework gives, the environment the framework reports, the results cited at file level, the outcome of each case of a parameterised test, and the tests found that carry no citation, marked as leads for binding and not as a defect. A citation in a sidecar that no found test carries MUST be reported by the conversion, and by any report that reads the run summary, in a state of its own named Test not found, distinct from a skipped test, because a test that is gone and a test that did not run call for different action. The coverage states of the evidence coverage view are defined by the specification and MUST NOT change. Views that read the run summary MUST say so when it is absent, and MUST NOT then claim to tell a skipped test from a missing one.

**Guidance.** The OpenSpec and Spec Kit integrations and the binding skill MUST direct the consumer to declare, in a test's own metadata, the artifacts that test checks when its file holds tests of different behaviours, and to cite a Structured Behaviour only from a test that checks every outcome it states. A declaration is test metadata the test's author writes, not a code comment.

Conversion writes only the evidence document and the run summary, at paths the caller names, and is otherwise read-only for the repository. Those writes are repository mutations under `BR-MUTATION`: the paths MUST be contained in the repository, the conversion MUST be able to report what it would write without writing it, and it MUST NOT overwrite an existing file unless the caller asks for it explicitly. Conversion MUST be deterministic, and MUST say that it records what ran and not that behaviour is implemented.

## Rationale

The PDaC evidence contract already carries one result per test, each with its own citations. What was missing was a way to say which test checks which artifact: a citation sidecar speaks for a whole file, so a converter could only copy every citation of the file to every test, and one failing test then marked every Structured Behaviour of the file as failing. In a pilot, tests cited only a few percent of the Structured Behaviours.

Splitting the work keeps both contracts as they are. The sidecar keeps the digest, which only the author can pin; the test's own metadata names the artifacts by identifier, which some result formats carry. Where a team's format does not carry it, it can switch to one that does, or keep file-level citations. Neither contract changes, and a test that declares nothing behaves as before.

The identity rules come from what breaks in practice: display names change and carry argument values, a class can span several files, and one test can run in several browser projects. Failing a parameterised method on any case keeps one failing case from hiding behind passing ones.

The run summary is separate because the PDaC evidence contract is closed: it has no place for skipped tests, the environment, the tests found, a file-level mark or the cases of a parameterised test, and this change does not touch the specification. Without it, a skipped test and a deleted test look the same, and skipping a failing test would turn a failure into silence. In the pilot, more than half of one suite's tests were skipped when no database was available; the environment is what tells that apart from untested behaviour. If the summary proves useful, its content is evidence for a later proposal to the specification.

## Acceptance Scenarios

- A test file cites two Structured Behaviours and holds two tests, each declaring one. One test fails. The evidence carries one failed result citing the first behaviour and one passed result citing the second.
- A Visual Studio results file names a test by a display name that differs from its method. The result's identity is the class and method.
- A test is skipped because no database is available. The evidence has no result for it, and the run summary lists it with the reason and the environment.
