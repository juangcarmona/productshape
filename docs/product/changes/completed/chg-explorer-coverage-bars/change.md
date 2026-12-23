---
id: CHG-EXPLORER-COVERAGE-BARS
type: product-change
title: Show the whole coverage of an artifact as a bar, and say stale everywhere
status: applied
base-revision: ecf5d5f
operations:
  add: []
  modify:
    - FR-CITATION-COVERAGE
    - FR-EVIDENCE-COVERAGE
    - FR-EXPLORER-CITATIONS
    - FR-EXPLORER-ORIENTATION
    - FR-EXPLORER-RECORDED-RESULTS
    - FR-IMPACT
  remove: []
---

## Problem

A reader who opens a Product Explorer generated with recorded test results and citations sees neither. The Overview shows them below the map, and the Focus and Columns views keep them behind switches that are off.

With Coverage on, each artifact carries the count of its entries in the most urgent state only. A bounded context with six passing entries and four without evidence shows a 4, and the reader has to point at it to learn about the other six. The legend shares a line with the switches, so with the side panel open it breaks into several lines and covers the breadcrumb.

ProductShape also uses three names for one idea. The specification and citation verification say `stale`, the evidence coverage view says Outdated, and the citation coverage view and impact say out of date. A reader cannot tell whether they mean different things.

## Intended Product Outcome

The Overview opens with one line above the map that gives the counts of recorded test results and of citations by state, each count a way into the list behind it. A page generated without either has no such line.

With Coverage on, each artifact with verification entries in scope carries one bar across the foot of its box, divided between the states of its entries in proportion to their number. The bar always spans the whole box, so no part of it reads as empty or as work left to do. The counts stay available as text.

The legend has a line of its own under the switches. While both overlays are off, that line says what the switches show, so turning one on moves nothing.

Every surface says stale: the entry state is Stale, the citation state is Cited, stale, and impact says stale. The machine-readable keys do not change.

## Rationale

The first shape of the mark, chosen in CHG-EXPLORER-COVERAGE-MAPS, led with the most urgent state because it is what a reader acts on. In use it hid the proportion, which is what a reader looks for on a bounded context or a Use Case. The bar keeps the urgent state first, in reading order, and shows the rest. The specification forbids combining entries into a score, percentage or verdict; a bar divided by state combines nothing, and the Reader already shows the same one.

The Overview map stays without marks. The line above it is the one exception to the rule that nothing stands between the page header and the map, because the results and the citations are what these pages are generated for.

`stale` is the only name the specification uses. Keeping the `outdated` key in JSON output avoids breaking the programs that read it.

## Affected Product Areas

The Overview, Focus and Columns views of a Product Explorer generated with evidence or citations, and the wording of the evidence coverage, citation coverage and impact commands. How a state is computed, the address, validation, apply and acceptance are untouched.

## Open Questions

None.

## Product Acceptance

On a page generated with evidence and citations, the counts are visible on opening and each leads to its list. In the Focus view of a bounded context with entries in two states, Coverage on shows a bar with both, in proportion. With the side panel open, the legend stays on one line and covers nothing. No surface of ProductShape says outdated or out of date about a citation or a test result.

## Out of Scope

Marks on the Overview map; a percentage or score; numbers on the bars; renaming keys in JSON output or in the address.
