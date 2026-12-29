---
id: FR-EXPLORER-STATUS
type: functional-requirement
title: Show only the artifacts whose status the reader chose
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-CANONICAL
verification:
  - scenario: The page header carries one status filter, in the same place on every view, with one control per status present in the model and the count of its artifacts
  - scenario: When the address carries no choice, active and draft artifacts are shown and deprecated and retired ones are hidden
  - scenario: The control of a hidden status states how many artifacts it hides
  - scenario: Turning a status on or off changes every map, the Catalog and search together, and changes neither the active view nor the selected artifact
  - scenario: At least one status stays on
  - scenario: The Focus view states how many direct neighbours of the focus are hidden by status, when there are any
  - scenario: Search states how many further matches are hidden by status, when there are any
  - scenario: The Reader and the side panel show an artifact of any status with every relationship it has, whatever the filter
  - scenario: Counts shown on a filtered surface are counts of what it shows, and totals of the whole model are labelled as such
  - scenario: The address reproduces the choice, and changing it adds no history entry
  - scenario: A model whose artifacts all have one status offers no status filter and shows every artifact
---

## Requirement

On a model whose artifacts have two or more different statuses, the Product Explorer MUST offer one **status filter** in the page header, in the same place on every view. It MUST have one control for each status present in the model — active, draft, deprecated, retired — naming the status, stating the number of its artifacts, and showing whether they are shown or hidden. The control of a hidden status MUST say that its artifacts are hidden. The state of each control MUST be exposed to assistive technology and MUST NOT be conveyed by colour alone.

When the address carries no choice, active and draft artifacts MUST be shown, and deprecated and retired artifacts MUST be hidden. If that would leave nothing to show, every status MUST be shown. The reader MUST be able to turn each status on and off separately. The last status that is on MUST NOT be turned off.

The filter MUST apply to:

- the Overview map, the Columns view and the context map FR-EXPLORER-CONTEXT-MAP defines, which MUST draw and count only artifacts with a shown status and the relationships between them;
- the Focus view, which MUST draw only neighbours and background artifacts with a shown status, and MUST state how many direct neighbours of the focus are hidden by status when there are any. The focus itself is drawn whatever its status;
- the Catalog and search, which MUST list only artifacts with a shown status. When a query also matches artifacts with a hidden status, search MUST state how many;
- the counts of the Overview's summary line, where the page has one.

Where another requirement says that one of these surfaces draws, lists or counts every artifact, it means every artifact with a shown status.

The filter MUST NOT apply to the Reader or the side panel: each MUST present an artifact of any status, with every canonical relationship it has. An address or a link that names an artifact with a hidden status MUST open it. Totals that describe the whole model MUST NOT change with the filter, and MUST be labelled as totals of the model.

Changing the filter MUST NOT change the active view or the selected artifact. Artifacts that stay shown MUST keep their order relative to each other. An entry point that leads to the artifacts of one status MUST open the Catalog with only that status shown.

## Rationale

Status is recorded on every artifact, so filtering by it adds no claim. What a deprecated artifact says no longer holds for new work, and drawing it like the rest invites a reader to take it as current. Hiding it by default gives most readers the product they came for. Stating the number hidden keeps the page complete in the sense that matters: the reader knows that there is more and how to see it.

One filter for the whole page follows from one selection for the whole page. A reader who has chosen to look at drafts would otherwise make the same choice again on each view.

The Reader ignores the filter because it holds the promise that every relationship can be read. A relationship that disappeared there because of a choice made on a map would make the text incomplete without warning.

## Acceptance Scenarios

- A model with active, draft and deprecated artifacts is opened without an address. The deprecated ones are absent from every map, the Catalog and search, and the filter states how many are hidden. The reader turns them on and they appear everywhere.
- The reader turns active off. The Overview, the Focus view, the Columns view, the Catalog and search show drafts only. The control of the last status that is on cannot be turned off.
- The reader focuses an active use case that has one deprecated neighbour. The Focus view leaves it out and states that one neighbour is hidden. The Reader lists it with the other relationships.
- The reader searches for a word that appears mostly in deprecated artifacts. Search shows the matches with a shown status and states how many more are hidden by status.
- A link to a deprecated artifact opens it in the Reader, and the filter stays as it was.
- The reader copies the address while only drafts are shown. Opened elsewhere, it shows only drafts.
- A model in which every artifact is active is opened. No status filter appears.
- The reader does all of this with the keyboard alone and, with colour removed, still tells shown statuses from hidden ones.
