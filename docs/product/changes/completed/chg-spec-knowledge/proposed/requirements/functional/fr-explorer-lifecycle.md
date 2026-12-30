---
id: FR-EXPLORER-LIFECYCLE
type: functional-requirement
title: Draw a domain lifecycle as its states and transitions
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-CANONICAL
verification:
  - scenario: A selected domain lifecycle is drawn as a state diagram with one node per authored state and a directed line for every authored origin and destination of every transition
  - scenario: The initial state and each terminal state are marked by text as well as by shape
  - scenario: A transition with several origins is drawn from each of them, and a transition that keeps its state is drawn as a loop
  - scenario: Every transition on the diagram is joined by a number to an entry in a list that states its title, origins, destination and trigger
  - scenario: Each entry names, as links, the actors that initiate the transition, the business rules that govern it, the use cases that realize it and the structured behaviours that declare covering it
  - scenario: A transition that no structured behaviour declares covering says so as a fact, without warning, severity or completeness presentation
  - scenario: Everything the diagram shows can be read in the list without seeing the diagram
  - scenario: State and transition identifiers are shown as local labels and never as artifacts, links or citation anchors
  - scenario: The states and transitions are not repeated as unstructured metadata text
  - scenario: Lines of transitions between different pairs of states never run on top of one another, and nothing in the page scrolls sideways at a phone-width viewport
  - scenario: The diagram is identical for the same lifecycle, viewport and wording
---

## Requirement

Where the Product Explorer presents a selected domain lifecycle, in the Reader or in the side panel FR-EXPLORER-PANEL defines, it MUST draw the lifecycle as a **state diagram** and MUST list its transitions as text. On the Artifacts surface with the panel open, it MUST draw the lifecycle once.

The diagram MUST show every authored state by its title and every authored transition as a directed line from each of its origins to its destination. A transition whose origin and destination are the same MUST be drawn as a loop on that state. Several transitions between the same two states in the same direction MAY share one line, provided each remains individually identifiable on it. The initial state and every terminal state MUST be marked by text as well as by shape.

Each transition MUST carry a number that joins its line to its entry in the list. The number follows authored order and MUST NOT be presented as a sequence. Each entry MUST state the transition's title, origins, destination and trigger as authored, and MUST name, as links, the actors that initiate it, the business rules that govern it, the use cases that realize it and the structured behaviours that declare covering it. A transition that no structured behaviour in the model declares covering MUST say so as a plain fact, without warning, severity, score or completeness indication. In both wordings the entry MUST name those behaviours as illustrating the transition. It MUST NOT state or imply that a transition has been executed, tested or implemented.

The diagram and the list MUST show only what the lifecycle and the compiled graph record. A state or transition identifier is local to its lifecycle: it MAY be shown as a label, and MUST NOT be presented as an artifact, a link or a citation anchor. The Reader MUST NOT also repeat the states and transitions as unstructured metadata text. The lifecycle's authored sections, including its invariants, remain readable as FR-EXPLORER-READER defines.

Attending to a transition or a state, by pointer or by keyboard, MAY light the lines and states it touches. Choosing a transition on the diagram MUST open its entry in the list, move focus onto the entry and light the lines of that transition alone. The diagram MUST be laid out by a deterministic rule from the authored lifecycle, the viewport and the wording alone. It MUST remain legible when transitions skip states, return to earlier states or overlap, and MUST NOT make the page scroll sideways on a phone. Lines of transitions between different pairs of states MUST NOT run on top of one another.

## Rationale

A domain lifecycle is a structure of states and the ways between them. Printed as a run of field names and values, it makes the reader rebuild that structure in their head, transition by transition. A drawing answers the first questions at once: which states exist, where the subject starts, where it can end, and what moves it between them.

A drawing alone is not enough. Triggers and governing rules do not fit on a line, and QR-ACCESSIBILITY forbids meaning that only sight can reach. The numbered list carries the whole lifecycle as text, and the diagram is an accelerator over it.

The diagram arranges one artifact's own authored content. It does not arrange the product graph, so it is not a further graph projection under FR-EXPLORER-PROJECTIONS.

## Acceptance Scenarios

- A reader selects a lifecycle with an empty and a populated state. The diagram marks the state it starts in, draws the transitions between the two states, and draws the transitions that keep the populated state as loops.
- The reader chooses the third transition on the diagram. Its entry opens, stating when it happens, who moves it, which rules govern it, where it is realized and which behaviours cover it. Choosing a rule selects it.
- A transition with two origins appears on a line from each, under the same number.
- A lifecycle of five states has transitions that skip states, return to earlier states and keep a state. Every line can be followed from its origin to its destination.
- A transition no behaviour covers says that no behaviour in the model covers it, in the same style as any other fact.
- A reader who cannot see the diagram reads every state, transition, trigger and reference from the text.
