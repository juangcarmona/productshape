---
'@prodshape/core': minor
'@prodshape/cli': minor
---

Add `prodshape citations coverage`: a derived, read-only report of which product artifacts are cited and which are not, as `text`, `json` or `markdown`. Each use case, requirement, business rule, constraint and structured behaviour is Cited in code or tests, Mentioned in code or tests, Cited in documents only, Cited out of date or Not cited; active and draft artifacts are counted apart. `--code` and `--tests` name the paths. `graph --format html --citations` shows the same report in the Product Explorer, with a Citations switch on the Focus and Columns maps. `graph --evidence-status` shows recorded test results for draft artifacts too. The evidence coverage view no longer says "Cited by code" when only a document cites an artifact. A missing citation is a reason to look, not a statement that something is not implemented. Model and citation files are now read several at a time.
