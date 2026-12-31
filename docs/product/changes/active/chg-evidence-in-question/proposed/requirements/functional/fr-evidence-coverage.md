---
id: FR-EVIDENCE-COVERAGE
type: functional-requirement
title: Report recorded evidence per verification entry without a verdict
status: active
derived-from:
  - UC-EVIDENCE-COVERAGE
  - BR-CANONICAL
verification:
  - id: S1
    scenario: An anchored inline entry is supported by an anchored citation of its requirement and its unsupported sibling reports No evidence
  - id: S2
    scenario: An inline entry without an id is supported by an unanchored citation of its requirement
  - id: S3
    scenario: An unanchored citation of a requirement with only anchored entries is reported as a requirement-level result and supports no entry
  - id: S4
    scenario: A scenario-ref entry is supported by a citation of its Structured Behaviour and not by a citation of the requirement
  - id: S5
    scenario: A current passed and a current failed result on one entry are both reported and the entry is Failing
  - id: S6
    scenario: A stale passed result is counted as stale, never as current, and the entry is Stale
  - id: S7
    scenario: Identical model, configuration and evidence produce byte-identical JSON
  - id: S8
    scenario: Requirements and Use Cases report counts of their entries and no state, score or percentage of their own
  - id: S9
    scenario: With no evidence document every entry reports No evidence and the command succeeds with a notice
  - id: S10
    scenario: A specification version below 0.5.0 is refused before any evidence is read
  - id: S11
    scenario: An entry of a Structured Behaviour or requirement that a live Product Change modifies carries a note naming the change, marked when the change has an open question, and its state is unchanged
---

## Requirement

The product MUST provide a read-only command, `prodshape evidence coverage`, that implements the Coverage views section of the PDaC 0.5.0 Verification Evidence chapter. It MUST accept evidence documents only when they are passed explicitly or configured under its own `extensions.prodshape` namespace, MUST NOT scan arbitrary JSON as evidence, and MUST refuse specification versions below 0.5.0.

Each verification entry of a Functional Requirement or Quality Requirement, and the implicit entry of each Structured Behaviour, MUST receive exactly one state. Passing means at least one current passed result and no current failed or inconclusive result. Failing means at least one current failed or inconclusive result, and current passed results are still reported beside it. Stale means no current result and at least one stale result. Otherwise the state is No evidence. Only results whose citation is current support an entry as current; stale results are counted separately. Verification level MUST stay visible and MUST NOT be merged into outcome.

Support MUST follow the specification exactly and MUST NOT be inferred through relationships. An unanchored citation of a requirement that has no inline entry without an `id` MUST be reported as a requirement-level result.

An entry whose Structured Behaviour or requirement a live Product Change modifies MUST carry a note beside its state that names the change, and MUST mark the note when the change has an open question. The note MUST NOT change the entry's state, its counts or any total: it says that the meaning the results were recorded against is about to change, or is still undecided, and the state says what the results recorded.

Requirements and Use Cases MUST show counts of their entries by state and MUST NOT show a state, score, percentage or verdict of their own. The command MUST NOT describe anything as implemented, complete or proof, and MUST say that it reports recorded test results.

The command MUST produce text, JSON, Markdown and one self-contained static HTML page. For identical repository content, configuration and evidence documents the JSON MUST be byte-identical, with entries ordered by artifact ID in Unicode code-point order and then by entry position. The JSON MUST report the specification/serialization pair applied. The result MUST never be persisted as product state and MUST NOT be a precondition for apply or acceptance.

## Rationale

The specification forbids combining entries into a score or verdict, so the honest unit is the verification entry and the honest roll-up is a count. A deterministic, explicit-input view lets the same files give the same answer in every tool and in continuous integration, and keeps the report a record of external claims rather than a statement about the product.

The note on entries a live change modifies exists because a passing result and an undecided meaning can be true at once. A test can pass against an example that leaves the decisive case unstated; the state then reads as settled while the definition is not. Showing the note beside the state, without changing it, keeps the coverage states exactly as the specification defines them and still tells the reader that the result answers a question that is open.
