---
id: FR-EXPLORER-READER
type: functional-requirement
title: Read one artifact at a time in the Product Explorer
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-RELATIONSHIPS
verification:
  - scenario: Exactly one artifact detail is active at a time and no other artifact's content is present in the document alongside it
  - scenario: Artifacts are reachable by kind through a searchable, filterable list, and every artifact in the model can be selected from it
  - scenario: The list groups artifacts by kind in groups the reader can open and close; the group holding the selected artifact is open, is marked as holding it by more than colour, and keeps the selected entry in view
  - scenario: The master area can be collapsed to a compact rail of the artifact kinds that still marks the selected artifact's kind, and is restored in one step
  - scenario: A selected artifact shows its title, ID, kind, status and remaining metadata, and its authored Markdown with the original heading hierarchy
  - scenario: Declared references and derived reverse references appear as separately labelled groups by relationship meaning, each naming the relationship type, the kind of artifact at the other end and its direction where direction matters
  - scenario: Every relationship group exposes its complete count and each direction states its total, groups large enough to overwhelm the reading start collapsed with that count, and nothing collapsed is silently omitted
  - scenario: Every related artifact appears with its title and stable identifier and can become the new focus in one step
  - scenario: Every identifier of an artifact the model contains, where it appears in the selected artifact's metadata or authored content, is a link that makes that artifact the new focus, and the authored text is otherwise displayed unchanged
  - scenario: The Reader offers the previous and next artifact of the current list in one step each, and states the selected artifact's position within its kind
  - scenario: With the side panel open beside the Reader, metadata and relationships are shown once, in the panel, and return to the detail when the panel closes
  - scenario: A related artifact that several entries of one relationship name is listed once with the number of times it is named
  - scenario: The reader's navigation context — how they arrived — remains visible and retraceable from the Reader
  - scenario: Every artifact and every relationship in the compiled model is reachable, including artifacts with no relationships
  - scenario: On a narrow viewport the list and the detail become separate navigable states rather than a compressed desktop layout
  - scenario: On a phone-width viewport a reference in the metadata is named by its kind and title without repeating its identifier, which stays in its accessible name and in the Reader once it is followed
  - scenario: On a phone-width viewport the previous, next and back-to-list controls stay within reach while the artifact is read, and a horizontal swipe on the artifact steps to the next or previous artifact exactly as those controls do, and a vertical scroll does not
  - scenario: Authored content containing HTML tags, script tags, quotes and brackets is displayed as text and never parsed as markup or executed, whether rendered from markup or from embedded data
  - scenario: Nothing in the page creates, edits, annotates, approves or persists anything
  - scenario: Relationship groups and their members appear in the same order for identical model content
  - scenario: A group small enough to read at a glance starts expanded
  - scenario: The Reader offers to copy the artifact's identifier and the address of the current view, and offers the whole list as the way back when no discovery is active
  - scenario: A link to a related artifact, from the relationships or from an identifier in the metadata or body, carries the active discovery to the target
  - scenario: Each kind heading of the list states the kind, its token and the number of artifacts it holds, and stays visible while its group is scrolled
---

## Requirement

The Product Explorer MUST present artifacts through the Artifact Reader: a master–detail arrangement with exactly one active artifact detail at any moment. The master area MUST let a reader reach any artifact in the model by kind, by search and by filter, and MUST show which artifact is currently selected in a way that persists while the reader works. It MUST group the artifacts by kind in groups the reader can open and close; the group holding the selected artifact MUST be open, MUST be marked as holding it by more than colour, and MUST keep the selected entry in view whenever the selection moves. Each group's heading MUST state its kind, the kind's token and the number of artifacts the group holds, and MUST stay visible while the group is scrolled. The reader MUST be able to collapse the master area to a compact rail of the artifact kinds, which still marks the selected artifact's kind and opens the master area on any kind in one step, and to restore it in one step, so the Reader and the projection can take the room. The selected artifact MUST dominate the detail: its title, stable identifier, kind, status and remaining declared metadata, and its authored Markdown rendered with the heading hierarchy the author wrote.

The detail MUST present the artifact's canonical relationships grouped by their actual meaning — the relationship type — in both directions, kept apart: the references the artifact's own frontmatter declares, and the derived reverse references computed from the rest of the model. Each group MUST name the relationship type and the kind of artifact at the other end, MUST distinguish incoming from outgoing where direction matters, and MUST expose its complete count; each direction MUST state its total. Groups and their members MUST appear in an order derived from the compiled graph alone, the same for identical model content. A group large enough to overwhelm the reading MUST start collapsed, showing that complete count, and MUST expand only when the reader asks: collapsed content is never silently omitted. A group small enough to read at a glance MUST start expanded, so that nothing is hidden without reason. Each entry MUST carry the related artifact's title and stable identifier, and any related artifact MUST be able to become the new focus in one step. Wherever the selected artifact's metadata or authored content names an artifact the model contains by its identifier, that identifier MUST be a link that makes the named artifact the new focus; the authored text around it MUST be displayed exactly as written, and an identifier the model does not contain MUST remain plain text. The Reader MUST offer the previous and the next artifact of the current list — the list as the active filters shape it — in one step each, and MUST state the selected artifact's position within its kind. No artifact's content other than the selected artifact's MAY be present in the active document.

While the side panel FR-EXPLORER-PANEL defines is open beside the Reader, the detail MAY leave the artifact's metadata and relationships to the panel, so that nothing is shown twice. The panel then carries them in the wording the reader chose, and its Model wording MUST meet every obligation this requirement states for them. With the panel closed, the detail MUST show them itself.

Where one relationship of the selected artifact names the same artifact several times, as the transitions of a domain lifecycle do, the group MUST list that artifact once with the number of times it is named, and the group's count MUST remain the number of relationships. A selected domain lifecycle MUST be presented as FR-EXPLORER-LIFECYCLE defines.

The reader's navigation context MUST survive reading: how they arrived — the discovery or the artifact they came from — remains visible and retraceable from the Reader, consistent with the addressing and history behaviour FR-EXPLORER-ADDRESSING defines. A link from the Reader to a related artifact, whether in the relationships or on an identifier in the metadata or body, MUST carry the active discovery to the target. Where no discovery is active, the Reader MUST offer the whole list as the way back. The Reader MUST offer to copy the artifact's identifier and the address of the current view. The model MUST be navigable as a graph through the Reader alone, without requiring any visual projection.

Every artifact and every relationship in the compiled model MUST be reachable through the page. Artifacts with no relationships MUST be reachable and readable, and MUST report the absence of relationships in both directions rather than appearing incomplete. Every artifact MUST display its status.

On viewports too narrow for a side-by-side arrangement, the master and detail MUST become distinct navigable states rather than a scaled-down desktop layout. On a viewport as narrow as a phone, the controls that step to the previous and next artifact and return to the list MUST stay within reach while the reader scrolls through the artifact, and a horizontal swipe across the artifact MUST step to the next or previous artifact exactly as those controls do, and a vertical scroll MUST NOT. A swipe is a shortcut, never the only route. On such a viewport a reference to another artifact in the selected artifact's metadata MAY be named by its kind and title alone, provided its identifier stays in its accessible name and is shown once the reader follows it.

Authored content MUST NOT be able to become executable or structural: content that reaches the page as rendered markup and content that reaches it as embedded data the page renders at open time MUST both be escaped or otherwise neutralized so that authored HTML, script or attribute sequences are displayed as the text the author wrote. The page MUST offer no capability to create, edit, annotate or approve anything, and MUST NOT persist anything a reader does outside the address of the current view.

On a page generated with evidence, the detail MAY add a Recorded test results section as FR-EXPLORER-RECORDED-RESULTS defines. The section MUST be kept apart from the artifact's authored content and its relationships, and MUST NOT appear on a page generated without evidence. On a page generated with citations, the detail MUST add the Citations section FR-EXPLORER-CITATIONS defines, kept apart in the same way.

## Rationale

The relationships are the methodology: a pile of rendered documents would communicate less than the repository already does, because the graph — who serves whom, what governs what, what derives from what — is where the product's coherence lives. But relationships only become legible relative to something selected, and a document containing every artifact's body has nothing selected. One active artifact is what makes "these are its incoming relationships" a meaningful statement rather than a section heading in a very long report.

Identifiers are how artifacts cite one another in prose as well as in frontmatter. An identifier the reader can see but not follow sends them back to search for something the page already knows; making every known identifier a link turns the authored text itself into part of the graph, without changing a character of it. Grouping the list by kind with the selected group open and marked keeps the reader's place visible in a long model, and a collapsible master area lets the reading surfaces take the room once the reader has found what they came for.

Keeping declared and derived references apart is the Product Explorer's core value: the authored files never state the reverse direction, and the reader must be able to tell which side authored the edge because that distinction tells them where to go to change it. Complete counts are what make the groups honest at scale — a heavily connected artifact is better served by "governed-by: 6 use cases" with the option to open it than by an unreadable spill, and the exact count is what keeps the collapsed state from hiding anything. Titles and identifiers together are what make an entry both recognizable to a person and quotable in a conversation.

The Reader carrying the whole graph as text is a deliberate load-bearing decision: it is what lets every visual projection be an accelerator rather than a gatekeeper, and what keeps the model navigable for every reader on every device. Navigation context surviving the read is what turns a lookup into an exploration — a reader who loses their place every time they open something will stop opening things.

Escaping is stated explicitly and on both channels because progressive disclosure changes the threat: when artifact bodies live in the file as data and become DOM at open time, the escaping that protects generated markup does not automatically protect the rendering path. Product definitions contain code fences, tag names and quoted examples as a matter of course; the Product Explorer travels outside the repository, so an authored string must never be able to act on its reader.

## Acceptance Scenarios

- A reader opens the Product Explorer, filters to a kind, selects one artifact and reads the same knowledge the authored file carries, with the author's section structure intact. Inspecting the document confirms no other artifact's body is present.
- From a use case, the reader sees its governing rules under the declared group and the requirements deriving from it under the derived group, each group counted, each entry showing title and identifier, and lands on either in one step — never needing to know which side authored the edge.
- The most connected artifact in the model is selected: its groups are counted rather than spilled, large groups start collapsed showing their complete counts, and expanding one changes nothing else silently.
- A reader follows a relationship into another kind: the list opens that kind's group, marks it as holding the selection, and scrolls the selected entry into view. The reader collapses the master area to its rail, sees the selected kind still marked, and restores it in one step.
- A use case whose body names `BR-CANONICAL` and whose metadata names its primary actor is selected: both identifiers are links that make their artifacts the focus, and the body text reads exactly as authored. A made-up identifier in the same body stays plain text.
- The reader steps to the next and previous artifact of a filtered list without returning to it, and the Reader states the position within the kind.
- The reader opens the side panel beside the Reader: the metadata and relationships move to the panel, the authored text stays, and closing the panel brings them back.
- A lifecycle whose seven transitions name the same actor lists that actor once, marked as named seven times, in a group whose count is seven.
- The reader selects an artifact with no relationships. Both groups state that there are none, and the artifact reads normally.
- The reader arrives at an artifact from an in-progress Catalog discovery, reads it, follows a relationship, and retraces: the context they came from is visible from the Reader and restored on return.
- The reader walks the master list through every kind and confirms each artifact in the model can be selected; each selected artifact's relationship groups together account for every edge the compiled graph records for it.
- The Product Explorer is opened at a viewport width of a common phone. The list and the artifact are usable as separate states; no horizontal scrolling is required to read either.
- An artifact body containing `<script>alert(1)</script>`, an unclosed `<div`, and an attribute fragment such as `" onload="x` is displayed verbatim as text. No script executes and no element is created from it, both on first render and after the reader navigates away and back.
- A draft artifact is visibly distinguishable from an active one, and no control on the page creates or changes anything. Reloading the page after exploring restores only what the address encodes.
