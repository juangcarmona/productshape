---
'@prodshape/core': patch
'@prodshape/cli': patch
'@prodshape/distribution': patch
'@prodshape/integration-openspec': patch
'@prodshape/integration-claude': patch
'@prodshape/integration-codex': patch
'@prodshape/integration-copilot': patch
'@prodshape/integration-opencode': patch
---

The order of generated output no longer depends on the language of the machine. `doctor` fails when the configuration names an AI integration that is not installed. `fix --filenames` renames nothing while a file needs attention.
