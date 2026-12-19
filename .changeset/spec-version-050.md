---
'@prodshape/core': minor
'@prodshape/cli': minor
---

Select the PDaC specification version with `--spec-version <0.2.0|0.3.0|0.5.0>`, and report the applied specification/serialization pair as `contract` in the JSON output of `validate`, `change validate` and `citations verify`. Under 0.5.0 (RFC 0182), `PRODUCT103` and `PRODUCT105`-`PRODUCT107` apply to active artifacts only. Without `--spec-version`, `v1alpha2` keeps 0.3.0 and `v1alpha1` keeps 0.2.0, so existing repositories see no change.
