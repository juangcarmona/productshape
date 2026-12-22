---
id: FR-EXPLORER-PANEL
type: functional-requirement
title: Read the selected artifact in a side panel without leaving the current view
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-RELATIONSHIPS
verification:
  - scenario: One visible control, in the same place on every view, opens and closes the panel, and its expanded state is exposed to assistive technology
  - scenario: The open panel presents the page's single selected artifact, and selecting another artifact updates the panel while the active view stays the same
  - scenario: Hovering an artifact, or moving keyboard focus onto it, never changes what the panel presents
  - scenario: The panel offers Business and Model wording of the same artifact, and switching between them changes neither the selection nor the view
  - scenario: In Model wording the panel shows the artifact's identifier, metadata, and declared and derived relationships by type and direction with complete counts
  - scenario: The artifact's full authored content can be read in the panel on every map view
  - scenario: Every related artifact named in the panel becomes the selected artifact in one step, in the same view
  - scenario: Opening, closing and switching the wording of the panel update the address in place without a history entry
  - scenario: With nothing selected the panel says so and states how to select an artifact
  - scenario: On a wide viewport the panel sits beside the view and the view uses the remaining width; on a narrow viewport it overlays the view, and on a phone it takes the full width
  - scenario: Closing the panel from inside it returns keyboard focus to the control that opens it
---

## Requirement

The Product Explorer MUST offer one **side panel** that presents the page's selected artifact beside the active view. One visible control, in the same place on every view, MUST open and close it. The panel MUST be closed when the address carries no choice about it.

While the panel is open it MUST present the artifact FR-EXPLORER-ADDRESSING defines as selected, whichever surface selected it. Selecting another artifact MUST update the panel and MUST NOT change the active view. Hovering an artifact or moving keyboard focus onto it MUST NOT change what the panel presents. With nothing selected, the panel MUST say so and state how to select an artifact.

The panel MUST offer two wordings of the same artifact, and MUST state which one is active:

- **Business**, the wording FR-EXPLORER-BUSINESS-LENS defines;
- **Model**, which shows the artifact's stable identifier, its remaining declared metadata, and its canonical relationships by type, with declared and derived references kept apart and every group carrying its complete count.

In both wordings the panel MUST show the artifact's title, kind and status. On a map view it MUST also let the reader open the artifact's full authored content in the panel. Every related artifact the panel names MUST be a link that makes it the selected artifact in the same view. The panel MUST offer a one-step route to the Focus view and to the Reader on the artifact it presents, except to the view the reader is already in.

A group too long to read at a glance MAY start shortened, provided it shows its complete count and a control that reveals the rest. A quotation from a related artifact MAY be shortened, provided the related artifact is one step away.

Opening or closing the panel and switching its wording are presentation choices, as FR-EXPLORER-ADDRESSING defines. On a wide viewport the panel MUST sit beside the view, which MUST use the remaining width. On a viewport too narrow for both, the panel MAY overlay the view; on a phone it MUST take the full width. Closing the panel from inside it MUST return keyboard focus to the control that opens it.

The panel is an accelerator over the Reader, never the only route: everything it presents MUST also be reachable with the panel closed.

## Rationale

A reader exploring a map asks what one artifact says and then what the next one says. When choosing an artifact also changes the view, each answer costs the reader their place on the map. A panel that follows the selection separates the two decisions: which artifact to read, and which view to read it from.

The panel decides where the selected artifact is read; the business lens decides in which words. Keeping them as separate requirements lets one panel serve a business reader and a Product Engineer without a second surface.

The panel follows the selection and ignores hovering because a surface that changes as the pointer crosses the map cannot be read. The Reader keeps its place: it holds the artifact list and gives long authored text the width it needs.

## Acceptance Scenarios

- On the Overview, a reader opens the panel and selects three artifacts in turn. The Overview stays in place and the panel presents each one.
- The reader selects a structured behaviour. The panel shows its given, when and then, what it illustrates, the terms it uses and the use cases behind it.
- With the panel open, the reader moves from the Overview to the Focus view, the Columns view and the Artifacts surface. The same artifact stays selected and the panel stays open.
- The reader follows a related artifact named in the panel, then presses Back. The previous artifact is presented again, in the same view.
- The reader switches the panel to Model wording and copies the address. Opened elsewhere, it shows the same artifact, view and wording.
- The reader closes the panel with the keyboard. Focus returns to the control that opens it, and the view takes back the full width.
- On a phone the panel opens at full width and closes in one step to the view beneath it.
