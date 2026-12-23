---
id: CHG-CITED-IMPACT
type: product-change
title: Lead a reviewer from a changed artifact to the code and tests that cite it
status: applied
base-revision: 7eeb1d8
operations:
  add: []
  modify:
    - UC-CITE
    - UC-IMPACT
    - FR-CITE
    - FR-IMPACT
    - FR-OPENSPEC
    - FR-SPECKIT
  remove: []
---

## Problem

Before a product artifact changes, a team wants to know what to look at. Impact analysis answers with other product artifacts and stops there. The specifications, code and tests stay out of the answer, although a citation is exactly the link that leads to them.

A code or test file can already cite from a sidecar beside it. Nobody does it. The integrations and the skills ask for citations in specification documents only, writing a sidecar means copying a digest by hand, and nothing useful comes back from having one.

## Intended Product Outcome

A Product Engineer or an AI assistant asks for the impact of an artifact and also gets the specifications, code and tests that cite it, or that cite an artifact its change puts in question. The list is bounded and says that it holds leads: a listed file may need no change, and an uncited file is not listed.

One command records a citation beside a code or test file. The OpenSpec and Spec Kit integrations ask for it on tests of product behaviour and on the source files where a rule is decided.

## Rationale

A citation is a recorded judgement that a file depends on an artifact. It is not a source of truth about the code, and it does not need to be one to narrow a search. The list follows the one-step set that impact analysis already calls put in question. Following the whole graph would reach nearly every file in a connected model, which is no help.

The sidecar suits code because it is a separate file: teams that keep comments out of their source can still cite.

Decided at approval: the consumer files stay behind `--consumers`, so the current output does not change unless it is asked for. No gate requires a sidecar beside a new test; the integrations guide and do not block.

## Affected Product Areas

Impact analysis, citation emission, and the guidance the OpenSpec and Spec Kit integrations install. Citation carriers, statuses and verification are untouched.

## Open Questions

None.

## Product Acceptance

In a repository where a specification, a source file and a test cite related artifacts, `prodshape impact <ID> --consumers` lists the three files under their groups with the reason for each. `prodshape cite --id <ID> --to <file>` writes a sidecar that verifies as current and leaves the source file byte-identical.

## Out of Scope

Reading citations from comments in source files; analysing source code to find uncited dependencies; a gate that requires sidecars; any statement that a listed file must change or that an unlisted one is safe.
