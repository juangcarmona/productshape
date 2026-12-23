---
id: FR-IMPACT
type: functional-requirement
title: Analyze structural impact deterministically
status: active
derived-from:
  - UC-IMPACT
  - BR-RELATIONSHIPS
verification:
  - scenario: Impact distinguishes direct from transitive reachability and traversal direction
  - scenario: A depth limit bounds the traversal and is reflected in the result
  - scenario: Repeated analysis over identical graph content produces identical ordered output
  - scenario: On request, the specifications, code and tests that cite the artifact or one its change puts in question are listed in groups, each with its reason
  - scenario: A citation in a sidecar is reported as the code or test file it speaks for
  - scenario: The list of files says that a listed file may need no change and that a file without citations is not listed
---

## Requirement

The product MUST answer, for any artifact ID, which product artifacts are structurally reachable from it through the product graph. The result MUST distinguish direct neighbours from transitively reached artifacts, MUST distinguish incoming from outgoing traversal direction, and MUST honour a user-supplied depth limit. The analysis MUST be deterministic, and it MUST present itself as structural reachability only — the product MUST NOT claim that reachable artifacts are semantically affected or that unreachable ones are safe.

On request, the product MUST also list the consumer files that cite the analysed artifact or an artifact its change puts in question. That set is one authored step under the impact polarity, never the whole reachable graph, and the traversal depth and direction MUST NOT change it. The files MUST be grouped as specifications and documents, code, and tests. Each MUST name the artifacts it cites, tell the analysed artifact from one put in question, and say when the citation is out of date. A citation held in a sidecar MUST be reported as the file it speaks for. When the caller names code or test paths, a file there that carries only an artifact's identifier MAY be listed and MUST be told apart from one that cites it.

The list MUST present itself as leads to review. It MUST say that a listed file may need no change and that a file without citations is not listed. Citations inside the product definition MUST NOT be listed. Archived documents MUST be counted and not listed. Without the request, the output MUST carry no consumer files.

## Rationale

Before changing an artifact, an author needs to know what depends on it inside the product graph. Structural reachability answers that question cheaply and repeatably. The distinctions matter: direct versus transitive tells the author how immediate the coupling is, direction tells them whether they are looking at what the artifact needs or what needs the artifact, and a depth limit keeps large models tractable. The honesty clause is equally part of the obligation: reachability is a structural fact, not a semantic judgement, and a tool that overstated its certainty would invite teams to skip the human reading that semantic impact requires.

A change to the product definition ends in specifications, code and tests, and those are what a reviewer has to open. A citation records that somebody tied a file to an artifact, so it narrows the search without claiming to complete it. The list stays one step wide because a connected model reaches nearly everything within a few.

## Acceptance Scenarios

- Impact is requested for a use case. Requirements deriving from it appear as direct incoming neighbours; a journey reached through connected artifacts appears as transitive, and each entry states its direction and distance.
- Impact is requested with a depth limit of one. Only direct neighbours are returned, and the output records that the traversal was bounded.
- Running the same analysis twice over identical graph content produces identical, identically ordered output, and the report describes its findings as structural reachability.
- Consumer files are requested for a business rule. The specification and the source file that cite the rule are listed, and so is a test that cites a requirement derived from it, marked as put in question. A test that cites an unrelated artifact is not listed.
