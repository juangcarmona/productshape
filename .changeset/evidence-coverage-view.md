---
'@prodshape/core': minor
'@prodshape/cli': minor
---

Add `prodshape evidence coverage`, the optional PDaC 0.5.0 coverage view (RFC 0183): a derived, read-only report of the recorded test results per verification entry, as `text`, deterministic `json`, `markdown` or a self-contained static `html` page written with `--output`. Each entry of a Functional Requirement, Quality Requirement or Structured Behaviour is Passing, Failing, Outdated or No evidence; requirements and Use Cases show counts of their entries and never a verdict. Evidence documents are passed with `--evidence` (repeatable) or configured under `extensions.prodshape.evidence.paths`; `--status` selects the artifact statuses (default `active`). `--scope` limits the view to given artifacts, such as a bounded context or a Use Case, and what derives from them; the result is marked as a partial view and no entry changes state. The view reports recorded test results, not proof of implementation, and requires `--spec-version 0.5.0`.
