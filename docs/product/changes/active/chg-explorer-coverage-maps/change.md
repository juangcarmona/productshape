---
id: CHG-EXPLORER-COVERAGE-MAPS
type: product-change
title: Show recorded test results on the Focus and Columns maps as a coverage overlay
status: draft
base-revision: 'b16c401'
operations:
  add: []
  modify:
    - FR-EXPLORER-ADDRESSING
    - FR-EXPLORER-PROJECTIONS
    - FR-EXPLORER-RECORDED-RESULTS
    - UC-EXPLORER-BROWSE
  remove: []
---

## Problem

A Product Explorer generated with evidence shows recorded test results in the Reader, the Catalog and the Overview (CHG-EXPLORER-RECORDED-RESULTS), but not on the maps. A reader looking at a Use Case among its requirements and behaviours in the Focus view, or at a whole bounded context in the Columns view, has to open artifacts one by one to see which have failing tests or none. Accepted requirements keep the maps free of anything from outside the model: FR-EXPLORER-PROJECTIONS forbids colour that implies maturity the model does not record, and FR-EXPLORER-RECORDED-RESULTS states that the maps do not change because of evidence.

## Intended Product Outcome

On a page generated with evidence, the Focus and Columns views offer a control labelled Coverage, off by default. Turned on, every artifact on those views that has verification entries in scope carries one mark: how many of its entries are in the most urgent state present, in the colour of that state, with every state's count available as text. A legend beside the control names the states. Nothing on the map moves, and turning it off restores the map exactly. The address reproduces whether the overlay is on. The Overview map and every page generated without evidence are unchanged.

## Rationale

This is phase 2 of issue #344. The owner reviewed a working prototype on the current Explorer before this change was drafted, and two earlier shapes were set aside. One mark per entry, as squares on every requirement, behaviour and Use Case, made a Use Case with many behaviours unreadable. A toggle in the page header no longer fits the header after CHG-EXPLORER-PANEL, so the control sits in each map's own bar, beside the view's note. The mark sits on the identifier line, clear of the neighbour count a Focus card carries in its corner.

Two guarantees of FR-EXPLORER-RECORDED-RESULTS are kept by the shape of the mark rather than relaxed. A Use Case or bounded context still has no state of its own: its mark is a count of entries in a named entry state, and the full counts are one pointer away. No mark is filled, half filled or empty: every state uses the same solid shape, told apart by colour and text, so No evidence never reads as an empty box or as not started. Leading with the most urgent state means that an artifact with many passing entries and a few without evidence shows the latter; that is deliberate, because it is what a reader acts on.

The overlay is admitted into FR-EXPLORER-PROJECTIONS as one named exception rather than by weakening its rule, so that the rule still holds for everything the model draws.

## Affected Product Areas

The Focus and Columns views of a Product Explorer generated with evidence, and the page address. The Overview map, the Reader, the Catalog, the side panel, generation without evidence, validation, apply and acceptance are untouched.

## Open Questions

None. The direction was decided with the owner on the prototype: one mark per artifact, the most urgent state first, the control in the map bar, and the name Coverage. The Overview map stays without marks in this change because it shows every artifact as a compact chip, where a mark would be too small to read.

## Product Acceptance

For the evidence coverage fixture, a Product Explorer generated with evidence offers the Coverage control on the Focus and Columns views and nowhere else. Turned on, each requirement, behaviour, Use Case and bounded context with entries in scope carries one mark whose number and colour match the most urgent state in the JSON of `prodshape evidence coverage` for the same inputs, and whose text lists every state's count. Turning it off, the page is identical to what it was before it was turned on. The address carries the choice and a new window opened from it shows the overlay on. A page generated without evidence is byte-identical to one generated before this change. No mark is filled, half filled or empty, and no label says implemented, complete, done or proof. No independent review or execution of this change is claimed by recording it.

## Out of Scope

Marks on the Overview map; a mark per verification entry on the maps; any change to layout, ordering, lines or labels; a score, percentage or verdict for any artifact; any change to the Reader, Catalog or Overview surfaces of recorded results; the visual design beyond what the requirements state; implementation, verification, release and deployment.
