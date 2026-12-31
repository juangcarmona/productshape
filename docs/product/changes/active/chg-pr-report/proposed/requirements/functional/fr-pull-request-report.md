---
id: FR-PULL-REQUEST-REPORT
type: functional-requirement
title: Report a pull request's product reach, example gaps and evidence changes, without a verdict
status: draft
derived-from:
  - UC-PULL-REQUEST-REPORT
  - BR-SDD
  - BR-CANONICAL
  - BR-MUTATION
  - CON-NO-WEB-UI
verification:
  - id: S1
    scenario: The declared reach lists the artifacts the model diff between base and head changes, and the artifacts that a live Product Change the pull request adds or edits would add, modify or remove, each marked as changed or intended, with the use cases they relate to; and the cited reach lists the artifacts cited by the changed code and test files, each in its own section
  - id: S2
    scenario: An artifact in both reaches is listed in each, and no count adds the two reaches together
  - id: S3
    scenario: Three gaps are listed apart for each reach - use cases without any example, examples no test cites, and examples a live Product Change modifies, with those whose change has an open question marked apart; an example is a Structured Behaviour or a verification scenario with an id
  - id: S4
    scenario: Given evidence and run summaries for base and head, a Structured Behaviour whose test had a result at the base and is skipped at the head is listed, with the reason the run summary gives
  - id: S5
    scenario: A citation whose test is gone at the head is listed apart from a skipped test
  - id: S6
    scenario: The report says that uncited code is not in the cited reach, and says which inputs it did not receive
  - id: S7
    scenario: The same inputs give byte-identical Markdown, JSON and HTML
  - id: S8
    scenario: The HTML page opens without a server or a network request, and carries no state, score, percentage or verdict for the pull request
  - id: S9
    scenario: Recorded drift without an issue that the reach touches is listed
  - id: S10
    scenario: For each artifact of the declared reach, the tests that cite it are listed as leads to review, with the same reasons as the consumer impact of that artifact
  - id: S11
    scenario: Evidence whose recorded revision is not the base or head it was given for is reported as such, and the environment of each run is shown
  - id: S12
    scenario: Without named test paths the report lists no examples as uncited by tests and says why, and it writes a file only when the caller names one
---

## Requirement

The product MUST provide `prodshape review --base <revision> --head <revision>`, a read-only report for a pull request or any pair of revisions. It reads the product model at both revisions from version control and accepts verification evidence and run summaries for each revision, and the code and test paths, as options. It writes the report to standard output, or to a file only when the caller names one; the HTML page always needs a named file. Writing that file is a repository mutation under `BR-MUTATION`, and the report MUST NOT change any other file.

**Reach.** The report MUST list two reaches in separate sections and MUST NOT add them together. The declared reach has two parts, each marked: the artifacts the product diff between the base and the head model changes, which is what the pull request effectively changes, including a change it applies; and the artifacts that a live Product Change the pull request adds or edits would add, modify or remove, which is what it intends without having applied it yet. Both include the use cases the artifacts relate to. The product diff is computed from the two models and never read off a change's operations, because the two can legitimately differ. The cited reach is the artifacts cited by the code and test files the pull request changes, found through the citation index. The report MUST say that code without citations is not in the cited reach.

**Gaps.** An example is an active or draft Structured Behaviour, or a verification scenario with an `id` in an active or draft requirement. For each reach, the report MUST list apart: the use cases that have no example, neither a Structured Behaviour that illustrates them nor a scenario with an `id` in a requirement derived from them; the examples that no test cites, a scenario counting as cited only through a citation with its anchor; and the examples that a live Product Change modifies, marking apart those whose change has an open question, because their meaning is still undecided. Which citing files are tests comes from the test paths the caller names, as for `prodshape impact <ID> --consumers`; without them the report MUST NOT list examples that no test cites, and MUST say that it could not tell tests from other code. It MUST also list the recorded drift without an issue on the artifacts of either reach.

**Tests to review.** For each artifact of the declared reach, the report MUST list the tests that cite it or an artifact its change puts in question, with the same grouping and reasons as `prodshape impact <ID> --consumers`. The list MUST present itself as leads: a listed test may need no change, and a test without citations is not listed.

**Evidence against the base.** Given verification evidence for both revisions, the report MUST list the Structured Behaviours and inline entries whose evidence changed. Given run summaries for both, it MUST list every entry whose test had a result at the base and is skipped or not run at the head, with the reason, and MUST list a citation whose test is gone at the head as Test not found, apart from a skipped test. Without run summaries it MUST say that it cannot tell the two apart. The report MUST compare the revision each evidence document records with the base or head it was given for, and MUST say so when they differ rather than compare results of other revisions silently. Given run summaries, it MUST show the environment of each run, so that tests skipped for lack of an environment read as such.

**Formats.** The report MUST be produced as Markdown, short enough for a pull request comment; as deterministic JSON; and as one self-contained HTML page under the rules `CON-NO-WEB-UI` sets for generated reports: no server, no network request, no storage, no input that becomes product knowledge. The same inputs MUST give byte-identical output.

**No verdict.** The report MUST NOT give the pull request a state, score, percentage or verdict, MUST NOT be described as proof or completeness, and MUST NOT be a precondition for merge. Every list is a set of leads to review.

Publishing the report where a hosting service shows it, such as an artifact attached to a pull request's commit, is outside the product: the documentation MAY show how, for a given service, and the product MUST NOT depend on any service.

## Rationale

A reviewer of a pull request asks what it does to the product, and the answer is spread across the Product Change, the citations of the changed files and the evidence of two runs. Collecting it in one report, attached to the commit it describes, puts it where the review happens.

Two reaches are kept apart because they are different kinds of fact. The declared reach is certain, because it comes from the model diff or from a change's stated operations; the cited reach is a lead, because a citation is a claim somebody recorded and uncited code is invisible to it. Most pull requests carry no Product Change, so without the cited reach the report would usually be empty; without the declared reach, a definition-only change would show nothing. Adding them together would make a lead look as certain as a declaration.

The three gaps are the ones a pilot found in practice: use cases a pull request touched with no example at all, examples with no test, and examples whose meaning was still undecided while their tests passed. A scenario with an `id` counts as an example because a test can cite it precisely by its anchor; a scenario without one cannot be cited precisely, so it does not count. They are listed apart because each calls for different work: writing an example, writing a test, deciding a question.

Comparing with the base exists because a skipped test produces no evidence, so skipping a failing test would otherwise turn a failure into silence.

The report carries no verdict for the same reason the evidence coverage view carries none: a passing result is not proof, and one number would let two trivial passes hide one important failure. Keeping it out of the merge decision keeps teams from tuning tests to the number.

The HTML follows the static rules `CON-NO-WEB-UI` sets for every generated report: it is a file, not an application. The product stays independent of hosting services, as its other outputs are, so the same page serves any service that can show a file.

## Acceptance Scenarios

- A pull request changes a test file that cites two Structured Behaviours and carries no Product Change. The declared reach is empty and says so; the cited reach lists both behaviours and the use cases they illustrate, and a use case among them with no other example is listed as a gap.
- At the base a test of a Structured Behaviour failed; at the head it is skipped. The report lists the behaviour as skipped since the base, with the reason from the run summary.
- The same inputs are given twice. The Markdown, JSON and HTML are byte-identical.
