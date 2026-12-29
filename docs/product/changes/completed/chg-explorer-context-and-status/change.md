---
id: CHG-EXPLORER-CONTEXT-AND-STATUS
type: product-change
title: Add a context map, a status filter and Overview marks to the Product Explorer
status: applied
base-revision: '4465a8d'
operations:
  add:
    - FR-EXPLORER-CONTEXT-MAP
    - FR-EXPLORER-STATUS
  modify:
    - FR-EXPLORER-ADDRESSING
    - FR-EXPLORER-CATALOG
    - FR-EXPLORER-CITATIONS
    - FR-EXPLORER-ORIENTATION
    - FR-EXPLORER-PROJECTIONS
    - FR-EXPLORER-RECORDED-RESULTS
    - FR-EXPLORER-SEARCH
    - FR-EXPLORER-TOPOLOGY
    - QR-PRESENTATION
    - QR-SCALABILITY
    - TERM-GRAPH-PROJECTION
    - TERM-PRODUCT-EXPLORER
    - UC-EXPLORER-BROWSE
  remove: []
---

## Problem

A large product is hard to read in the Product Explorer. DomusMind, with 13 bounded contexts and 874 artifacts, shows three gaps.

The Overview shows bounded contexts as one box of chips among the other kinds. It does not show how much of the product names each context, or which contexts are related. A reader can work it out by lighting one artifact after another, which is impractical at that size.

Artifacts of every status are shown together. Deprecated artifacts have historical value, but on the maps they are noise, and nothing there tells them apart from the rest. A reader who wants to go through the drafts alone can narrow the Catalog, but the maps and the Focus view do not follow.

A page generated with evidence or citations marks artifacts on the Focus and Columns views only. The Overview, where a reader sees the whole product, gives totals and no way to see where in the product they fall.

## Intended Product Outcome

The Bounded Contexts box of the Overview carries a **Context map** button. It opens a context map in place of the Overview: one box per bounded context, with the count of artifacts of each kind that name it, and a numbered line between two contexts whose artifacts are related. Choosing a number lists those relationships. Going back returns the reader to the Overview where they left it. The map has its own address, and it does not narrow any other view.

A **status filter** in the page header offers each status the model contains, with its count. Active and draft artifacts are shown when the page opens; deprecated and retired ones are hidden, and the filter says how many. The reader turns each status on or off, and every map, the Catalog and search follow. The Reader and the side panel keep listing every relationship.

On a page generated with evidence or citations, the Coverage and Citations switches also work on the Overview map, with the same marks as in the Columns view, and each context on the context map shows its coverage and its citations as two bars.

## Rationale

The owner reviewed each part as a working prototype, on the DomusMind model with the evidence and citations of its own build, and the context map on the ProductShape model as well.

**The context map.** Three ways in were compared: a small map inside the box, lines between the existing chips, and a button. The button was chosen because it works the same with 3 contexts and with 13, where the small map had no room for names and the lines tangled. The map opens in place of the Overview, not as another tab, because it is a closer look at one part of the Overview.

The button carries a map icon and the colour of its kind, so that it stands out from the chips below it. A constant glow was tried and set aside as too strong. The light glow that remains appears only while the reader points at the button or has keyboard focus on it. QR-PRESENTATION admits a glow only on what a map lights, so this change names the button as the one control that may have it.

Counts cover only the artifacts that name a context themselves. Functional requirements, structured behaviours, journeys and actors do not record a context, and counting them would state something the model does not say.

An artifact that names two contexts is counted in both boxes and does not join them. The owner decided this on 2026-12-29. In DomusMind 12 artifacts name two or more contexts, and joining contexts through them would connect 37 pairs instead of 27, mostly because of a few constraints that name five to seven contexts each.

**The status filter.** DomusMind has 683 active, 165 draft and 26 deprecated artifacts. Deprecated artifacts start hidden because most readers want the product as it stands. They are counted where they are hidden, because a page that left them out silently would seem to say that they do not exist. Retired artifacts follow the same rule for the same reason.

Artifacts with a hidden status are left out of the maps rather than faded. In DomusMind 78 of the 165 drafts relate to something active, and keeping those neighbours would bring much of the model back into a view meant for drafts. The Focus view says how many neighbours it leaves out, and the Reader lists them.

The filter replaces the status filter of the Catalog. It is one choice for the whole page, so it belongs in the header and not beside one list.

**The marks.** The Overview map was kept free of marks because its chips were judged too small to carry one. The prototype showed that a bar along the foot of a chip and a dot at its end can be read, and the marks stay off until the reader turns them on.

A citation or a passing test does not show that behaviour is implemented. The marks keep the accepted names of their states and the accepted statement of what they do not show. In DomusMind, 26 of the 37 artifacts cited in code or tests are drafts, which is why the page must not turn these marks into a level of implementation.

The three parts are one change because they alter the same requirements, and because the filter and the marks also apply to the context map.

## Affected Product Areas

Every map of the Product Explorer, the Catalog, search and the page address, the surfaces of recorded test results and citations, and the language that describes its projections. The Reader, the side panel, the business lens, generation, the evidence and citation coverage commands, validation, apply and acceptance are untouched.

## Open Questions

None.

## Product Acceptance

A reviewer reading the proposed artifacts can state:

- where the Context map button is and when it appears, what each box and each number counts, what happens on hover, click and double-click, and how the reader returns;
- what is shown when a page opens, what each status control does, which surfaces follow it and which do not, and where the page says that something is hidden;
- what each mark on the Overview and each bar of a context counts.

For a given model, evidence and citations, every count and every line can be recomputed by the stated rules. No proposed artifact lets the page hide an artifact without saying so, or call anything implemented, complete or proven.

## Out of Scope

Narrowing any view to a bounded context; the responsibility text of a context on the map; a small map or lines inside the Bounded Contexts box; authored relationships between contexts, or the direction or type of a dependency between them. Showing live Product Changes, or what they propose, in the Product Explorer; a filter by anything other than status; fading artifacts of a hidden status. New evidence or citation states; a score, percentage or level of implementation for any artifact or context; changes to what the evidence and citation coverage commands report. The visual design beyond what the requirements state. Technical design, implementation, verification, release and deployment.
