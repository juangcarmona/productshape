# Specs in each framework

## OpenSpec

- A directory under `openspec/specs/` is one permanent spec, named after the directory. A file directly under `openspec/specs/` is one too, and its name ends in `.md`.
- A delivery change whose tasks are all done is a spec named `changes/<name>`. Its `design.md` usually holds technical decisions, and its `proposal.md` holds the reason for the change. The specs inside it often repeat a permanent spec.
- Changes that host a Product Change and archived changes are not specs. Leave them alone.
- The Purpose section often holds a placeholder that the archive step wrote. Drop it.

## Spec Kit

- A feature directory under `specs/` is one spec, with every document in it. There is one for each feature, so several can describe the same behaviour at different times.
- `spec.md` holds the user stories, edge cases, functional requirements and success criteria. `plan.md`, `research.md` and `data-model.md` hold technical decisions. `tasks.md` is a record of finished work, and is usually dropped.
- An edge case written as a question has no answer in the spec. Find the answer in the code, and ask whether it is the intended one.
- The constitution is not a spec. Leave it alone.
