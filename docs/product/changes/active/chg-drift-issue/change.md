---
id: CHG-DRIFT-ISSUE
type: product-change
title: Let recorded drift name the issue that tracks it
status: draft
base-revision: 'ef05aa9'
operations:
  add:
    - SB-DRIFT-WITHOUT-ISSUE
  modify:
    - FR-OPENSPEC
    - FR-SPECKIT
  remove: []
---

## Problem

A consumer records product-definition drift with a marker, and the drift listing shows every marker to the product owner. Nothing says who will act on it. In a pilot, one recorded drift marker described a real defect that no ticket carried; it was found again later by reading the code. Recording drift reaches a reader, but it does not reach anyone's work.

## Intended Product Outcome

A drift marker can name the issue that tracks it, as a URL, an `owner/repo#number` reference or a tracker key. The drift listing shows the issue of each marker and lists the markers without one apart, so the product owner reads one list of drift that has no owner. A value that is none of the three forms is listed apart as an unrecognised issue, next to the drift without one. The listing still never blocks. The OpenSpec and Spec Kit guidance asks the consumer to name the issue when one exists and never to invent one.

## Rationale

A ticketing system is where a team decides who does what, so the marker points there instead of tracking work itself. The attribute is optional because a marker written before it existed must keep its meaning, and because a check that failed on drift without an issue would teach consumers to record less drift. A request in an agent session is not an issue: if nobody opened a ticket, the drift has no owner, and saying so is the point. Decided in review: a value that matches none of the recognised forms is listed apart rather than accepted, so that a note such as a name or a conversation cannot pass for a ticket; it still never blocks. The name "unrecognised issue" was confirmed in review: it says what the tool knows, without calling the value wrong.

The marker grammar is ProductShape's own, defined in `FR-OPENSPEC`, so this change needs no change to the PDaC specification. The Spec Kit guidance refers to the same marker and listing, so `FR-SPECKIT` gains only the obligation to ask for the issue in its guidance; the marker and the listing stay defined once, in `FR-OPENSPEC`.

## Affected Product Areas

The drift marker and the drift listing shared by the OpenSpec and Spec Kit integrations, and the guidance those integrations merge into the consumer's configuration.

## Open Questions

None.

## Product Acceptance

A reader of the accepted definition can tell that a drift marker may name an issue, which forms an issue takes, that a request in an agent session is not one, that the listing shows the drift without an issue apart, that a value in none of the recognised forms is listed apart as an unrecognised issue, and that the listing never blocks on either.

## Out of Scope

Checking that an issue exists or is open, creating issues, connecting to a ticketing system, any diagnostic in validation or citation verification, and open decisions inside the product model, which are not drift and belong to another change.
