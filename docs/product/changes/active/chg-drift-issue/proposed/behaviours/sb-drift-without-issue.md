---
id: SB-DRIFT-WITHOUT-ISSUE
type: structured-behaviour
title: Recorded drift that no issue tracks is listed apart
status: draft
illustrates:
  - UC-CITATIONS-VERIFY
uses-terms:
  - TERM-CITATION
given:
  - A current consumer document records two drift markers
  - One marker names the issue that tracks it and the other names none
when: The recorded drift is listed
then:
  - Both markers are listed with their document, artifacts and summary
  - The first marker is listed with its issue
  - The second marker is listed apart, as drift that no issue tracks
  - The listing succeeds, and its exit code is the same as when every marker names an issue
---

## Intent

Make the drift that has no owner visible as its own list. A recorded drift reaches the product owner, but only a ticket puts it into someone's work, so the product owner needs to see which drift has none.

## Boundaries

This example does not judge whether the named issue exists, is open or matches the drift. It does not make a marker without an issue a defect: the listing reports it and never blocks.
