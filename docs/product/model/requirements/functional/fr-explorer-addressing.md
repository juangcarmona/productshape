---
id: FR-EXPLORER-ADDRESSING
type: functional-requirement
title: Hold one selected artifact and address every view
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-IDENTITY
verification:
  - scenario: The Catalog, the Artifact Reader, the Overview map, the Focus view, the Columns view and every other surface converge on the same single selected artifact
  - scenario: Exactly one navigation mechanism owns state transitions, and the address always reflects the state the page is in
  - scenario: The address encodes the active surface, the selected artifact, the statuses shown when they differ from the default, the Catalog's query-and-filter state when active, the Focus view's explicit disclosure state, and the presentation choices the reader made
  - scenario: Opening the context map adds one history entry, its address reopens it with the same selected artifact, and Back returns to the Overview
  - scenario: Changing the status filter updates the address in place without adding a history entry, and the choice follows the reader from view to view
  - scenario: An address that carries the Catalog's earlier status filter opens with only that status shown
  - scenario: Panning and zooming a map change no address and no history; reopening an address draws its map at its opening position
  - scenario: Changing a presentation choice — the appearance, collapsing the master area, opening or closing the side panel, or switching its wording — updates the address in place without adding a history entry, and changes no selection
  - scenario: Opening the page at an address naming an artifact opens on that artifact, from file:// and from static hosting alike
  - scenario: Browser Back and Forward restore previously visited surfaces, selections and exploration states, preserving the reader's navigation context
  - scenario: An address naming an artifact the Product Explorer does not contain produces an explicit, useful state naming the unresolved identifier
  - scenario: A legacy bare-identifier fragment resolves to that artifact permanently, and is normalized to the current route in place without adding a history entry
  - scenario: Pressing Back immediately after opening a legacy fragment leaves the Product Explorer rather than returning to the un-normalized address
  - scenario: No exploration state is persisted anywhere other than the address of the current view
  - scenario: Presentation choices survive navigation between artifacts and views, and the address of every view carries the selected artifact
  - scenario: An address an earlier Product Explorer produced for a focused graph projection opens the Focus view on that artifact, and its other projection addresses open the Overview, each normalized in place
---

## Requirement

The Product Explorer MUST hold exactly one selected artifact at a time, shared by every part of the page. Selecting an artifact from the Catalog, from a search result, from a declared or derived relationship link, from the Artifact Reader, or from any map view — the Overview map, the Focus view or the Columns view — MUST update that same selection, and every surface displaying the artifact MUST reflect that it is selected. Every surface shares one coherent selection state; no surface holds a selection of its own.

Exactly one navigation mechanism MUST own state transitions. No part of the page may change the selected artifact or the active surface without that mechanism, and the page's address MUST always reflect the state the page is in.

The addressable state MUST represent at least: the active surface, whether the context map FR-EXPLORER-CONTEXT-MAP defines is open on the Overview, the selected artifact's identifier, the statuses the filter FR-EXPLORER-STATUS defines shows when they differ from its default, the Catalog's query-and-filter state when one is active, including the citation filter FR-EXPLORER-CITATIONS defines, the Focus view's explicit disclosure state, and the presentation choices the reader made — the appearance they chose, whether the master area is collapsed, and whether the side panel FR-EXPLORER-PANEL defines is open and in which wording, and, on a page generated with evidence, whether the coverage overlay FR-EXPLORER-RECORDED-RESULTS defines is on, and, on a page generated with citations, whether the citations overlay FR-EXPLORER-CITATIONS defines is on. The pan and zoom of a map are not addressable state: moving the camera MUST NOT change the address or add history, and opening an address MUST draw its map at the opening size and position FR-EXPLORER-PROJECTIONS defines, with the selected artifact in view. A presentation choice is not navigation: changing one MUST update the address in place, replacing the current history entry, and MUST NOT change the selected artifact or the active surface. Presentation choices MUST survive navigation between artifacts and surfaces, and the address of every surface MUST carry the selected artifact. An address carrying no presentation choice MUST open with the defaults: the environment's preferred appearance, the master area open, the side panel closed and every overlay off. An address that turned the business lens on before the side panel existed MUST open the panel in its Business wording. Addressing MUST use the URL fragment, so that it works identically when the file is opened directly from local disk over `file://` and when it is served from ordinary static hosting, with no server-side routing and no request at navigation time.

Opening or leaving the context map is navigation, not a presentation choice: it MUST add a history entry. An address with the context map open MUST open on it, except on a model that offers none, where it MUST open the Overview. The list of relationships opened from a number on the context map is not addressable state.

Changing the status filter MUST update the address in place, replacing the current history entry. The choice MUST be carried by the address of every view. An address that carries the status filter an earlier Product Explorer offered in the Catalog MUST open with only that status shown.

Opening the page at an address naming an artifact MUST open on that artifact. Browser Back and Forward MUST restore previously visited surfaces, selections and exploration states, so that a reader's navigation context — where they came from and what discovery was in progress — survives moving focus to a related artifact and returning. An address naming an artifact the Product Explorer does not contain MUST produce an explicit state that names the identifier it could not resolve and offers a way to continue exploring — never an empty page, a silent redirect, or an error the reader cannot act on.

Legacy fragments in the form earlier Product Explorer pages produced — a bare artifact identifier, such as `#FR-EXPLORER-READER` — MUST resolve to that artifact. This inbound compatibility is permanent: it MUST NOT be treated as transitional and MUST NOT be withdrawn. On resolving a legacy fragment, the page MUST normalize the address to the current route in place — replacing the current history entry rather than adding one — so pressing Back immediately after arriving leaves the Product Explorer.

Addresses that earlier Product Explorer pages produced for their graph projections MUST resolve too: the address of a focused projection opens the Focus view on that artifact, and the other projection addresses open the Overview, each normalized to the current route in place.

No exploration state MAY be persisted anywhere other than the address of the current view: the page MUST NOT write to browser storage, cookies or any other durable store.

## Rationale

One selected artifact shared by every surface is what turns many surfaces into one instrument. Without it, the Catalog, the Reader and each map hold a private idea of "current", and nothing the reader does accumulates. With it, moving between finding, reading and traversing is one continuous exploration.

Requiring one mechanism to own transitions is a correctness requirement rather than an architectural preference: when two mechanisms can change what is displayed, the address and the display drift apart, and the first symptom is a Back button that returns to the wrong place — a failure a reader experiences as the page losing their work. Addressing the Catalog's query state and the Focus view's disclosure state extends the same reasoning to discovery: a result set two people cannot share is a result set they cannot discuss.

The fragment is the only addressing mechanism that satisfies the product's constraints: it survives `file://`, needs no hosting configuration, and never issues a request. Honouring bare-identifier fragments permanently protects links living in places the product cannot see or migrate; artifact identifiers are immutable by rule, which is what makes a permanent guarantee cheap. Presentation choices travel with the address for the same reason discovery does: the only alternative that survives a reload is storage, which the Product Explorer refuses. Treating them as in-place replacements keeps Back and Forward about where the reader has been, not about how the page looked.

The camera is deliberately left out: where a reader has dragged a map to is a gesture, not a place, and an address that remembered it would reopen differently on every screen size.

Refusing durable storage keeps the Product Explorer honest about being read-only: all reader state is visible, shareable and disposable, in the address and nowhere else.

## Acceptance Scenarios

- The reader selects an artifact in the Catalog, another through search, follows a relationship in the Reader, and refocuses the Focus view. At every step exactly one artifact is selected, every surface agrees, and the address changes to match.
- The reader copies the address mid-exploration — a query and filters active, an artifact selected — and opens it in a new window from local disk with networking disabled: the same state appears. The same address served from static hosting resolves identically.
- The reader follows three relationships and presses Back three times, returning through the same artifacts in reverse order with their contexts intact; Forward retraces them.
- An address naming an unknown identifier produces a state that names it and offers the overview or all artifacts as ways forward.
- A legacy fragment such as `#FR-EXPLORER-READER` resolves to its artifact and normalizes in place; Back immediately afterwards leaves the Product Explorer.
- The reader switches to the dark appearance and collapses the master area: the address changes in place, Back still returns to the previous artifact, and the copied address reopens elsewhere dark and collapsed.
- The reader opens the side panel and switches its wording: the address changes in place, Back returns to the previously selected artifact, and the copied address reopens with the panel in the same wording.
- The reader opens the context map, selects a context and copies the address. Opened elsewhere it shows the context map with that context selected.
- After exploring, browser storage and cookies are inspected: the Product Explorer has written nothing.
