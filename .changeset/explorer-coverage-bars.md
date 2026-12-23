---
'@prodshape/core': minor
'@prodshape/cli': minor
---

A Product Explorer generated with evidence or citations shows their counts by state in one line above the Overview map, each count a link to its list. With Coverage on, each artifact of the Focus and Columns maps carries a bar divided between the states of its entries, in place of the count of the most urgent state. The legend has a line of its own, so it no longer breaks or covers the breadcrumb when the side panel is open. The evidence mark in the header opens the recorded test results instead of "No such artifact". The evidence state "Outdated" and the citation state "Cited, out of date" are now "Stale" and "Cited, stale", and `impact --consumers` says "(stale)", the name `citations verify` and the PDaC specification use. JSON output keeps the `outdated` key.
