---
id: FR-EXPLORER-ORIENTATION
type: functional-requirement
title: Orient the reader on an Overview that maps every artifact by kind
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-CANONICAL
verification:
  - scenario: The state the Product Explorer opens in contains no artifact body; the only artifact-level content it shows is the Overview map, one chip per artifact carrying its identifier
  - scenario: The Overview map shows one region per artifact kind present, headed by the kind's name and count, with every artifact of that kind whose status is shown as a chip
  - scenario: On a page generated with evidence or citations, one line above the Overview map gives the count of entries and of covered artifacts in each state present, each count an entry point into the Catalog narrowed to it; a page generated with neither has no such line
  - scenario: The switches of the coverage and citations overlays, where the page has them, sit on that line, and their legend has a line of its own
  - scenario: Apart from these, the Overview map is the first content under the page header, and the totals and the explanation of the page sit below it with the kind-level aggregate
  - scenario: On a model with two or more bounded contexts, the heading of the Bounded Contexts region carries the Context map button, which opens the context map in place of the Overview
  - scenario: On the Overview, authored content appears only in the side panel, and only for an artifact the reader selected
  - scenario: The orientation view states the product identity, the source revision, the total artifact count and the total relationship count
  - scenario: The orientation view states the count of artifacts of each kind present in the model and offers an entry point into each canonical artifact family
  - scenario: The orientation view explains in plain language that the page is a generated, read-only projection that is never authoritative
  - scenario: The orientation view presents a kind-level aggregate of the relationships showing which kinds relate to which, by relationship type, with counts
  - scenario: Where the model records relationships, the orientation view presents the kind-level aggregate as a kind-by-kind grid of counts in which each non-empty combination is an entry point into the artifacts behind it, alongside the aggregate by relationship type
  - scenario: The orientation view offers derived entry points — journeys with their use cases in recorded step order, bounded contexts with the count of artifacts that reference them, and the artifacts holding the most relationships with each count shown — each labelled by the fact it reports
  - scenario: Global search is permanently accessible from the orientation view
  - scenario: The orientation view may report artifacts holding no relationships as a neutral group with an exact count and the artifact identities, using no warning, severity, scoring or pejorative language
  - scenario: The orientation view asserts no importance, health, ownership, ranking or lifecycle conclusion that the compiled model does not record
  - scenario: A model containing only some artifact kinds produces an orientation view describing only those kinds
---

## Requirement

The Product Explorer MUST open in an orientation view — the Product Explorer's Overview — whose purpose is to convey the shape of the product. It MUST NOT render any artifact's authored content, except in the side panel FR-EXPLORER-PANEL defines, for the artifact the reader has selected. An address that selects no artifact MUST open the Overview without authored content. Its centre is the **Overview map** FR-EXPLORER-PROJECTIONS defines: one region per artifact kind present, headed by the kind's name, token and count, holding every artifact of that kind as a compact chip that carries the artifact's stable identifier, with use cases and domain terms grouped by bounded context. The map holds the artifacts whose status the filter FR-EXPLORER-STATUS defines shows, and each region's count is the count of its chips. A chip names its artifact and nothing more, apart from the marks of an overlay the reader has turned on: the artifact's title and kind are available on hover, on keyboard focus and to assistive technology, and its content is one step from its selection, in the side panel, the Focus view and the Reader.

On a model that records two or more bounded contexts, the heading of the Bounded Contexts region MUST carry the button that opens the context map FR-EXPLORER-CONTEXT-MAP defines. While the context map is open it takes the place of everything the Overview shows; returning from it restores the Overview unchanged.

The Overview MUST expose:

- the product's identity as the model records it, and the source revision the Product Explorer was generated from, presented so a reader finds them without searching;
- the total number of artifacts and the total number of relationships in the compiled model, with the kind-level aggregate below the map and not above it;
- the number of artifacts of each kind present in the model — on the Overview map's region headings — with an entry point from each kind into the artifacts of that canonical family — actors, journeys, use cases, business rules, domain terms, bounded contexts, requirements and the rest;
- a plain-language statement, beside those totals, that the page is a generated, read-only projection of authored files, regenerable at any time and never authoritative;
- a kind-level aggregate of the relationships, showing which artifact kinds relate to which artifact kinds, by relationship type, with the number of relationships in each combination;
- permanent access to global search.

The Overview map MUST be the first content under the page header: no summary of totals or explanation MAY stand between them. There is one exception, the **summary line** of a page generated with evidence or citations. It MUST take one line on a desktop viewport, MUST give only the count of verification entries in each state present and of covered artifacts in each citation state present, and each count MUST be an entry point into the Catalog narrowed to that state. It MUST also carry the switches of the overlays FR-EXPLORER-RECORDED-RESULTS and FR-EXPLORER-CITATIONS define, and their legend MUST have a line of its own beneath it. It MUST lead to the statements of what recorded results and citations do not show. A page generated with neither MUST NOT have it.

Where the model records relationships, the kind-level aggregate MUST additionally be presented as a grid of source kind against target kind, each cell stating the number of relationships in that combination and each non-empty cell an entry point into the artifacts of the source kind that hold them. The grid is a second view of the same aggregate: the aggregate by relationship type MUST remain available beside it.

The Overview MUST offer derived entry points into the model, each labelled by the fact it reports and each entry opening its artifact, for each of the following the model has:

- each journey with the use cases its steps reference, in the order the journey records them;
- each bounded context with the number of artifacts that reference it;
- the artifacts holding the most relationships, ordered by that count, with the count shown beside each and the ordering stated as the count and nothing more.

The Overview MAY report the artifacts that hold no relationships as a group, stating the exact count and the identities of the artifacts in it, with each identity an entry point to that artifact. Where it does, the group MUST be presented as derived topology and nothing more: labelled by the fact it reports, with no warning or error presentation, no severity, no scoring, no health or completeness indication, and no pejorative vocabulary such as "orphaned", "dangling", "unused" or "missing". Model-health indicators of any other kind MAY appear only where the canonical data already supports them.

The Overview MUST derive everything it displays from the compiled model, except the recorded-results block FR-EXPLORER-RECORDED-RESULTS defines, which is derived from the compiled model and the evidence the page was generated with and is labelled as such, and the citations block FR-EXPLORER-CITATIONS defines, which is derived from the compiled model and the documents and paths read at generation. A derived ordering MUST state its criterion where it is shown, and MUST NOT be worded as importance, priority or a recommended reading order. It MUST NOT assert importance, centrality, health, completeness, quality, ownership, ranking, ordering or lifecycle progression that the model does not record, and MUST NOT present a derived count as a judgement.

The Overview MUST describe only the artifact kinds the model actually contains, and MUST remain correct for a model that contains few kinds, one kind, or kinds in proportions unlike any other product's.

## Rationale

A reader who has never seen the product needs to know what kind of thing it is before they can usefully read any part of it. The map answers that question at a glance in a way the kind counts alone did not: how many of each kind there are, how they divide by context, and — on hover — what each one touches, all without a word of authored content. Orientation is a different job from reading, and it is the job the first screen should do: how big is this, what is it made of, how do the parts connect in aggregate, and how much should I trust what I am looking at.

The kind-level aggregate complements the map: the model's relationships collapse into a small table of kind-to-kind combinations with exact counts, which is the level at which "how does this product hold together" is answerable as numbers rather than as a picture. The totals sit with the aggregate because that is where a reader looks for numbers. Above the map they repeated what its region headings already count, and pushed the map down. Search being permanently reachable from the first screen serves the reader who arrived already knowing what they want — orientation must never be a toll gate.

Entry points shorten the path from "what is this" to "let me read one". A journey's recorded steps, a context's references and a relationship count are all facts the model already records, so offering them as ways in adds no claim — provided each says what it counts and the ordering never pretends to be advice.

The prohibition on fabricated conclusions matters most here, because a summary is read as authoritative. Counts are facts about the compiled graph; everything beyond counts would make the Product Explorer a second, quieter source of product truth. The same reasoning bounds model-health indicators to what canonical data already supports: "three artifacts have no relationships" is topology, and anything more would be a verdict the Product Explorer has no standing to deliver.

## Acceptance Scenarios

- A reader opens a Product Explorer for the first time. Without scrolling past the first screen they can state which product it is, which revision it reflects, roughly how large the model is and what kinds of artifact it contains. Below the map they find the exact totals and the statement that the page is generated and read-only. The Overview map shows every artifact as a chip in its kind's region; inspecting the document confirms no artifact body is present.
- On a model with several bounded contexts, the reader opens the context map from the Bounded Contexts region and returns to the same Overview.
- The reader reads the kind-level aggregate and can state, without opening any artifact, which kinds govern which, which derive from which, and how many such relationships exist; the counts match `prodshape graph` output exactly.
- From the Overview the reader enters each canonical artifact family present in the model, and reaches global search without leaving the first screen.
- The Overview is examined for any claim beyond identity, revision, counts, entry points, the projection explanation and the aggregate. No artifact is described as important, central, healthy, complete, owned, ranked or ordered by anything other than a stated, derived criterion.
- A Product Explorer generated from a model containing only actors and use cases describes those two kinds and does not mention or zero-fill the others; a model with no relationships produces an Overview that reports zero without appearing broken.
- Where the grid is shown, each cell's count matches the aggregate by relationship type summed over its kinds, and opening a cell lists the source-kind artifacts behind it.
- Where derived entry points are shown, each journey lists its use cases in the recorded step order, each bounded context shows the exact number of artifacts referencing it, and the artifacts with the most relationships show their exact counts under a label stating the criterion, with no word implying importance.
- The no-relationships group, where shown, names its artifacts, each selectable, with no warning styling, severity, score or word suggesting a defect.
