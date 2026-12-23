# /product:impact

Explain the impact of changing a product artifact.

Run deterministic structural impact analysis first: `prodshape impact <ID>` (add `--direction`/`--depth` as needed) and `prodshape inspect <ID>`.

Add `--consumers` to list the specifications, code and tests that cite the artifact or what its change puts in question (`--code <path>` and `--tests <path>` also find bare IDs). Open those files before saying what has to change. They are leads: a listed file may need no change, and uncited code is not listed.

Then use the `audit-product-model` skill's reasoning to interpret likely semantic impact.

- Clearly distinguish graph-derived facts from AI interpretation.
- Do not modify any product files.
