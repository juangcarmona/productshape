---
'@prodshape/core': minor
'@prodshape/cli': minor
'@prodshape/distribution': minor
'@prodshape/integration-openspec': minor
'@prodshape/integration-speckit': minor
---

`prodshape impact <ID> --consumers` lists the specifications, code and tests that cite the artifact or one its change puts in question, as leads to review. `prodshape cite --id <ID> --to <file>` writes the citation into the sidecar beside a code or test file. The OpenSpec and Spec Kit integrations and the `bind-consumers` skill ask for those sidecars.
