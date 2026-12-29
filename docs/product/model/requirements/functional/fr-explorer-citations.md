---
id: FR-EXPLORER-CITATIONS
type: functional-requirement
title: Show citation coverage in a Product Explorer generated with citations
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - UC-CITATION-COVERAGE
  - BR-CANONICAL
verification:
  - scenario: Generation without the citations option embeds no citation data and shows no citation surface
  - scenario: Generation with it embeds the same states the citation coverage command reports for the same inputs
  - scenario: The Catalog citation filter combines with the other filters and its state is reproduced by the page address
  - scenario: The Reader names the state of the selected artifact, the files that cite it with their origin, and the files that mention it
  - scenario: The Overview map and the Focus and Columns views offer a Citations overlay, off by default, that puts one mark on each covered artifact and is reproduced by the page address
  - scenario: At most one overlay is on, and turning one on turns the other off
  - scenario: Turning the overlay on or off changes no position, size, ordering, line or label
  - scenario: On the context map, each context carries a bar of the covered artifacts related to it, divided by citation state, with every state's count as text
---

## Requirement

Generation of the Product Explorer MAY include the report FR-CITATION-COVERAGE defines. When it does, the page MUST embed the states that command gives for the same model, documents and paths. On such a page:

- the Overview summary line, which FR-EXPLORER-ORIENTATION defines, MUST show the count of covered artifacts in each state present;
- the Overview MUST show the counts by artifact status and state, each count above zero an entry point into the Catalog narrowed to it;
- the Catalog MUST offer a citation filter by state that combines with the other filters and whose state the page address reproduces;
- the Reader detail of a covered artifact MUST show a Citations section with its state, the files that cite it, with the origin of each, and the files that mention it;
- the Overview map and the Focus and Columns views MUST offer a **citations overlay**, off by default and turned on and off by a control labelled Citations. While it is on, each covered artifact on those views MUST carry exactly one mark in the colour of its state. Each mark MUST state its state as text, both to assistive technology and on pointing, and a legend on a line of its own MUST name every state. The mark's shape MUST differ from the coverage overlay's. At most one overlay is on at a time. Its state is a presentation choice the page address reproduces;
- each context on the context map FR-EXPLORER-CONTEXT-MAP defines MUST show one bar of covered artifacts divided between their citation states, in the colours of the overlay. The bar counts, once each, the covered artifacts that name the context in a canonical relationship of their own and, on a page also generated with evidence, the requirements and behaviours whose verification entries FR-EXPLORER-RECORDED-RESULTS counts for that context. It counts only artifacts with a status shown by the filter FR-EXPLORER-STATUS defines. It needs no switch, and MUST state every state's count as text, both to assistive technology and on pointing, with the legend of the states on the map;
- the Overview and every Citations section MUST say that a citation does not show that behaviour is implemented, and that a missing one does not show that it is not.

No citation surface may label anything implemented, complete or proof. No map MUST change because of citations while the overlay is off, and the overlay MUST NOT change any position, size, ordering, line or label, as FR-EXPLORER-PROJECTIONS requires. A chip of the Overview map MAY show less of its identifier while the overlay is on, to leave room for the mark; the whole identifier stays available as it is without the overlay.

## Rationale

The people who decide what to build next read the product in the Product Explorer. A filter over the whole model gives them the list to check where they can also read each artifact.
