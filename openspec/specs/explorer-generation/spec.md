<!-- pdac-scope: cited -->

## Purpose

Specify the generation of the Product Explorer: a static, self-contained, read-only HTML page projecting the whole product model for people without the repository, produced by `prodshape graph --format html` — self-containment, determinism, revision stamping, honest diagnostics, and readable by-kind rendering with status badges.

## Requirements

### Requirement: HTML is an output format of the graph command

The system SHALL generate a Product Explorer when the graph command is invoked with the HTML format (`prodshape graph --format html`). Generation SHALL produce exactly one self-contained HTML file, `explorer.html`, under the generated-output area and SHALL report the output path. Generation SHALL remove a `snapshot.html` that an earlier release left there. Generation SHALL never modify any authored file.

{pdac:cite id="FR-EXPLORER-PAGE" digest="sha256:88bfbfe30c6bc6ea6b06d1c98c6245aab46ed0ff425509fb9d51c8519cf5a56e"}

{pdac:cite id="UC-EXPLORER-GENERATE" digest="sha256:692203743201c59d57bde454316acf602647ab21a17fe3abe1c9458972da2d2c"}

#### Scenario: A file left by an earlier release is removed

- **WHEN** the generated-output area holds a `snapshot.html` written by an earlier release and the Product Explorer is generated
- **THEN** `explorer.html` is written and `snapshot.html` no longer exists

#### Scenario: Engineer generates a Product Explorer

- **WHEN** an engineer runs `prodshape graph --format html` in a repository with a valid product model
- **THEN** exactly one HTML file is written under the generated-output area and its path is reported

#### Scenario: Generation is read-only towards the model

- **WHEN** a Product Explorer is generated
- **THEN** no file under the product model directory is created, modified or deleted

### Requirement: The Product Explorer is one self-contained file

The generated page SHALL function completely when opened from local disk with no server and no network access: no external scripts, styles, fonts, images or data are referenced. All CSS and any data the page needs SHALL be embedded in the single file.

{pdac:cite id="FR-EXPLORER-PAGE" digest="sha256:88bfbfe30c6bc6ea6b06d1c98c6245aab46ed0ff425509fb9d51c8519cf5a56e"}

{pdac:cite id="CON-NO-WEB-UI" digest="sha256:904f71b5e64c97a1e0fe5d813a288a7abd417180a6a231c5b0c323f534c274fc"}

#### Scenario: Offline open from local disk

- **WHEN** the generated file is opened in a browser from `file://` with networking disabled
- **THEN** every capability of the page works and no network request is attempted

#### Scenario: No external references in the output

- **WHEN** the generated HTML is inspected
- **THEN** it contains no `http(s)://` resource references required for rendering

### Requirement: Every artifact is rendered, organized by kind, with a status badge

The single generated file SHALL contain every product artifact — its frontmatter, its authored body and its status — completely, so nothing a reader can reach is missing and nothing is fetched later. The page SHALL render **exactly one** artifact detail at a time: when an artifact is selected, its title, ID, kind, status and remaining metadata are shown together with its authored Markdown rendered with the original heading hierarchy, and no other artifact's content SHALL be present in the document alongside it. Artifacts SHALL be reachable by kind through a list grouped by kind that can be narrowed by filters, and every artifact of the model SHALL be selectable from it. Each artifact's status SHALL be displayed. On viewports too narrow for a side-by-side arrangement, the list and the detail SHALL become distinct navigable states rather than a scaled-down desktop layout.

Completeness is a property of the file, not of the display: all artifacts are embedded, and none but the selected one is rendered.

<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:df0a45be55560dfbd9da9f450f793b0b7ea43e5ca42e5c655e57a16ef2309f88" -->

#### Scenario: Browse by kind and select one artifact

- **WHEN** a reader opens the Product Explorer, narrows the list to a kind and selects one artifact
- **THEN** that artifact's metadata and authored body are rendered with the author's heading structure, and inspecting the document confirms no other artifact's body is present

#### Scenario: Every artifact remains reachable

- **WHEN** a reader walks the list across every kind, opening each kind's group
- **THEN** each artifact of the model can be selected, and the file contains every artifact's content whether or not it has been displayed

#### Scenario: Status is visible

- **WHEN** a reader views any artifact
- **THEN** the artifact's status is displayed visibly, and a draft artifact is distinguishable from an active one

#### Scenario: Narrow viewport separates list and detail

- **WHEN** the page is opened at a viewport width too narrow for a side-by-side arrangement
- **THEN** the list and the artifact detail are usable as separate navigable states with no horizontal page scrolling

### Requirement: The source revision is stamped on the page

The page SHALL display the source revision of the model it was generated from, placed where a reader finds it without searching.

#### Scenario: Reader checks currency

- **WHEN** a reader opens the Product Explorer
- **THEN** the model's source revision is visible on the page without scrolling into artifact content

### Requirement: Generation is deterministic

Identical model content SHALL yield a byte-identical HTML file across runs and platforms. Output SHALL NOT embed timestamps, random values, or environment-dependent content; artifact ordering SHALL be stable; line endings SHALL be normalized.

{pdac:cite id="QR-DETERMINISM" digest="sha256:96900884875f14787927c8bc1d20f1c1e083171167609ec1b754dfb097610409"}

#### Scenario: Double generation is byte-identical

- **WHEN** the Product Explorer is generated twice from the same commit
- **THEN** the two files are byte-identical

#### Scenario: Cross-platform stability

- **WHEN** the Product Explorer is generated from the same content on different platforms
- **THEN** the files are byte-identical

### Requirement: Generation reports honest diagnostics

When artifacts cannot be parsed, generation SHALL report diagnostics naming each affected file and SHALL NOT emit a Product Explorer that silently omits part of the model.

#### Scenario: Unparseable artifact blocks silent omission

- **WHEN** one artifact file is unparseable and generation is attempted
- **THEN** a diagnostic names the file and no Product Explorer lacking the artifact is emitted silently

### Requirement: The page is read-only

The page SHALL offer no capability to create, edit, annotate or approve anything: no forms, no editable fields, no controls that mutate state beyond client-side presentation. The page SHALL NOT persist anything outside the address of the current view: no browser storage, no cookies, no session, no durable store of any kind. Accepting a filter selection or a selected artifact is presentation state, not input that becomes product knowledge.

{pdac:cite id="CON-NO-WEB-UI" digest="sha256:904f71b5e64c97a1e0fe5d813a288a7abd417180a6a231c5b0c323f534c274fc"}

#### Scenario: No mutating controls

- **WHEN** the generated page is inspected and exercised
- **THEN** nothing on it accepts input that creates, edits or approves product knowledge

#### Scenario: Nothing is persisted

- **WHEN** a reader explores the page and browser storage and cookies are then inspected
- **THEN** the Product Explorer has written nothing, and reloading restores only what the address encodes

### Requirement: Relationships are navigable in both directions

On an artifact's rendered view, every reference to another artifact SHALL be a link that navigates to the referenced artifact — both the relationships the artifact's frontmatter declares (outgoing) and the derived reverse views computed from the rest of the model (incoming, "referenced by"). The reader SHALL NOT need to know which side authored the edge.

{pdac:cite id="BR-RELATIONSHIPS" digest="sha256:948608d2a917204d7aab5042dcfe4a4731b805163d54d546a6d1ee38c6954102"}

#### Scenario: Outgoing reference is a link

- **WHEN** a reader views a use case that declares a governing business rule
- **THEN** the rule's mention is a link that navigates to the rule's rendered view

#### Scenario: Derived incoming reference is a link

- **WHEN** a reader views a use case from which a functional requirement derives
- **THEN** the requirement appears in a "referenced by" view as a link, although no authored file states that edge on the use case

### Requirement: Three map views over the whole model

The page SHALL provide the kind-level aggregate, exactly three map views — the Overview map, the Focus view and the Columns view — and, on a model with two or more bounded contexts, the context map, and no other graph projection. Every map SHALL draw only the artifacts whose status the status filter shows, in the relative order the whole model gives them. Use cases and domain terms SHALL be grouped, in the Overview map and the Columns view, by the one bounded context the model records for each (`bounded-context` and `defined-in` respectively); an artifact recording none or more than one SHALL be drawn in a group labelled as having no single context, sorted after the others. Within a kind or group, artifacts SHALL be ordered by a fixed number of neighbour-position sweeps over the compiled graph, ties broken by identifier, so the layout uses no clock and no randomness.

Every map SHALL be pannable by dragging and zoomable by pinch and by wheel with Ctrl or Cmd held. A wheel without that key SHALL never zoom: it scrolls the page past the Overview map and pans the Focus and Columns views. On a desktop viewport the Overview map SHALL open fitted to the width with its labels at full size, and the other maps SHALL open at a legible size rather than shrunk until the whole drawing fits. Every map SHALL also offer zoom-in, zoom-out and fit controls and the `+`, `-` and `0` keys; arrow keys SHALL move between drawn artifacts, or pan when the map itself has focus. Each map SHALL expose one tab stop: the selected artifact when drawn, otherwise the first one drawn. Hovering or keyboard-focusing an artifact SHALL light it, its direct neighbours and their lines with a neon glow tuned per appearance, dim everything else, and show a summary card, without changing the address or the selection. Clicking or pressing Enter on an artifact SHALL select it in the view the reader is in, on every map; doing so on the artifact already selected SHALL open the side panel on it. Double-click or `f` SHALL open the Focus view on it. On the Overview map and the Columns view, clicking empty space or pressing Escape SHALL clear the selection. The camera SHALL NOT be part of the address.

<!-- pdac:cite id="FR-EXPLORER-PROJECTIONS" digest="sha256:0067542d271e2b8dfc7490bf409cff6540c58354bb0a1530a7b2e5a2ab491e9f" -->
<!-- pdac:cite id="TERM-PRODUCT-EXPLORER" digest="sha256:c23268a212f49a1772f5cf2739c119a4030f382206ebf5dc949aee48a8d9d45b" -->
<!-- pdac:cite id="QR-ACCESSIBILITY" digest="sha256:70d2e408d81bf54c938dff3da9f45fd0b7629ed926aeb82a3f2166490a462188" -->

#### Scenario: Exactly the aggregate and three maps

- **WHEN** the generated page is inspected and every control exercised
- **THEN** the kind-level aggregate, the Overview map, the Focus view and the Columns view exist, the context map exists on a model with two or more bounded contexts, and no other projection does

#### Scenario: Context grouping degrades rather than drops

- **WHEN** a use case records no bounded context
- **THEN** it is drawn in a group labelled as having no single context, after the grouped ones

#### Scenario: Attention lights a neighbourhood without navigating

- **WHEN** the reader hovers or tabs onto an artifact on any map
- **THEN** that artifact and exactly its direct neighbours are lit, the rest dimmed, and the address and selection are unchanged

#### Scenario: Layout is deterministic

- **WHEN** a map is drawn twice from the same file, once with the clock and `Math.random` made unavailable
- **THEN** both drawings are identical

#### Scenario: Choosing an artifact keeps the view

- **WHEN** the reader clicks an artifact on the Overview map, the Focus view or the Columns view, and then clicks it again
- **THEN** the first click selects it with the active view unchanged, and the second opens the side panel on it

#### Scenario: A plain wheel never zooms

- **WHEN** the reader turns the wheel over the Overview map without a modifier key, and then with Ctrl held
- **THEN** the first leaves the map as it was so the page scrolls, and the second zooms the map

#### Scenario: Pan and zoom by every means

- **WHEN** the reader drags, wheels with Ctrl held, uses the zoom controls and the `+`, `-`, `0` and arrow keys
- **THEN** the map pans and zooms accordingly and the address never changes

### Requirement: One status filter decides which artifacts are shown

On a model whose artifacts have two or more statuses, the page header SHALL carry one status filter: a control per status present, in the order active, draft, deprecated, retired, each stating its count and, when off, that its artifacts are hidden. Without a choice in the address, active and draft SHALL be shown and deprecated and retired hidden; where neither active nor draft is present, every status SHALL be shown. The last status shown SHALL NOT be turned off.

The filter SHALL apply to every map, the catalog, search, the counts of the summary line, the overlay marks and the context map. It SHALL NOT apply to the Reader or the side panel. The Focus view SHALL state how many direct neighbours it leaves out, and search how many further matches. The choice SHALL be carried in the address (`t`, the statuses shown, absent for the default), SHALL replace the history entry, and SHALL follow the reader from view to view. An address or entry point that names one status (`s`) SHALL show that status alone.

<!-- pdac:cite id="FR-EXPLORER-STATUS" digest="sha256:92802af713941e4c83a3ddbe6fcc0590a009f1bbad5d185194567153e71fee5c" -->

#### Scenario: Deprecated artifacts start hidden and counted

- **WHEN** a model with active, draft and deprecated artifacts opens without an address
- **THEN** no map, list or search result holds a deprecated artifact, and the filter states how many are hidden

#### Scenario: One choice for every view

- **WHEN** the reader turns active off and moves through the Overview, Columns and Artifacts views
- **THEN** each shows the drafts alone, the address carries `t=draft`, and no history entry was added by the change

#### Scenario: What is hidden is stated

- **WHEN** the focus has a deprecated neighbour, or a query matches a deprecated artifact
- **THEN** the Focus view and search each state the number hidden by status, and the Reader still lists the relationship

### Requirement: The context map shows how the bounded contexts are related

On a model with two or more bounded contexts, the heading of the Bounded Contexts tile SHALL carry a Context map button with a map icon. It SHALL open the context map in place of the Overview (`v=c` in the address), as one history entry. Browser Back, Escape and a visible control SHALL return to the Overview at the position the reader left, with keyboard focus on the button.

The map SHALL draw one box per shown bounded context with its identifier, its title and the count, per kind, of shown artifacts that hold a relationship to it. A line SHALL join two contexts when at least one relationship links them: one of its artifacts names the first context and not the second, the other the second and not the first. Each line SHALL carry that number as a control that lists the relationships with their type and direction, without moving any context. On a page generated with evidence or citations, each box SHALL carry a bar of its verification entries or covered artifacts by state, with every count as text.

Hovering or focusing a context SHALL light it with the contexts it is joined to; clicking SHALL select it, clicking it again SHALL open the side panel, and double-click SHALL open the Focus view on it. Every line SHALL have the same weight. Placement SHALL depend only on the compiled graph and the viewport. On a phone the contexts SHALL be stacked, with the lists of relationships in place of the lines.

<!-- pdac:cite id="FR-EXPLORER-CONTEXT-MAP" digest="sha256:95f9a88a991d828e0d25a3804cde8c7a9b3d7ce2f0fac405756b995d8b7f8b95" -->

#### Scenario: In and back

- **WHEN** the reader opens the context map and leaves it with Back, Escape or the control
- **THEN** the Overview is where they left it, with the same artifact selected

#### Scenario: Counts and lines are faithful

- **WHEN** the map is compared with the compiled graph
- **THEN** each count is the number of shown artifacts naming the context, each number the relationships that link its two contexts, and an artifact naming both contexts is counted in each and links neither

#### Scenario: A number opens its relationships

- **WHEN** the reader chooses the number on a line
- **THEN** as many relationships are listed, every context keeps its place, and Escape closes the list before the map

#### Scenario: Fewer than two contexts

- **WHEN** the model records one bounded context or none
- **THEN** there is no button and no context map, and an address asking for it opens the Overview

### Requirement: The Overview map shows every artifact by kind

The orientation view SHALL draw the Overview map from the embedded data at open: one tile per artifact kind present, in the Columns order, headed by the kind's token, name and exact count, holding every artifact of that kind whose status is shown as a chip carrying its identifier, with use cases and domain terms grouped under their bounded context's title. Tiles SHALL flow into rows of a width derived from their total area alone. The map SHALL draw no relationship line until the reader attends to an artifact, and then only that artifact's lines. On a page generated with evidence or citations, the overlay switches of the Focus and Columns views SHALL also stand on the summary line and mark the chips as they mark those views' boxes, changing no position, size or order.

<!-- pdac:cite id="FR-EXPLORER-ORIENTATION" digest="sha256:afb642e57dbd421d364030519c1767e441ea58c82e4617b385f8ce7e8f427a82" -->
<!-- pdac:cite id="FR-EXPLORER-PROJECTIONS" digest="sha256:0067542d271e2b8dfc7490bf409cff6540c58354bb0a1530a7b2e5a2ab491e9f" -->

#### Scenario: Every artifact is a chip

- **WHEN** the Product Explorer opens
- **THEN** the Overview map holds one chip per artifact whose status is shown, in its kind's tile, and no relationship line

#### Scenario: An overlay marks the chips

- **WHEN** the reader turns Coverage or Citations on from the Overview
- **THEN** each chip carries the mark its box carries in the Columns view, and nothing on the map moves

#### Scenario: Choosing a chip selects it in place

- **WHEN** the reader clicks a chip or presses Enter on it
- **THEN** that artifact is selected, the Overview stays the active view, and a double-click opens the Focus view on it

### Requirement: The Focus view centres the selection among its neighbours

The Focus view SHALL draw the selected artifact at the centre and each direct neighbour as a box naming its kind, identifier, title, the relationship types joining it to the focus with their direction as text (`governed-by →`, `← derived-from`), and the count of its other neighbours. Neighbours SHALL be grouped by kind under a collapsible heading stating the exact count; kinds before the focus's kind in the Columns order SHALL sit on the left and the focus's kind and later kinds on the right. A group of more than twelve SHALL start collapsed; the kinds whose disclosure the reader flipped SHALL be carried in the address (`x`), replacing the history entry. Neighbours whose status is hidden SHALL NOT be drawn, and their number SHALL be stated. Every other shown artifact SHALL be drawn as a faded, selectable background mark placed by a seeded shuffle of a ring of slots. Choosing a neighbour or mark SHALL refocus; the focus SHALL take keyboard focus; a breadcrumb SHALL list the artifacts focused in this visit. Enter on the centre SHALL open the side panel on it, the panel SHALL offer a route to the Reader, and the Reader SHALL offer a Focus action. Routes earlier Product Explorer pages produced for a focused projection (`#/graph/focus/ID`) SHALL resolve to the Focus view in place.

<!-- pdac:cite id="FR-EXPLORER-TOPOLOGY" digest="sha256:6207eb60d7a239a33245675f736d0344b709ffe936c801a5881d0be5342f7847" -->
<!-- pdac:cite id="TERM-FOCUSED-TOPOLOGY" digest="sha256:d897b290de2106f0d388c73aec2f12155e9e126dd53198f835eab6f155d69d1f" -->

#### Scenario: Neighbours grouped by kind on fixed sides

- **WHEN** the reader focuses a use case
- **THEN** its actors and journeys sit left of it and its context, rules, terms, requirements and constraints right of it, each group headed by its exact count

#### Scenario: Dense groups collapse, disclosure is addressed in place

- **WHEN** an artifact with thirteen neighbours of one kind is focused and the reader expands that group
- **THEN** the group starts collapsed with its count, expanding it adds `x=<kind>` to the address without a new history entry, and the address reopens it expanded

#### Scenario: Refocus and retrace

- **WHEN** the reader chooses a neighbour, then a background mark
- **THEN** each becomes the single centre in turn and the breadcrumb lists them

#### Scenario: Reader and Focus view are one step apart

- **WHEN** the reader chooses Focus in the Reader, and the Artifacts tab in the Focus view
- **THEN** each opens the other on the same artifact

### Requirement: The Columns view lays out every artifact by kind

The Columns view SHALL draw one column per kind present, in the order actors, journeys, use cases, bounded contexts, business rules, domain terms, domain lifecycles, functional requirements, quality requirements, constraints, structured behaviours, followed by any other kind; every artifact whose status is shown as a box and every relationship between two of them drawn, several from one artifact to the same other artifact sharing one line. Selecting an artifact SHALL keep it and its neighbourhood lit and, while the side panel is closed, show an interactive summary card.

<!-- pdac:cite id="FR-EXPLORER-PROJECTIONS" digest="sha256:0067542d271e2b8dfc7490bf409cff6540c58354bb0a1530a7b2e5a2ab491e9f" -->

#### Scenario: Columns and lines are complete

- **WHEN** the Columns view is opened
- **THEN** its columns follow the stated order for the kinds present, and it draws exactly one line per ordered pair of related artifacts

#### Scenario: Select, clear, focus

- **WHEN** the reader clicks an artifact, presses Escape, and double-clicks another
- **THEN** the first is selected and then cleared, and the other opens in the Focus view

### Requirement: One side panel presents the selected artifact beside any view

One header control, in the same place on every view, and the `l` key SHALL open and close one side panel, closed by default, with its expanded state exposed. While open it SHALL present the page's selected artifact, whichever surface selected it, and SHALL NOT change with hover or keyboard attention. With nothing selected it SHALL say so and state how to select.

The panel SHALL offer two wordings and state the active one: Business (`l=b`), and Model (`l=m`), which shows the identifier, the remaining declared metadata and the relationships by type, declared and derived apart, each group with its complete count. Both SHALL show title, kind and status. On a map view the panel SHALL let the reader open the full authored content in it. Every related artifact it names SHALL be a link that selects it in the same view, and it SHALL offer the Focus view and the Reader in one step, except the view the reader is in.

Opening, closing and switching wording SHALL update the address in place. On a wide viewport the panel SHALL sit beside the view, which takes the remaining width; on a narrow one it MAY overlay the view, and on a phone it SHALL take the full width. Closing it from inside SHALL return focus to the control that opens it. Everything it presents SHALL also be reachable with the panel closed.

<!-- pdac:cite id="FR-EXPLORER-PANEL" digest="sha256:92a12cd442120a09a4d778953fd5a04b11295b452e51ba6eef967540923173f4" -->
<!-- pdac:cite id="QR-ACCESSIBILITY" digest="sha256:70d2e408d81bf54c938dff3da9f45fd0b7629ed926aeb82a3f2166490a462188" -->

#### Scenario: The panel follows the selection and the view stays

- **WHEN** the panel is open and the reader selects artifacts in turn on each map view
- **THEN** the panel presents each one, the active view never changes, and hovering another artifact leaves the panel as it was

#### Scenario: A related artifact is one step away in the same view

- **WHEN** the reader follows an artifact named in the panel
- **THEN** it becomes the selected artifact in the same view, and Back restores the previous one

#### Scenario: Wording is a presentation choice

- **WHEN** the reader switches from Business to Model wording
- **THEN** the address changes from `l=b` to `l=m` without a history entry, the selection and view are unchanged, and the identifier and typed relationships with counts are shown

#### Scenario: Nothing selected

- **WHEN** the panel is opened with no artifact selected
- **THEN** it states that nothing is selected and how to select an artifact

#### Scenario: Closing returns focus

- **WHEN** the reader closes the panel from inside it
- **THEN** keyboard focus is on the control that opens it and the view takes back the full width

### Requirement: The business lens presents the selected artifact in business language

The business lens SHALL be the Business wording of the side panel, carried in the address as `l=b`. It SHALL present a use case as: its Goal and Trigger sections quoted; its primary and supporting actors; the journeys it is a step of; each governing business rule with its Rule statement quoted; each structured behaviour illustrating one of those rules, illustrating the use case or verified by one of its requirements, with given, when and then; its functional requirements, quality requirements and constraints one line each; and the artifacts a change to it puts in question, from the same one-hop rule `prodshape impact` applies, grouped by kind. It SHALL name artifacts by title, show no identifier and no relationship type name, say so when a section has nothing, and make each named artifact the selected one in the same view.

Any other kind SHALL show title, plain kind, first statement, and every artifact it is related to in either direction, by title, under plain verbs. A structured behaviour SHALL also show its given, when and then, and the use cases behind it with the rule, constraint or requirement that connects each. With the lens on, the Focus view SHALL label relationships with plain verbs and name neighbours by title.

The lens SHALL call a structured behaviour an illustration, and SHALL NOT call it proof, an executed test or evidence of implementation. The Product Explorer embeds no Product Changes and no citation status, so the lens shows neither. The full authored content the reader opens in the panel is shown as written and is not part of the lens.

<!-- pdac:cite id="FR-EXPLORER-BUSINESS-LENS" digest="sha256:fb7efd2421e34fcc940d30e59fbf201cfd1a6a3eecf36899c406928c716a072d" -->

#### Scenario: A use case reads in business language

- **WHEN** the lens is on and a use case with goal, trigger, actors, journey, rule, behaviour, requirement, quality requirement and constraint is selected
- **THEN** the panel quotes the goal, trigger and rule statement, lists the others by title with given, when and then for the behaviour, states what a change puts in question, and shows no identifier or relationship type name

#### Scenario: A behaviour shows who it relates to

- **WHEN** the lens is on and a structured behaviour illustrating a business rule is selected
- **THEN** the panel shows its given, when and then, the rule it illustrates, and each use case that rule governs, naming the rule as the connection

#### Scenario: Off restores the engineering presentation

- **WHEN** the lens is turned off
- **THEN** the Focus view shows identifiers and relationship types again and the address changed in place

### Requirement: A domain lifecycle is drawn as a state diagram

Where a domain lifecycle is presented, in the Reader or in the side panel, the page SHALL draw it as a state diagram and list its transitions as text; with the panel open beside the Reader it SHALL be drawn once. The diagram SHALL show every authored state by title, a directed line from every origin of every transition to its destination, and a loop where a transition keeps its state. The initial and terminal states SHALL be marked by text as well as shape. Transitions sharing origin and destination MAY share one line while each stays identifiable. Lines between different pairs of states SHALL NOT run on top of one another.

Each transition SHALL carry a number, in authored order, joining its line to a list entry that states its title, origins, destination and trigger, and names as links the actors that initiate it, the rules that govern it, the use cases that realize it and the structured behaviours that declare covering it. A transition none covers SHALL say so as a plain fact, without warning, severity or completeness presentation. The list SHALL carry everything the diagram shows. Choosing a transition on the diagram SHALL open its entry.

State and transition identifiers are local: they MAY be shown as labels and SHALL NOT be artifacts, links or citation anchors. The states and transitions SHALL NOT be repeated as unstructured metadata. The layout SHALL be deterministic for the same lifecycle, viewport and wording, and SHALL NOT make the page scroll sideways on a phone.

<!-- pdac:cite id="FR-EXPLORER-LIFECYCLE" digest="sha256:8316b5911fe05e05f18f5fcd417bf55a47841dd413601ab1f14bff9146442a3e" -->

#### Scenario: Every origin has its line

- **WHEN** a lifecycle has a transition with two origins and another that keeps its state
- **THEN** the first is drawn from each origin under one number and the second as a loop

#### Scenario: The list carries the whole lifecycle

- **WHEN** a reader who does not see the diagram reads the transition list
- **THEN** every transition states its origins, destination and trigger as text, with its actors, rules, use cases and covering behaviours as links

#### Scenario: Uncovered is a fact, not a defect

- **WHEN** no structured behaviour declares covering a transition
- **THEN** its entry says that no behaviour in the model covers it, styled as any other fact

#### Scenario: Diagram and entry are joined

- **WHEN** the reader activates a transition's number on the diagram
- **THEN** its entry opens and takes focus, and only that transition's lines are lit

### Requirement: Offline client-side search

The page SHALL provide search over artifact identifiers, titles, kinds and body content, working entirely client-side with no network access, from the same single self-contained file.

Search SHALL be an action available on every view: one visible control that is always present in the page header, and the keyboard shortcuts `/` and `Ctrl+K` (or `Cmd+K`), both stated on the page. Invoking it SHALL open a search dialog over the current view, with the query field focused, without changing the selected artifact or the active view. Dismissing the dialog — with Escape, by its close control, or by selecting outside it — SHALL return focus to where the reader was. The dialog SHALL offer the canonical narrowing the catalog supports — artifact kind, and bounded context where the model declares one — and SHALL rank results within the narrowing applied there. Results SHALL be artifacts whose status the status filter shows, and the dialog SHALL state how many further matches it hides, also when nothing else matches.

Results SHALL be ranked in this order of precedence: exact identifier match; identifier prefix match; exact or prefix title match; title substring match; body content match. A query equal to an artifact's identifier SHALL place that artifact first. Ordering SHALL be total, so identical queries against identical model content produce identical result order.

Each result SHALL identify its artifact by identifier, title and kind. Where a result was produced by a body match, it SHALL show a snippet of the matching content, escaped so authored content cannot become markup or executable.

If the page limits how many results it displays, it SHALL state how many matches exist in total, and SHALL NOT display a lower-ranked match in place of a higher-ranked one. Truncation SHALL never be silent.

Search SHALL be fully operable from the keyboard: invoking it, moving through results, selecting a result and clearing the query. Selecting a result SHALL make its artifact the page's single selected artifact and close the dialog. Clearing the query SHALL return the reader to browsing without discarding the artifact they had selected. A query matching no artifact SHALL produce an explicit no-results state that names the query rather than an empty list.

<!-- pdac:cite id="FR-EXPLORER-SEARCH" digest="sha256:58fc91da0d6fba7f86f937d6414f0df27a76512d949759a382409dda0d5a76b8" -->
<!-- pdac:cite id="QR-ACCESSIBILITY" digest="sha256:70d2e408d81bf54c938dff3da9f45fd0b7629ed926aeb82a3f2166490a462188" -->

#### Scenario: Search is one gesture from every view

- **WHEN** the reader, on the Overview, the catalog and the Reader in turn, activates the header search control and then presses `/` and `Ctrl+K`
- **THEN** each time the search dialog opens with the query field focused, and the selected artifact and the active view are unchanged

#### Scenario: Dismissal returns focus

- **WHEN** the dialog is dismissed with Escape
- **THEN** it closes and focus returns to the element that had it before the dialog opened

#### Scenario: Narrowing where the query is typed

- **WHEN** the reader narrows a query to one kind inside the dialog
- **THEN** only artifacts of that kind are ranked, in the order the unnarrowed ranking gives them

#### Scenario: An exact identifier lands first

- **WHEN** the reader types an artifact's identifier exactly
- **THEN** that artifact is the first result

#### Scenario: Identifiers outrank titles, and titles outrank bodies

- **WHEN** the reader types a string that matches some identifiers by prefix, some titles, and some bodies
- **THEN** the identifier-prefix matches appear above the title matches, which appear above the body-only matches

#### Scenario: Title matches are not crowded out by body matches

- **WHEN** the reader searches for a word that appears in many bodies and in several titles
- **THEN** the artifacts whose titles match appear above those matched only in their bodies

#### Scenario: Matching by kind

- **WHEN** the reader types the name of an artifact kind
- **THEN** artifacts of that kind are returned

#### Scenario: Body matches show a safe snippet

- **WHEN** a result was produced by a phrase inside an artifact's body, and that body also contains markup-like authored text
- **THEN** the result shows a snippet containing the phrase, and any markup-like text in it is displayed as text rather than parsed or executed

#### Scenario: Truncation is stated, never silent

- **WHEN** a query matches more artifacts than the page displays
- **THEN** the page states the total number of matches, and every result shown outranks every result omitted

#### Scenario: Search is operable by keyboard alone

- **WHEN** the reader invokes search, moves through the results, selects one and clears the query using only the keyboard
- **THEN** each step works, and the selected result becomes the page's single selected artifact

#### Scenario: Clearing keeps the selection

- **WHEN** the reader clears a query after having selected an artifact
- **THEN** browsing resumes and that artifact is still selected

#### Scenario: Nothing matches, said plainly

- **WHEN** a query matches no artifact
- **THEN** the page states that nothing matches and repeats the query it searched for

#### Scenario: Deterministic ordering

- **WHEN** the same query is run against two Product Explorer pages generated from identical model content
- **THEN** the results appear in identical order

### Requirement: Navigation additions preserve the generation contract

The embedded script and data serving navigation, visualization and search SHALL be part of the single self-contained file, SHALL reference no external resources, SHALL offer no capability to create, edit, annotate or approve anything, and SHALL preserve deterministic generation: identical model content still yields a byte-identical file.

#### Scenario: Still one deterministic self-contained file

- **WHEN** the Product Explorer is generated twice from identical model content
- **THEN** the two files are byte-identical, and the page functions fully from local disk with networking disabled

#### Scenario: Still read-only

- **WHEN** the page's interactive features are exercised
- **THEN** nothing creates, edits or approves product knowledge; interactivity is limited to presentation

### Requirement: The Product Explorer opens in an orientation view

The page SHALL open in an orientation view whose purpose is to convey the shape of the product, and which SHALL render no artifact's authored content except, in the side panel, that of an artifact the reader selected. The Overview map SHALL come first, with nothing between it and the header but the view's name and, on a page generated with evidence or citations, one line that counts verification entries and covered artifacts by state, each count an entry point into the catalog narrowed to it, together with the overlay switches and, on a line of its own, their legend; the totals and the read-only statement SHALL follow it. It SHALL expose the product's identity and the source revision, the total number of artifacts and of relationships, the number of artifacts of each kind present with an entry point into each kind, a plain-language statement that the page is a generated read-only projection that is never authoritative, the Overview map, and a kind-level aggregate of the relationships by relationship type.

The orientation view SHALL additionally present the kind-level aggregate as a grid of source kind against target kind, each cell stating the number of relationships in that combination and each non-empty cell an entry point into the catalog narrowed to the source kind. It SHALL offer derived entry points, each labelled by the fact it reports: each journey with the use cases its steps reference, in the recorded step order; each bounded context with the number of artifacts that reference it; and the artifacts holding the most relationships, ordered by that count with the count shown beside each, under a label that states the criterion.

The orientation view MAY report the artifacts that hold no relationships, stating the exact count and their identities as entry points. Where it does, it SHALL present this as derived topology only: no warning or error presentation, no severity, no scoring, no health or completeness indication, and no vocabulary such as "orphaned", "dangling", "unused" or "missing".

Everything displayed SHALL be derived from the compiled model, except the counts of recorded test results and of citations, which the view shows only when the page was generated with them and names as what they are. A derived ordering SHALL state its criterion where it is shown and SHALL NOT be worded as importance, priority or a recommended reading order. The orientation view SHALL NOT assert importance, centrality, health, completeness, quality, ownership, ranking, ordering or lifecycle progression that the model does not record. It SHALL describe only the artifact kinds the model actually contains.

<!-- pdac:cite id="FR-EXPLORER-ORIENTATION" digest="sha256:afb642e57dbd421d364030519c1767e441ea58c82e4617b385f8ce7e8f427a82" -->

#### Scenario: Oriented before reading anything

- **WHEN** a reader opens the Product Explorer for the first time
- **THEN** the product identity, source revision, artifact and relationship totals, the generated read-only statement and the Overview map are present, the map comes before the totals, and no artifact body is rendered

#### Scenario: Recorded results and citations are visible on opening

- **WHEN** a page generated with evidence and citations opens
- **THEN** one line above the Overview map counts entries and covered artifacts by state, each count opens its list, and a page generated with neither has no such line

#### Scenario: Counts match the compiled graph

- **WHEN** the orientation view's totals, per-kind counts and grid cells are compared with `prodshape graph` output for the same model
- **THEN** they match exactly, and each grid cell equals the sum of the aggregate rows for its two kinds

#### Scenario: Derived entry points state what they count

- **WHEN** the derived entry points are inspected
- **THEN** each journey lists its use cases in the recorded step order, each bounded context shows the exact number of artifacts referencing it, and the most-relationships entries each show their count under a label naming the criterion, with no word implying importance

#### Scenario: Unconnected artifacts reported neutrally

- **WHEN** the model contains artifacts with no relationships and the orientation view reports them
- **THEN** the exact count and their identities are shown as entry points, with no warning styling, no severity, no score and no vocabulary suggesting a defect

#### Scenario: No fabricated conclusions

- **WHEN** the orientation view is inspected for claims beyond identity, revision, counts, entry points, the projection statement, the map and the kind-level aggregate
- **THEN** no artifact is described as important, central, healthy, complete, owned, ranked or ordered by anything the model does not record

#### Scenario: Only the kinds present are described

- **WHEN** a Product Explorer is generated from a model containing only some artifact kinds
- **THEN** the orientation view describes those kinds and does not mention or zero-fill the others

### Requirement: Kind-level relationship aggregate

The page SHALL provide a kind-level aggregate projection: the model's artifacts and relationships grouped by artifact kind and relationship type, with exact counts, communicating composition and traceability without rendering individual artifacts. It SHALL display nothing absent from the compiled graph, SHALL imply no importance, health, ownership or ordering, and SHALL be arranged identically for identical model content.

{pdac:cite id="FR-EXPLORER-PROJECTIONS" digest="sha256:0067542d271e2b8dfc7490bf409cff6540c58354bb0a1530a7b2e5a2ab491e9f"}

#### Scenario: Composition and traceability without artifacts

- **WHEN** a reader opens the kind-level aggregate
- **THEN** which kinds relate to which, by relationship type, and how many relationships each combination holds are readable, with no individual artifact rendered

#### Scenario: Aggregate counts are faithful

- **WHEN** the aggregate is compared with the compiled graph
- **THEN** every combination and count corresponds to relationships the graph records, and none is invented

#### Scenario: Deterministic aggregate

- **WHEN** two Product Explorer pages are generated from identical model content on different platforms
- **THEN** the aggregate's arrangement is identical

### Requirement: One selected artifact addressed by the URL fragment

The page SHALL hold exactly one selected artifact at a time, shared by every part of the page, and exactly one navigation mechanism SHALL own state transitions. No part of the page may change the selected artifact or the active view without that mechanism, and the address SHALL always reflect the state the page is in. The addressable state SHALL represent at least the active view — Overview, Focus, Columns or Artifacts — whether the context map is open, the selected artifact's identifier, the statuses shown when they differ from the default, the Focus view's flipped disclosure, and the presentation choices the reader made — the chosen appearance, whether the master area is collapsed, and whether the side panel is open and in which wording — using the URL fragment so it behaves identically from `file://` and from ordinary static hosting, with no server-side routing and no request at navigation time.

Changing a presentation choice SHALL update the address in place, replacing the current history entry, and SHALL NOT change the selected artifact or the active view. An address carrying no presentation choice SHALL open with the environment's preferred appearance, the master area open and the side panel closed. Presentation choices SHALL survive navigation between artifacts and views. Every view tab SHALL carry the selection. The pan and zoom of a map SHALL NOT be addressed.

Opening the page at an address naming an artifact SHALL open on that artifact. Browser Back and Forward SHALL restore previously visited views and selections. An address naming an artifact the Product Explorer does not contain SHALL produce an explicit state naming the identifier it could not resolve and offering a way to continue exploring.

<!-- pdac:cite id="FR-EXPLORER-ADDRESSING" digest="sha256:b7f4c2e4bba290d8d3f32f1953ba5cee04849085d4210ca60dcd64815387b51f" -->

#### Scenario: Selection is shared and addressable

- **WHEN** a reader selects an artifact from the list
- **THEN** it becomes the page's single selected artifact, every surface showing it reflects that, and the address changes to match

#### Scenario: Direct artifact link from local disk and from hosting

- **WHEN** the address of a selected artifact is opened in a new window from local disk with networking disabled, and again from a static web server
- **THEN** both resolve to the same artifact in the same view, with no server configuration and no request beyond the file itself

#### Scenario: Back and Forward restore exploration

- **WHEN** a reader visits several artifacts and views and then presses Back repeatedly
- **THEN** the previous selections and views are restored in reverse order, and Forward retraces them

#### Scenario: Presentation choices are addressed in place

- **WHEN** a reader chooses the dark appearance and collapses the master area, then follows a relationship and copies the address
- **THEN** the history grew only by the navigation, the new address still carries both choices, and opening it in a fresh window renders dark with the master area collapsed

#### Scenario: Defaults without a choice

- **WHEN** an address with no presentation choice is opened with a dark environment preference
- **THEN** the page renders in the dark appearance with the master area open, and nothing is written to browser storage or cookies

#### Scenario: Unknown identifier is explicit

- **WHEN** the page is opened at an address naming an identifier the Product Explorer does not contain
- **THEN** the page names that identifier, states that this Product Explorer does not contain it, and offers orientation or the artifact list as a way on

### Requirement: Legacy artifact fragments resolve permanently

A bare artifact identifier such as `#FR-EXPLORER-READER` SHALL resolve to that artifact — the fragment form earlier Product Explorer pages produced. This inbound compatibility is permanent: it SHALL NOT be treated as transitional and SHALL NOT be withdrawn once shared links are assumed to have aged out. Newly generated navigation within the page MAY use the current fragment route.

On resolving a legacy fragment, the page SHALL normalize the address to the current route for the same artifact and SHALL do so in place, replacing the current history entry rather than adding one. Pressing Back immediately after arriving on a legacy fragment SHALL leave the Product Explorer, exactly as it would after arriving on a current-route address.

#### Scenario: Legacy fragment resolves and normalizes in place

- **WHEN** a fragment of the form `#FR-EXPLORER-READER` produced by an earlier Product Explorer is opened
- **THEN** it resolves to that artifact and the address becomes the current route without a second history entry appearing

#### Scenario: Back after a legacy arrival leaves the page

- **WHEN** Back is pressed immediately after arriving on a legacy fragment
- **THEN** the reader leaves the Product Explorer and is not returned to the un-normalized address

#### Scenario: Unknown legacy identifier behaves like any unknown

- **WHEN** a legacy fragment names an identifier the Product Explorer does not contain
- **THEN** the same explicit unresolved-identifier state is produced as for a current-route address

### Requirement: Authored content never becomes executable

Authored content SHALL NOT be able to become executable or structural, on either path by which it reaches the reader: content emitted as generated markup and content embedded as data the page renders at open time SHALL both be escaped or otherwise neutralized, so authored HTML, script or attribute sequences are displayed as the text the author wrote.

#### Scenario: Hostile body content is displayed as text

- **WHEN** an artifact body containing a script element, an unclosed tag and an attribute-injection fragment is selected and rendered
- **THEN** all of it is displayed verbatim as text, nothing executes and no element is created from it, both on first render and after navigating away and back

#### Scenario: Metadata values are escaped too

- **WHEN** an artifact's frontmatter values contain markup or quote characters
- **THEN** they are displayed as text in the metadata view

### Requirement: The delivered surfaces are keyboard-operable and accessible

Every capability of the delivered surfaces SHALL be reachable and operable by keyboard alone — the orientation view, the search dialog, the artifact list and its groups, the collapsible master area, the artifact detail, the side panel, the three map views, the state diagram and the view navigation — with no trapped focus and no pointer-only control. The focused element SHALL always be visibly identifiable, including the artifacts and group headings drawn on the maps, and focus SHALL land on a meaningful element after every view and selection change. Every keyboard shortcut SHALL be stated on the page, and every action a shortcut performs SHALL also be reachable through a visible, focusable control. The search dialog SHALL take focus when it opens, SHALL be dismissible from the keyboard, and SHALL return focus when it closes.

The page SHALL expose semantic landmarks for its regions and a heading hierarchy without skipped levels. The selected artifact SHALL be reported as current with `aria-current` in the list, the active view SHALL be reported as current in the page navigation, and expanded state — of kind groups, relationship groups, projection groups and the master area — SHALL be exposed as state. Every icon-only control SHALL carry an accessible name stating what it does. All text SHALL meet WCAG 2.1 AA contrast in every appearance. No information a reader needs SHALL require hover or pointer proximity to reveal. Where the reader's environment expresses a reduced-motion preference, no non-essential animation or transition SHALL run.

<!-- pdac:cite id="QR-ACCESSIBILITY" digest="sha256:70d2e408d81bf54c938dff3da9f45fd0b7629ed926aeb82a3f2166490a462188" -->

#### Scenario: Whole increment operable by keyboard

- **WHEN** a reader orients, searches, narrows the list, collapses and restores the master area, selects an artifact, reads it and opens a projection group using only the keyboard
- **THEN** every capability is reachable and activatable, with a visible focus indicator at every stop and deliberate focus placement after each view and selection change

#### Scenario: Shortcuts are never the only route

- **WHEN** every keyboard shortcut the page offers is enumerated
- **THEN** each is stated on the page and each one's action is also available through a visible, focusable control

#### Scenario: Structure and current state exposed

- **WHEN** the generated document's landmarks, heading outline and accessible state are inspected
- **THEN** every region has a landmark, no heading level is skipped, the selected artifact reports `aria-current` in the list, the active view reports as current in the navigation, and every collapsible reports its expanded state

#### Scenario: Contrast, colour and motion

- **WHEN** every text-and-background pair the delivered stylesheet can produce is measured in each appearance, the page is rendered with colour removed, and it is opened with a reduced-motion preference set
- **THEN** all text meets WCAG 2.1 AA, no meaning depends on colour alone, no needed information is hover-only, and no non-essential animation runs

### Requirement: The opening document is bounded and interaction is measured

The markup the file carries outside its embedded data SHALL NOT grow in proportion to the number of artifacts in the model: its size SHALL be bounded by the artifact kinds present and the kind-level aggregate over them. Artifact content and relationship structure SHALL be carried in the file as data, and every map SHALL be drawn from that data; the Overview map SHALL draw one chip per artifact whose status is shown by default and no relationship line at open. Generated file size SHALL grow no worse than linearly with authored content, and generation time no worse than linearly with artifact count.

Artifact-selection latency, Overview map drawing, neighbourhood lighting, opening the Focus and Columns views and the context map, changing the status filter and turning an overlay on SHALL be measured on an identified reference environment — named hardware, operating system and browser version — across representative models, and the figures SHALL be recorded. A concrete artifact-selection budget SHALL be established from those recorded figures. No numeric interaction budget SHALL be asserted without a measurement supporting it. Artifacts that are hardest at scale — the longest-titled and longest-bodied — SHALL remain readable at every measured scale.

{pdac:cite id="QR-SCALABILITY" digest="sha256:811e3d447b6cf1427c4ea1f0831e46d9f3e63f8b948d7a665f73d6dda994396f"}

#### Scenario: Opening document does not scale with the model

- **WHEN** the opening document is measured for a small and a materially larger model
- **THEN** its static markup contains no artifact body and does not grow in proportion to artifact count, and the Overview map draws exactly one chip per artifact whose status is shown by default and no line

#### Scenario: Size and generation time stay linear

- **WHEN** generated size per authored byte and generation time per artifact are recorded across representative models
- **THEN** neither ratio increases with model size

#### Scenario: Selection latency is measured, not asserted

- **WHEN** artifact-selection latency is recorded across representative models on the identified reference environment
- **THEN** the figures are reported in full including the slowest cases, and the selection budget is derived from them rather than assumed in advance

#### Scenario: Long content stays readable

- **WHEN** the longest-titled and longest-bodied artifacts are selected at every measured scale
- **THEN** text wraps within its container and the page does not scroll horizontally

### Requirement: Relationships are grouped by type and kind with exact counts

An artifact's relationships SHALL be presented grouped within each direction, by relationship type and by the artifact kind at the other end, rather than as one undifferentiated list. Every group SHALL state its direction, its relationship type, the kind at the other end and the exact number of relationships it contains, and each direction SHALL state its total. Grouping and ordering SHALL be derived from the compiled graph and SHALL be identical for identical model content.

<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:df0a45be55560dfbd9da9f450f793b0b7ea43e5ca42e5c655e57a16ef2309f88" -->

#### Scenario: Neighbours arrive grouped, not spilled

- **WHEN** a reader selects an artifact that declares several relationships of different types
- **THEN** its relationships appear in groups labelled by direction, relationship type and the artifact kind at the other end, each stating how many relationships it contains

#### Scenario: Counts are faithful to the compiled graph

- **WHEN** the groups shown for an artifact are compared with the relationships the compiled graph records for it
- **THEN** the group counts sum to exactly that artifact's relationships in that direction, and to the total stated for that direction, with none missing and none invented

#### Scenario: Grouping is deterministic

- **WHEN** two Product Explorer pages are generated from identical model content
- **THEN** the same artifact's groups appear in the same order with the same members

### Requirement: Large relationship groups start collapsed and expand on request

A relationship group large enough to overwhelm the view SHALL start collapsed, showing its exact count rather than its members, and SHALL reveal its members only when the reader expands it. Expansion SHALL be operable by keyboard, and the collapsed or expanded state SHALL be exposed to assistive technology as state rather than conveyed only by appearance. A group small enough to read at a glance SHALL be shown expanded, so nothing is hidden without reason.

<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:df0a45be55560dfbd9da9f450f793b0b7ea43e5ca42e5c655e57a16ef2309f88" -->

#### Scenario: A high-degree artifact stays readable

- **WHEN** a reader selects the most connected artifact in the model
- **THEN** its neighbours appear as counted groups, the large ones collapsed, and nothing expands until the reader expands it

#### Scenario: Expanding reveals exactly what was counted

- **WHEN** the reader expands a collapsed group that reported a count
- **THEN** the related artifacts of exactly that many relationships are revealed, an artifact named more than once stating how many times, each selectable in one step

#### Scenario: Expansion is keyboard-operable and exposed as state

- **WHEN** the reader reaches a collapsed group by keyboard and activates it
- **THEN** it expands, and its expanded state is reported to assistive technology

### Requirement: A complete non-visual relationship list is always available

Every incoming and outgoing relationship of the selected artifact SHALL be readable as text, with its relationship type and its direction, without requiring any visualization. An artifact several relationships of one type name MAY be listed once with their number. This list SHALL be complete: no relationship the compiled graph records for the artifact may be reachable only through a drawing.

#### Scenario: Relationships are understandable with no graph

- **WHEN** a reader who cannot or does not use a visualization selects an artifact
- **THEN** every relationship in both directions is readable as text, with type and direction, and each related artifact is selectable

#### Scenario: Absence is reported rather than left blank

- **WHEN** the selected artifact has no relationships in a direction
- **THEN** that direction states that there are none

### Requirement: Catalog discovery state is addressable and preserved

The catalog's active query and filters SHALL be part of the page address, serialized in a fixed order so identical states produce identical addresses. Filter and query changes SHALL re-address the page in place without adding history entries. Opening an artifact from the catalog SHALL preserve the active state, and returning SHALL resume it. Filters SHALL exist only for canonical fields — artifact type, and bounded context where the model declares one, with status narrowed by the page's status filter and not repeated here — and, on a page generated with recorded test results or citation coverage, for the states of that report. A name-or-identifier narrowing carried by an address from an earlier Product Explorer SHALL still apply.

Every active filter SHALL be shown beside the list as a named chip, each removable in one step, with one control that clears them all; clearing them all SHALL restore every artifact whose status is shown.

<!-- pdac:cite id="FR-EXPLORER-CATALOG" digest="sha256:7c8294e714d72f56c4de2e5d3a4b5d30fe41247599d8db749e91b2d6d3766a27" -->

#### Scenario: A discovery is shareable

- **WHEN** a query-and-filter state's address is opened in a fresh window from local disk
- **THEN** the same result set appears in the same order and the active filters are shown as chips

#### Scenario: Open and return resumes

- **WHEN** a reader opens a result from a narrowed catalog and navigates back to the list
- **THEN** the query, filters and result set are as they were left

#### Scenario: Narrowing is visible and removable

- **WHEN** a kind and a bounded-context filter are active and the reader removes one chip, then clears the rest
- **THEN** the list widens by exactly the removed filter, and clearing restores every artifact whose status is shown

#### Scenario: Filtering never floods history

- **WHEN** several filters and a query are changed in sequence
- **THEN** the address reflects each state and the history length is unchanged

### Requirement: The orientation view offers family entry points and global search

Each artifact kind on the orientation view SHALL be an entry point into the catalog narrowed to that family, and the header search control SHALL be on the orientation view's first screen.

<!-- pdac:cite id="FR-EXPLORER-ORIENTATION" digest="sha256:afb642e57dbd421d364030519c1767e441ea58c82e4617b385f8ce7e8f427a82" -->
<!-- pdac:cite id="FR-EXPLORER-SEARCH" digest="sha256:58fc91da0d6fba7f86f937d6414f0df27a76512d949759a382409dda0d5a76b8" -->

#### Scenario: Family entry

- **WHEN** a kind is selected on the orientation view
- **THEN** the catalog opens filtered to that kind, with a chip naming the filter

#### Scenario: Search from the first screen

- **WHEN** the header search control is activated on the orientation view
- **THEN** the search dialog opens over the orientation view with the query field focused

### Requirement: The Reader preserves and names navigation context

Relationship links on the artifact detail SHALL carry the active catalog state, so following an edge preserves the discovery in progress. The detail SHALL name the discovery it returns to — the active kind, context and filter — visibly and retraceably in one step; without an active discovery it SHALL offer the full catalog. A search query in progress when a result was opened SHALL be resumed by returning to the entry that held it.

Every identifier of an artifact the model contains, where it appears in the selected artifact's metadata or authored body, SHALL be a link that makes that artifact the new focus and carries the active catalog state; the authored text SHALL otherwise be displayed exactly as written, and an identifier the model does not contain SHALL remain plain text. The detail SHALL offer the previous and the next artifact of the current list in one step each, SHALL state the selected artifact's position within its kind, and SHALL offer to copy the artifact's identifier and the address of the current view.

<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:df0a45be55560dfbd9da9f450f793b0b7ea43e5ca42e5c655e57a16ef2309f88" -->

#### Scenario: Following an edge keeps the discovery

- **WHEN** a reader with an active query and filters follows a relationship link or an identifier link in the body
- **THEN** the address of the target artifact carries the same catalog state

#### Scenario: The way back is named

- **WHEN** an artifact is read during an active discovery
- **THEN** the detail names that discovery and returning resumes it exactly

#### Scenario: Known identifiers are links, text is unchanged

- **WHEN** an artifact whose body and metadata name known artifacts, and one identifier the model does not contain, is selected
- **THEN** each known identifier is a link to its artifact, the unknown one is plain text, and the body's text content is identical to the authored text

#### Scenario: Stepping through the list

- **WHEN** the reader activates next and then previous on an artifact of a filtered list
- **THEN** they move to the adjacent artifacts of that list and back, and the detail states the position within the kind

### Requirement: The interface is a calm, compact, text-first instrument in two appearances

The generated page SHALL render in a light and a dark appearance. By default it SHALL follow the reader's environment preference; one appearance control SHALL offer light, dark and the environment's preference, and a choice SHALL be held only in the address. Every colour the page uses — text, surfaces, lines, accent, kind colours, status indicators and projection strokes — SHALL have a value designed for each appearance.

Body and interface text SHALL use the reader's system sans-serif stack, and artifact identifiers and revision values SHALL render monospaced. Text contrast SHALL be strong in both appearances; structure SHALL be carried by thin borders, deliberate alignment and consistent spacing rather than elevation or enclosure, with elevation reserved for transient overlays such as the search dialog, a map's summary card and the side panel where it overlays the view; controls SHALL be square or low-radius. Colour use SHALL be restrained to one accent per appearance plus a per-artifact-kind palette that, within an appearance, does not change between artifacts, views or regenerations, with kinds distinguishable from one another; colour SHALL NOT be the sole carrier of any meaning.

Every artifact kind SHALL have one stable icon, defined within the file, shown beside that kind's text token wherever a kind is shown and never in place of it. The interface SHALL be compact. On the map views, the artifact under attention, its direct neighbours and their lines MAY glow in their kind colours while the rest dims, with the glow tuned per appearance and the lit state also carried by border weight and dimming; the lines and states under attention on a state diagram, and the contexts and lines under attention on the context map, MAY do the same. The button that opens the context map MAY glow lightly while it is hovered or focused, and no other control may. Apart from that highlight, the page SHALL NOT use gradients, glass or blur effects, decorative illustration, oversized hero typography, or a rounded-card dashboard treatment of its content.

<!-- pdac:cite id="QR-PRESENTATION" digest="sha256:f8caeb8c97fcce74152faf058c1ae0f5ef8a2fcc2998f06ef7bf03cf7fef2e23" -->
<!-- pdac:cite id="CON-NO-WEB-UI" digest="sha256:904f71b5e64c97a1e0fe5d813a288a7abd417180a6a231c5b0c323f534c274fc" -->

#### Scenario: The environment preference is followed

- **WHEN** the page is opened, with no appearance in the address, under a light and then a dark environment preference
- **THEN** it renders the light and then the dark appearance, and exactly one appearance control exists

#### Scenario: A chosen appearance lives in the address only

- **WHEN** the reader chooses each option of the appearance control
- **THEN** the page renders that appearance, the address records the choice, and nothing is written to browser storage or cookies

#### Scenario: Each appearance is complete

- **WHEN** each appearance is inspected, including kind colours, status indicators and the projection
- **THEN** every colour in use belongs to that appearance's set

#### Scenario: Typography carries identifiers distinctly

- **WHEN** computed styles are inspected across the orientation view, the artifact list, the artifact detail and the search dialog
- **THEN** prose and interface text use the system sans-serif stack and every artifact identifier and revision value renders monospaced

#### Scenario: Kind colour and icon are stable and never the only signal

- **WHEN** each artifact kind's colour and icon are recorded across the delivered views of one appearance and across two regenerations from identical content, and the page is then rendered with colour removed
- **THEN** each kind's colour and icon are identical everywhere, each icon stands beside its kind's text token, one accent colour is used, and kind, status and selection remain determinable without colour

#### Scenario: No decorative treatments

- **WHEN** the rendered page is inspected for gradients, glass or blur effects, decorative illustration, hero-scale typography and rounded-card dashboard treatment
- **THEN** none is present apart from the neon highlight on attended map artifacts and state diagrams, and only the search dialog, a map's summary card and an overlaying side panel are elevated

### Requirement: The master area keeps the reader's place

The artifact list SHALL group artifacts by kind in groups the reader can open and close, each stating its kind, its icon and the number of artifacts it holds. The group holding the selected artifact SHALL be open, SHALL be marked as holding the selection by a visible rule and a text marker in addition to colour, and SHALL keep the selected entry within the list's visible area whenever the selection changes. A kind heading SHALL stay visible while its group is scrolled.

The reader SHALL be able to collapse the master area to a rail of the artifact kinds — each an icon with its text token — through a visible control and a stated shortcut, and to restore it the same ways. The rail SHALL mark the selected artifact's kind by more than colour, and activating a kind on the rail SHALL restore the master area with that kind's group open and in view. While collapsed, the Reader SHALL take the freed width.

<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:df0a45be55560dfbd9da9f450f793b0b7ea43e5ca42e5c655e57a16ef2309f88" -->
<!-- pdac:cite id="QR-ACCESSIBILITY" digest="sha256:70d2e408d81bf54c938dff3da9f45fd0b7629ed926aeb82a3f2166490a462188" -->

#### Scenario: The selection's group opens and shows the entry

- **WHEN** the reader follows a relationship to an artifact of a kind whose group is closed
- **THEN** that group opens, is marked as holding the selection, and its selected entry is within the list's visible area

#### Scenario: Groups open and close on request

- **WHEN** the reader closes a group that does not hold the selection and opens another
- **THEN** the first hides its entries, the second shows them, each reports its expanded state, and the selection is unchanged

#### Scenario: Collapse to a rail and back

- **WHEN** the reader collapses the master area with its control, then with the shortcut restores it, and collapses it again and activates a kind on the rail
- **THEN** the rail marks the selected artifact's kind, the Reader widens, and activating a kind restores the master area with that kind's group open and in view

### Requirement: Maps and the Reader adapt to a phone

On a viewport no wider than 40rem, every map SHALL open with its artifact labels drawn at full size, laid out for the width.

- The Overview map SHALL stack its kind regions in one column in the Columns order, fitted to the width and anchored at the top.
- The Columns view SHALL open with one column across the width (the selected artifact's column, otherwise the first) and reach the others by panning sideways.
- The Focus view SHALL draw the focus at the top and its kind groups stacked beneath it in the Columns order, with exactly one line joining each drawn neighbour to the focus. It SHALL draw no background marks.
- The fit control SHALL fit the width.

In the Focus view, a neighbour's box SHALL name it by its kind and title, the title using up to two lines, without repeating its identifier. The identifier SHALL stay in the box's accessible name and in the summary card. Every map interaction (pan, pinch, controls, keys, lighting, the summary card) SHALL be unchanged.

In the Reader, a reference in the metadata SHALL be named by its kind and title. Its identifier SHALL stay in the reference's accessible name. The back, previous and next controls SHALL stay within reach while the artifact scrolls. A horizontal swipe across the artifact SHALL step to the next or previous artifact exactly as those controls do, and a vertical scroll SHALL NOT.

<!-- pdac:cite id="FR-EXPLORER-PROJECTIONS" digest="sha256:0067542d271e2b8dfc7490bf409cff6540c58354bb0a1530a7b2e5a2ab491e9f" -->
<!-- pdac:cite id="FR-EXPLORER-TOPOLOGY" digest="sha256:6207eb60d7a239a33245675f736d0344b709ffe936c801a5881d0be5342f7847" -->
<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:df0a45be55560dfbd9da9f450f793b0b7ea43e5ca42e5c655e57a16ef2309f88" -->
<!-- pdac:cite id="QR-PRESENTATION" digest="sha256:f8caeb8c97fcce74152faf058c1ae0f5ef8a2fcc2998f06ef7bf03cf7fef2e23" -->

#### Scenario: The Focus view stacks on a phone

- **WHEN** the Focus view opens on an artifact at a phone width
- **THEN** the focus is drawn above every group, the groups follow the Columns order downward, each drawn neighbour has exactly one line to the focus, and no background mark is drawn

#### Scenario: The Overview stacks on a phone

- **WHEN** the Overview map opens at a phone width
- **THEN** each kind region is at most two chips wide, the regions sit one under another, and the chips open at full size

#### Scenario: Swipe steps through the list

- **WHEN** the reader swipes horizontally across an artifact in the Reader at a phone width
- **THEN** the next or previous artifact of the current list opens, as the buttons would, and a vertical scroll changes nothing

#### Scenario: Wider viewports are unchanged

- **WHEN** the page opens wider than 40rem
- **THEN** every map and the Reader use the layouts the requirements above define, with none of the phone layouts
