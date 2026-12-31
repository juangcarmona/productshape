---
id: UC-PULL-REQUEST-REPORT
type: use-case
title: See what a pull request does to the product's examples and their evidence
status: draft
primary-actor: ACT-REPOSITORY-MAINTAINER
supporting-actors:
  - ACT-PRODUCT-ENGINEER
  - ACT-AI-ASSISTANT
bounded-context: BC-DELIVERY-INTEGRATION
governed-by:
  - BR-SDD
  - BR-CANONICAL
uses-terms:
  - TERM-CITATION
  - TERM-PRODUCT-ARTIFACT
  - TERM-CURRENT-PRODUCT-MODEL
---

## Goal

A derived, read-only report for one pull request that shows the reviewer which product artifacts it reaches, where those artifacts lack an example, an example lacks a test or an example is put in question, and which evidence changed against the base, with no verdict of its own.

## Trigger

A pull request is opened or updated. Continuous integration, the Product Engineer or the AI Assistant generates the report for the pull request's commit and attaches it where the reviewer reads the pull request.

## Preconditions

- The product model is loaded and valid at both the base and the head of the pull request.
- Optionally, verification evidence and run summaries for the base and the head.

## Main Flow

1. The actor runs `prodshape review` with a base and a head revision, the code and test paths, and the evidence and run summaries of each when it has them.
2. The product finds the declared reach: the artifacts the product diff between base and head changes, and the artifacts that a live Product Change added or edited by the pull request intends to add, modify or remove, each marked, with the use cases they relate to.
3. The product finds the cited reach: the artifacts cited by the code and test files the pull request changes.
4. For both reaches, reported apart, the product lists the use cases without any example, the examples that no test cites, and the examples that a live Product Change modifies, with those whose change has open questions marked apart. An example is a Structured Behaviour or a verification scenario with an id.
5. For each artifact of the declared reach, the product lists the tests that cite it, as leads to review.
6. Given evidence for both revisions, the product lists the Structured Behaviours whose evidence changed, including those whose test had a result at the base and is skipped or missing at the head.
7. The product writes the report as Markdown, as JSON and as a self-contained HTML page, each saying what it cannot see.
8. The reviewer reads the report beside the pull request, and opens the files and artifacts it names.

## Alternative Flows

- The pull request changes no product artifact and carries no live Product Change: the declared reach is empty and the report says so.
- The pull request applies a Product Change: the declared reach shows what the product diff changed, which may differ from what the archived change intended.
- No evidence is given: the report lists the gaps and says that it compares no evidence.
- No run summary is given: the report says it cannot tell a skipped test from a missing one.
- No test paths are given: the report does not list examples without a test and says that it could not tell tests from other code.

## Failure Conditions

- The model does not validate at one of the revisions: the report is not produced and the diagnostics are shown.
- A revision cannot be read: the report is not produced and the reason is shown.

## Postconditions

- No file of the repository was changed, except the output file the actor named.
- The report names leads to review. It does not approve, block or score the pull request.
