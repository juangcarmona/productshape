---
'@prodshape/core': minor
'@prodshape/cli': minor
---

`prodshape graph --format html` takes `--evidence <path>` (repeatable) or `--evidence-from-config` and shows recorded test results in the Product Explorer, computed exactly as `prodshape evidence coverage` computes them: the evidence revision in the header, totals by entry state on the Overview, a Recorded test results section in the Reader, and a "Recorded results" Catalog filter. Use Cases and bounded contexts show counts only; a bounded context lists the requirements and behaviours it selects. The maps are unchanged, and without an evidence option the page carries no evidence data. Requires `--spec-version 0.5.0`.
