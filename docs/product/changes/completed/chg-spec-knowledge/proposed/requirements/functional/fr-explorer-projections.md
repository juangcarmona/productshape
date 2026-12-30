---
id: FR-EXPLORER-PROJECTIONS
type: functional-requirement
title: Show the product as maps, every one an accelerator over the Reader
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-RELATIONSHIPS
  - CON-NO-GRAPH-DATABASE
verification:
  - scenario: The Product Explorer provides the kind-level aggregate, three map views — the Overview map, the Focus view and the Columns view — and, on a model with two or more bounded contexts, the context map, and no other graph projection
  - scenario: The Overview map draws one region per artifact kind present, with every artifact of that kind as a compact chip inside it
  - scenario: The Columns view draws one column per artifact kind in the stated order, with every artifact as a box and every canonical relationship drawn, several from one artifact to the same other artifact sharing one line
  - scenario: Use cases and domain terms are grouped by the one bounded context the model records for each, and an artifact whose bounded context is absent or not unique is still drawn, in a group labelled as having no single context and placed after the others
  - scenario: Every map view can be panned by dragging and zoomed by pinch or by wheel with a modifier key, and both are also operable from the keyboard and from visible controls
  - scenario: A wheel without a modifier key scrolls past the Overview map and pans the Focus and Columns views, and never zooms
  - scenario: On a desktop viewport the Overview map opens fitted to the width with its artifact labels at their full size, and the other maps open at a legible size rather than shrunk until the whole drawing fits
  - scenario: Hovering or keyboard-focusing an artifact on a map lights it, its direct neighbours and the relationships that join it to them, and dims the rest, without changing the selection
  - scenario: Clicking or pressing Enter on an artifact on any map selects it without changing the active view
  - scenario: Double-clicking an artifact on the Overview map or in the Columns view, or choosing the Focus action from the side panel or the Reader, opens the Focus view on it
  - scenario: Navigation never depends on interpreting a map — every traversal is available through the Reader, the Catalog, search and deep links
  - scenario: Every artifact and every canonical relationship remains reachable and readable through the Reader, whether or not any map is drawn
  - scenario: Selecting an artifact in any view makes it the page's single selected artifact, and no view holds a selection of its own
  - scenario: On a phone-width viewport every map opens with its artifact labels at their full size rather than shrunk to fit the whole drawing; the Overview map stacks its kind regions in one column fitted to the width and is read by panning down, the Columns view opens with one column across the width and reaches the others by panning sideways, and the fit control fits the width
  - scenario: Identical model content, viewport and reader state produce identical map layouts; no layout depends on the clock or on unseeded randomness
  - scenario: No map draws a node, relationship or direction the compiled graph does not contain, and no position, size or ordering implies importance, lifecycle or sequence the model does not record
  - scenario: The only marks a map carries from outside the compiled graph are those of the coverage overlay FR-EXPLORER-RECORDED-RESULTS defines and the citations overlay FR-EXPLORER-CITATIONS defines, each drawn only while the reader has it on and explained by a visible legend
  - scenario: Every map draws only the artifacts whose status is shown by the status filter, and keeps their relative order when the filter changes
  - scenario: Turning either overlay on or off changes no position, size, ordering, line or label of any map
  - scenario: The arrow keys move between the drawn artifacts of a map or pan it, `+` and `-` zoom it, `0` fits it, and Escape clears the selection on the Overview map and in the Columns view
  - scenario: The Overview map draws no relationship line until an artifact is attended to or selected, and then only the lines that touch it
  - scenario: The summary card of an artifact states its kind, status, title, relationship counts and direct neighbours, and offers the side panel and the Focus view
  - scenario: On a phone-width viewport each kind region of the Overview map is at most two chips wide
---

## Requirement

The Product Explorer MUST present the compiled graph through the kind-level aggregate — on the Overview, as FR-EXPLORER-ORIENTATION requires — through the **context map** FR-EXPLORER-CONTEXT-MAP defines on a model that records two or more bounded contexts, and through exactly three **map views**, and MUST provide no other graph projection. The map views are:

- the **Overview map**, which draws one region per artifact kind present in the model, each region holding every artifact of that kind as a compact chip identified by its stable identifier, as FR-EXPLORER-ORIENTATION requires;
- the **Focus view**, which draws one selected artifact with its direct neighbours around it and the rest of the model as a quiet background, as FR-EXPLORER-TOPOLOGY requires;
- the **Columns view**, which draws one column per artifact kind, in this order: actors, journeys, use cases, bounded contexts, business rules, domain terms, domain lifecycles, functional requirements, quality requirements, constraints, structured behaviours — with every artifact present as a box and every canonical relationship drawn as a line between two boxes. The Overview map and the Columns view draw every artifact whose status the filter FR-EXPLORER-STATUS defines shows. Several relationships from one artifact to the same other artifact MUST share one line, so that a line's weight never suggests strength. A kind outside this list is drawn in a further column after them; a kind absent from the model has no column.

The context map is opened from the Overview and is not a fourth map view: it draws bounded contexts and adds up the relationships between the artifacts that name them. FR-EXPLORER-CONTEXT-MAP states how it is operated. The rules below on what a map may draw or imply, and on identical layout, apply to it as well.

The state diagram FR-EXPLORER-LIFECYCLE defines draws one artifact's authored content, not the compiled graph, and is not a graph projection.

Inside the Overview map and the Columns view, use cases and domain terms MUST be grouped by their bounded context, each group labelled with that context. The grouping uses only what the model records: a use case's bounded context and a domain term's defining context. An artifact for which the model records no bounded context, or more than one, MUST still be drawn, in a group labelled as having no single context, placed after the groups of single contexts. Within a kind or a group, artifacts MUST be ordered by a deterministic rule computed from the compiled graph alone.

Every map view MUST be pannable by dragging and zoomable by pinch and by wheel with a modifier key, and both MUST also be operable from the keyboard and from visible controls, including a control that fits the whole drawing to the viewport. From the keyboard, the arrow keys MUST move from one drawn artifact to the nearest one in that direction, or pan the map while the map itself has focus; `+` and `-` MUST zoom it and `0` MUST fit it. The tab stop of a map MUST be the selected artifact when it is drawn, otherwise the first artifact drawn. A wheel without a modifier key MUST NOT zoom: over the Overview map it MUST scroll the page, and over the Focus and Columns views it MUST pan. Hovering an artifact, or moving keyboard focus onto it, MUST light that artifact, its direct neighbours and the relationships that join it to them, and MUST dim everything else, without changing the selected artifact. The relationships between the neighbours themselves are not lit. Clicking an artifact or pressing Enter on it, on any map, MUST select it and MUST NOT change the active view; in the Focus view the selected artifact becomes the focus. On the Overview map and in the Columns view the selected artifact and its neighbours MUST stay lit until the reader selects another or clears the selection, and selecting MUST NOT move a map further than is needed to keep the selected artifact in view. Pressing Escape, or choosing empty space, MUST clear the selection there. Choosing the artifact that is already selected MUST open the side panel FR-EXPLORER-PANEL defines. Double-clicking an artifact on the Overview map or in the Columns view, or choosing the Focus action the side panel and the Reader offer, MUST open the Focus view on it. A double click is a shortcut, never the only route.

The summary card MUST name the artifact the reader is attending to, or else the selected artifact, by its kind, its status and its title, and by its identifier unless the business lens is on. It MUST state how many relationships the artifact declares, how many reference it and how many direct neighbours it has. For the selected artifact it MUST offer the side panel and, outside the Focus view, the Focus view.

On a viewport wider than a phone, the Overview map MUST open fitted to the width with its artifact labels at their full size, read by scrolling down. Its kind regions MUST follow the Columns order. It MUST draw no relationship line until the reader attends to an artifact or selects one, and then only the lines that touch that artifact. The Focus and Columns views MUST open at a size at which their labels are legible, and the reader pans to whatever does not fit.

A viewport no wider than 40rem counts as a phone. On a viewport as narrow as a phone, a map shrunk until the whole drawing fits is unreadable, so each map MUST open with its artifact labels drawn at their full size and lay itself out for the width instead. The Overview map MUST stack its kind regions in one column, in the Columns order, fitted to the width, opening at its top and read by panning down, each region at most two chips wide. The Columns view MUST open with one column across the width — the selected artifact's column, otherwise the first — and the other columns MUST be reached by panning sideways. On such a viewport the fit control MUST fit the drawing's width rather than the whole drawing. Every interaction this requirement states — pan, pinch, controls, keys, lighting and the summary card — is unchanged.

Completeness is a property of reachability, not of drawing: every artifact and every canonical relationship MUST be reachable and readable through the Artifact Reader, the Catalog, search and deep links, so that no traversal depends on interpreting a map. A map is an accelerator over the Reader, never the only route.

Selecting an artifact in any view MUST make it the page's single selected artifact as FR-EXPLORER-ADDRESSING defines; no view holds a selection of its own. No map MAY draw a node, relationship or direction the compiled graph does not contain, and no position, size, colour, ordering or animation MAY imply importance, maturity, lifecycle, sequence or causality the model does not record. There are two exceptions, both for the Overview map and the Focus and Columns views: the **coverage overlay** FR-EXPLORER-RECORDED-RESULTS defines on a page generated with evidence, and the **citations overlay** FR-EXPLORER-CITATIONS defines on a page generated with citations. At most one is on. While the reader has one on, those views MAY carry one of its marks per artifact and a legend that names every mark it uses. An overlay MUST NOT change any position, size, ordering, line or label, and turning it off MUST restore the views exactly. Its marks report recorded test results or references to an artifact, which the model does not record, so they MUST be visibly distinct from the model's own kind colours and MUST NOT appear while the overlay is off. On the context map, the bars those two requirements define for each context are admitted under the same conditions, except that they need no switch. For identical model content, an identical viewport and identical reader state, every map MUST be laid out identically: layout MUST NOT depend on the clock or on unseeded randomness.

## Rationale

The earlier prohibition on drawing the whole product rested on two failed designs: a whole-model circle that was illegible, and a banded map that was legible but said nothing a reader could not derive from the identifiers. A map built on the same three ideas readers already use to talk about a product — what kinds of thing it holds, which context each belongs to, and what touches what — has since proved the opposite in front of real audiences: grouping by kind and context, lighting a neighbourhood on hover, and centring one artifact with its neighbours around it made the model's shape legible at a glance where the aggregate table and the bounded projection did not.

The guarantees that made the old rule worth having are kept rather than discarded. Every traversal still exists without the visual, so the map never gatekeeps. Nothing is drawn that the graph does not contain, and nothing is implied by position that the model does not record. Layout is reproducible, so two people looking at the same file and the same view are looking at the same picture. The order of the Columns view is fixed and stated because it is the order in which the methodology explains a product — who, through which journeys and use cases, in which contexts, under which rules and language, demanding what, illustrated how — and a stated order is a convention, not a claim of importance.

Recorded test results are the first information from outside the model that readers have asked to see on the maps themselves, grouped the way they think about the product. They are admitted as one named overlay, never as a change to the drawing: the reader turns it on, a legend says what every mark means, and the map underneath is the same map. The prohibition on implying maturity still holds for everything the model draws.

## Acceptance Scenarios

- The Product Explorer is opened: the Overview map shows one region per kind present, every artifact appears as a chip, and the kind-level aggregate is still available on the Overview. On a model with several bounded contexts the context map opens from the Bounded Contexts region. No other projection exists.
- The Columns view shows its columns in the stated order; use cases and domain terms sit under labels naming their bounded contexts; every relationship of the compiled graph is drawn, and an artifact that names the same other artifact seven times is joined to it by one line.
- A model in which one use case records no bounded context is drawn: that use case appears in a group labelled as having no single context, and nothing else changes.
- The reader turns the wheel over the Overview map and the page scrolls; over the Columns view the map pans; with the modifier key held, each map zooms.
- The reader drags, zooms by wheel with the modifier key and pinches each map, then does the same with the keyboard and the visible zoom and fit controls, reaching the same states.
- Hovering a chip and tabbing onto it both light exactly that artifact and its direct neighbours; the address and the selection do not change.
- Clicking a chip on the Overview map and a box in the Columns view selects it and the view stays the same. Pressing Enter on a neighbour in the Focus view makes it the focus.
- Double-clicking a chip on the Overview map, double-clicking a box in the Columns view, and choosing Focus in the side panel and in the Reader each open the Focus view on that artifact.
- Every traversal demonstrated on a map is repeated using only the Reader, the Catalog, search and deep links, reaching the same artifacts and relationships.
- Two windows of the same size open the same address on the same file: every map is laid out identically.
- On a page generated with evidence, the reader turns the coverage overlay on in the Columns view: marks and a legend appear, and every box, line and label stays where it was. Turning it off restores the view exactly.
