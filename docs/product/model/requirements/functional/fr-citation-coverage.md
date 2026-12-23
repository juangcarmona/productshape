---
id: FR-CITATION-COVERAGE
type: functional-requirement
title: Report the citation state of each artifact without a verdict
status: active
derived-from:
  - UC-CITATION-COVERAGE
  - BR-CANONICAL
verification:
  - id: S1
    scenario: An artifact with a current citation for a code or test file, in the sidecar beside it, is Cited in code or tests, also when a document cites it
  - id: S2
    scenario: An artifact with only stale citations is Cited, out of date
  - id: S3
    scenario: An artifact whose identifier appears in a named code or test path, without a current citation in code or tests, is Mentioned in code or tests, never cited there
  - id: S4
    scenario: A citation inside the product definition does not count
  - id: S5
    scenario: Draft and active artifacts are counted apart
  - id: S6
    scenario: Tampered and unresolved citations are not counted and their number is reported
  - id: S7
    scenario: A named path that does not exist is refused
  - id: S8
    scenario: Identical inputs produce identical JSON
  - id: S9
    scenario: An artifact with current citations only in specifications or other documents is Cited in documents only
  - id: S10
    scenario: The evidence coverage view never says that code cites an artifact when only a document does
---

## Requirement

The product MUST provide a read-only command, `prodshape citations coverage`, that gives each selected artifact exactly one state. The states, in the order they are decided, are:

- **Cited in code or tests**: at least one current citation for a code or test file. A citation in a sidecar speaks for the file beside it. A Markdown file is always a document, and a YAML file is one unless it is under a path the caller named.
- **Cited, out of date**: at least one citation, and none is current.
- **Mentioned in code or tests**: the artifact's identifier appears, without a digest, in a file under a named path.
- **Cited in documents only**: current citations, all of them in specifications or other documents.
- **Not cited**: none of these.

Citations MUST be verified by the same rules as citation verification. Citations inside the product definition, including its Product Changes, MUST NOT count. A mention MUST NOT count as a citation. A state MUST NOT be inferred through relationships.

By default the command MUST cover active and draft artifacts, counted apart, of these kinds: use case, functional requirement, quality requirement, business rule, constraint and structured behaviour. The caller MAY select other statuses and kinds. For an artifact whose provenance is recorded, the report MUST carry that provenance as authored.

The report MUST list, for each artifact, every citing file with its origin and freshness and every file that mentions it, so that the one state hides nothing. When no code or test path is named, the report MUST say that identifiers were not looked for in source files.

Where the evidence coverage view reports that something cites an entry without results, it MUST NOT say that code cites it.

The command MUST produce text, JSON and Markdown. It MUST show counts and MUST NOT show a score, percentage or verdict. It MUST NOT label anything implemented, complete or proof, and MUST say that a missing citation does not show that behaviour is missing. The result MUST never be persisted as product state and MUST NOT be a precondition for apply or acceptance.

## Rationale

Teams need a place to start looking for what is not built. The citations they already write give one, provided the report does not claim more than a reference can show. Models are often recovered from the same specifications that then cite them, so a citation in a specification says that the artifact is specified and nothing about the product. Keeping code and tests apart from documents is what makes the report useful.
