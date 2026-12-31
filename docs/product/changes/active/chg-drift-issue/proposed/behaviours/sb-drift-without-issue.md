---
id: SB-DRIFT-WITHOUT-ISSUE
type: structured-behaviour
title: Recorded drift that no recognised issue tracks is listed apart
status: draft
illustrates:
  - UC-CITATIONS-VERIFY
uses-terms:
  - TERM-CITATION
given:
  - A current consumer document records three drift markers
  - The first names a tracker key as its issue, the second names no issue, and the third names a value in none of the recognised forms
when: The recorded drift is listed
then:
  - All three markers are listed with their document, artifacts and summary
  - The first marker is listed with its issue
  - The second marker is listed apart, as drift that no issue tracks
  - The third marker is listed apart, as an unrecognised issue, beside the second
  - The listing succeeds, and its exit code is the same as when every marker names an issue
---

## Intent

Make the drift that has no owner visible as its own list. A recorded drift reaches the product owner, but only a ticket puts it into someone's work, so the product owner needs to see which drift has none.

## Boundaries

This example does not judge whether a recognised issue exists, is open or matches the drift. It does not make a marker without an issue a defect: the listing reports it and never blocks.
