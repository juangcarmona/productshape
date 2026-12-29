---
id: FR-EXPLORER-CONTEXT-MAP
type: functional-requirement
title: Show the bounded contexts and how they are related on a context map
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-RELATIONSHIPS
verification:
  - scenario: On a model with two or more bounded contexts, the Bounded Contexts region of the Overview map carries one button labelled Context map with a map icon; on a model with fewer, no button and no context map exist
  - scenario: Choosing the button shows the context map in place of the Overview, and Back, Escape and a visible control each return to the Overview at the position the reader left
  - scenario: The context map draws exactly one box per bounded context whose status is shown, with its identifier, its title and the count of artifacts of each kind that name it
  - scenario: A line joins two contexts exactly when at least one relationship links them, and carries the number of those relationships as text
  - scenario: Choosing a number lists the relationships it counts, each with its two artifacts, its type and its direction, and no context changes its place relative to the others
  - scenario: Hovering or keyboard-focusing a context lights it, the contexts it is joined to and the lines between them, and dims the rest, without changing the selection
  - scenario: Clicking a context selects it and the context map stays; double-clicking it opens the Focus view on it
  - scenario: Opening the context map changes neither the selected artifact nor what any other view shows
  - scenario: Counts and lines cover only artifacts whose status is shown, and the map says so when no bounded context has a shown status
  - scenario: On a page generated with evidence or citations, each box carries the bars FR-EXPLORER-RECORDED-RESULTS and FR-EXPLORER-CITATIONS define
  - scenario: Every line is drawn at the same weight, and nothing on the map states or implies a direction, dependency, importance or sequence between contexts
  - scenario: On a phone-width viewport the contexts are stacked in one column, followed by the relationships between each two joined contexts as lists
  - scenario: Identical model content, viewport and reader state produce an identical context map
---

## Requirement

On a model that records two or more bounded contexts, the Product Explorer MUST provide a **context map**. It MUST be opened by one button, labelled "Context map" and carrying a map icon, in the heading of the Bounded Contexts region of the Overview map. A model that records fewer than two bounded contexts MUST NOT show the button or offer the map.

The context map MUST be shown in place of the Overview. Browser Back, the Escape key and a visible control MUST each return the reader to the Overview, at the position they left. While a list of relationships is open, Escape MUST close the list first. Opening or leaving the context map MUST NOT change the selected artifact, and the context map MUST NOT narrow or change what any other view shows.

An artifact **names** a bounded context when the compiled graph holds a canonical relationship from that artifact to the context. The map MUST draw one box per bounded context, showing its stable identifier, its title and, for each kind with at least one artifact that names the context, the kind's icon and token with the number of those artifacts. An artifact that names several contexts is counted in each.

The map follows the status filter FR-EXPLORER-STATUS defines: it draws only contexts, and counts only artifacts and relationships between artifacts, whose status is shown. When no bounded context has a shown status the map MUST say so. Whether the button is offered depends on the contexts the model records, not on the filter. On a page generated with evidence or citations, each box MUST also carry the bars FR-EXPLORER-RECORDED-RESULTS and FR-EXPLORER-CITATIONS define for it.

A canonical relationship **links** two contexts when one of its artifacts names the first and not the second, and the other names the second and not the first. A line MUST join two contexts when at least one relationship links them, and MUST NOT join them otherwise. Each line MUST carry the number of relationships that link its two contexts, as text. Choosing the number MUST list those relationships, each with its two artifacts, its type and its direction, each artifact one step from the Reader. Opening the list MUST NOT rearrange the contexts.

Hovering a context or moving keyboard focus onto it MUST light it, the contexts it is joined to and the lines between them, and MUST dim everything else, without changing the selection. Clicking a context or pressing Enter on it MUST select it and keep the context map open; choosing the context that is already selected MUST open the side panel FR-EXPLORER-PANEL defines. Double-clicking a context MUST open the Focus view on it. The Focus view MUST also be reachable from the selected context without a double click.

Every line MUST be drawn at the same weight. Contexts MUST be placed by a deterministic rule computed from the compiled graph and the viewport alone. The model records no relationship between contexts themselves, so the map MUST NOT state or imply that one context depends on, precedes or matters more than another.

On a viewport as narrow as a phone, the contexts MUST be stacked in one column. The lines MUST be replaced by the lists of relationships, one for each two joined contexts, with its count.

The context map is an accelerator over the Reader: every relationship it counts MUST also be reachable through the Reader, the Catalog, search and deep links.

## Rationale

The Overview answers what the product is made of. The next question about a product with several contexts is how they relate, and the graph already holds the answer in the relationships between the artifacts that name them. The context map adds those up and lets the reader open every number to see what it counts.

Counting only artifacts that name a context keeps each box a fact of the model. Most functional requirements and behaviours name none, and showing them under a context would claim more than was authored.

In domain-driven design a context map also records which context is upstream and how the two integrate. The product model does not record that. The map therefore says only that artifacts of two contexts are related, and how many times.

The map uses the same gestures as the Overview map, so that a reader who knows one already knows the other.

## Acceptance Scenarios

- On a model with several contexts, the reader chooses Context map in the Bounded Contexts region. The map replaces the Overview, with one box per context. Its counts and lines match those recomputed from the compiled graph.
- The reader scrolls the Overview, opens the context map and presses Escape. The Overview is where they left it. Back and the visible control do the same.
- The reader chooses the number between two contexts. The list holds as many relationships as the number says, and every context keeps its place.
- A business rule that names two contexts is counted in both boxes and adds nothing to the line between them.
- The reader hovers a context and it lights with the contexts it is joined to. They click it: it stays selected, and the map stays open. They double-click it: the Focus view opens on it.
- With an artifact of another kind selected, the reader opens the context map and returns. The same artifact is still selected.
- The reader does all of this with the keyboard alone, using the Focus action in place of the double click.
- The reader hides drafts. Contexts that are drafts leave the map, and the remaining counts and lines cover active artifacts alone.
- A model with one bounded context is opened. The Bounded Contexts region has no button.
- On a phone, the reader opens the context map and reads the contexts, then the relationships between each two joined contexts, by scrolling down.
