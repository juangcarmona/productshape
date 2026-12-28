---
'@prodshape/cli': patch
---

Flush complete CLI output before exiting so large JSON reports remain parseable when a consumer reads them through a pipe.
