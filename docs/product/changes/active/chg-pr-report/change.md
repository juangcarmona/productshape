---
id: CHG-PR-REPORT
type: product-change
title: Report what a pull request does to the product's examples and their evidence
status: draft
base-revision: 'ef05aa9'
operations:
  add:
    - UC-PULL-REQUEST-REPORT
    - FR-PULL-REQUEST-REPORT
    - SB-REACHES-APART
    - SB-SKIPPED-SINCE-BASE
  modify:
    - CON-NO-WEB-UI
  remove: []
---

## Problem

A reviewer of a pull request cannot see what it does to the product. `impact --consumers` answers for one artifact at a time, the evidence coverage view answers for one run, and nothing compares two runs. In a pilot, the team had to build the comparison with the base branch, coverage by use case and the list of tests to review themselves, and found three different gaps by hand: use cases touched with no Structured Behaviour, Structured Behaviours with no test, and Structured Behaviours whose meaning was undecided while their tests passed. Skipped tests produce no evidence, so a test skipped since the base disappears without a trace.

## Intended Product Outcome

One read-only report per pull request, for its base and head. It lists the declared reach, from the model diff between base and head and the live Product Changes in the pull request, and the cited reach, from the citations of the changed files, apart. For each it lists the three gaps and the recorded drift without an issue, and for the declared reach the tests to review. Given evidence and run summaries for both revisions, it lists what changed, including tests that had a result at the base and are skipped or gone at the head. It comes as Markdown for a comment, JSON for machines and one self-contained HTML page, attachable to the pull request's commit where a hosting service supports it. It gives no state, score or verdict and is never a merge gate.

## Rationale

The report collects in one place facts that already exist, at the moment a reviewer needs them. The two reaches stay apart because one is a declaration and the other a lead. Each gap calls for different work, so each has its own list. The comparison with the base exists because a skipped test is otherwise silent. The report has no verdict for the reasons the evidence coverage view has none.

Decided in review: `CON-NO-WEB-UI` is widened to permit generated reports under the same static rules as the Product Explorer. This also covers the evidence coverage page, which already existed without the constraint naming it. Making the report a view of the Product Explorer was rejected because it would mix one pull request's facts into a projection of the model.

Decided in review: the command is `prodshape review --base <revision> --head <revision>`, with evidence and run summaries for each revision as options. It reads the model at both revisions from version control, because the declared and cited reaches need both; it is not named after pull requests, because the product depends on no hosting service.

Decided in review: a Structured Behaviour is put in question by any live Product Change that modifies it, because its meaning is about to change and its tests may lag behind; those whose change still has open questions are marked apart as the most urgent.

Decided in review: the report includes the tests to review for each artifact of the declared reach, from the same logic as `impact --consumers`, so the reviewer does not run the command per artifact.

The declared reach includes the product diff, not only the operations of live changes, because a pull request that applies a change archives it, and what effectively changed can differ from what the change intended.

Decided in review: an example is a Structured Behaviour or a verification scenario with an `id`, as `CHG-CHANGE-BEHAVIOUR-IMPACT` allows for variants. Counting Structured Behaviours alone would report a use case covered by anchored scenarios as a gap.

Pull request artifacts, now offered by at least one hosting service as files attached to a commit, are a natural place for the HTML page. The product writes files and depends on no service; publishing is documented, not built in.

The skipped, not-run and missing-test lists depend on the run summary that `CHG-TEST-CITATIONS` proposes, the drift list on the issue attribute of `CHG-DRIFT-ISSUE`, and the Structured Behaviours put in question on the draft changes that `CHG-CHANGE-BEHAVIOUR-IMPACT` asks for when a case is found undecided. Without them, the report says what it cannot see.

## Affected Product Areas

Delivery integration: a new derived report over the product model, its citations and recorded evidence, read beside a pull request; and the constraint on web-facing forms, which now permits generated reports. The model, validation, citation verification, apply and acceptance are untouched.

## Open Questions

None.

## Product Acceptance

A reader of the accepted definition can tell what the two reaches are, that the declared reach includes the product diff between base and head and that the reaches are never added together, which three gaps are listed and that the test gap needs named test paths, which tests to review are listed, what the comparison with the base shows, what it needs and how it checks the revisions of the evidence, which formats are produced, where they are written and under which static rules, that the product depends on no hosting service, and that the report gives no verdict.

## Out of Scope

Producing evidence or run summaries, publishing to any hosting service, a merge gate, a score, judging whether a skip is justified, and any change to the PDaC specification.
