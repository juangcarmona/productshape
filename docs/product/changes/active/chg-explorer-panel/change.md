---
id: CHG-EXPLORER-PANEL
type: product-change
title: Read the selected artifact in a side panel and draw domain lifecycles
status: approved
base-revision: '659a743'
operations:
  add:
    - FR-EXPLORER-LIFECYCLE
    - FR-EXPLORER-PANEL
  modify:
    - FR-EXPLORER-ADDRESSING
    - FR-EXPLORER-BUSINESS-LENS
    - FR-EXPLORER-ORIENTATION
    - FR-EXPLORER-PROJECTIONS
    - FR-EXPLORER-READER
    - FR-EXPLORER-TOPOLOGY
    - JRN-EXPLORER
    - QR-PRESENTATION
    - TERM-GRAPH-PROJECTION
    - TERM-PRODUCT-EXPLORER
    - UC-EXPLORER-BROWSE
  remove: []
---

## Problem

Reading an artifact and staying on a map exclude each other today. Choosing an artifact on the Overview opens the Focus view, so a reader who compares several artifacts loses their place with each one. The business lens presents whatever is under the pointer, so its content changes as the reader moves across the map. It answers fully only for a use case: a structured behaviour does not say what it relates to.

A domain lifecycle is unreadable. The definition says nothing about how to present one, and the Explorer prints its states and transitions as one run of field names and values. The Columns order does not name the kind either.

The business lens says that rules are "proved by" structured behaviours. A structured behaviour is a declared example, not an executed test, so the wording claims more than the model records.

The maps open shrunk until the whole drawing fits, and the wheel zooms where a reader expects to scroll. A line of totals above the Overview map repeats what the region headings and the section below the map already count.

## Intended Product Outcome

- **Side panel:** one control on every view opens a panel that presents the selected artifact, in Business or Model wording.
- **No view jumps:** choosing an artifact selects it in place. The Focus view opens by double click or by its visible action.
- **Business lens for every kind:** any selected artifact shows what it says and everything it relates to, in plain words. A structured behaviour also shows the use cases behind it.
- **Honest wording:** a structured behaviour is said to illustrate a rule, a requirement or a transition, never to prove it.
- **Domain lifecycles:** each one is drawn as a state diagram, joined by number to a list of its transitions with their triggers, actors, rules, use cases and covering behaviours.
- **Map first:** the Overview starts with its map. The totals and the read-only statement move below it, beside the other counts.
- **Legible maps:** the Overview opens at full label size and scrolls with the page. The wheel zooms only with a modifier key.

## Rationale

The owner reviewed two navigable prototypes and asked for the panel, for selection without view jumps, for behaviours to show their relationships, and for lifecycles to be drawn. The second prototype was built over the ProductShape model and over a model with three real lifecycles.

The panel and the lens are kept as two requirements: the panel states where the selected artifact is read, and the lens states in which words. The Artifacts surface stays because the list and long authored text need its width.

The state diagram is defined as a presentation of one artifact's content, so the rule of three map views stands. Issue #337 asked for this treatment, and its limits are kept: no inferred execution or coverage verdict, and no local identifier presented as an artifact.

## Affected Product Areas

The Product Explorer: its maps, Reader, business lens, addresses and presentation quality. Generation, validation, the compiled graph and the authored model are untouched.

## Open Questions

None. The owner decided that the business wording says "illustrated by", and no longer "proved by", for declared structured behaviours (#338).

## Product Acceptance

Approved by Juan G. Carmona, owner and decision maker of ProductShape, on 2026-12-22, after reviewing the navigable prototypes. A reviewer confirms that:

- FR-EXPLORER-PANEL states that the panel follows the selection, ignores hovering and never changes the view;
- no requirement still says that choosing an artifact on the Overview opens the Focus view;
- FR-EXPLORER-ORIENTATION puts nothing between the header and the map, and still requires the totals and the read-only statement below it;
- FR-EXPLORER-LIFECYCLE requires the whole lifecycle as text as well as drawn, and claims nothing about execution;
- no modified artifact says that a structured behaviour proves anything;
- addresses shared with the business lens on still open with it on;
- `prodshape change validate CHG-EXPLORER-PANEL` reports zero errors.

## Out of Scope

- The visual restyling tried in the prototypes, such as the palette, the header arrangement and the tab icons (#339). QR-PRESENTATION leaves those values to technical design.
- The missing icon, colour and name of the domain lifecycle kind. QR-PRESENTATION already requires them, so that is a defect to fix and not a change of definition.
- Recorded test results in the side panel or on the state diagram.
- Editing a lifecycle, simulating it, or inferring anything from it.
- Implementation, tests and delivery.
