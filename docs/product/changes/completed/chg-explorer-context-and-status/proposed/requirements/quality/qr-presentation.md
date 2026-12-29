---
id: QR-PRESENTATION
type: quality-requirement
title: Present the Product Explorer as a calm, compact, text-first engineering instrument
status: active
quality-attribute: presentation
applies-to:
  - UC-EXPLORER-BROWSE
verification:
  - scenario: The interface renders in a light and a dark appearance, following the reader's environment preference by default, with one control offering light, dark and the environment's preference
  - scenario: Every appearance is complete — no text, control, kind colour, status indicator or projection keeps a colour designed only for the other appearance
  - scenario: Body and interface text use the reader's system sans-serif stack, and artifact identifiers and revision values render monospaced
  - scenario: Text contrast is strong throughout, and the layout uses thin borders, deliberate alignment and square or low-radius controls
  - scenario: Colour use is restrained to one accent plus a stable per-artifact-kind palette that, within an appearance, does not change between artifacts, views or regenerations
  - scenario: Every artifact kind carries a stable kind icon beside its text token wherever the kind is shown, and the icon never replaces the token
  - scenario: The page contains no gradient, glass or blur effect, decorative illustration, oversized hero typography or rounded-card dashboard treatment, and elevation is reserved for transient overlays
  - scenario: On the map views, the artifact under the reader's attention and its direct neighbours, and the relationship lines between them, may be lit with a neon glow in their kind colours while the rest dims, in both appearances; the glow is a transient state and never the only signal of it
  - scenario: The context map may light a context, the contexts it is joined to and the lines between them in the same way as on the map views
  - scenario: The button that opens the context map carries a map icon beside its label and the colour of the bounded-context kind, and may glow lightly only while it is hovered or has keyboard focus
  - scenario: On a lifecycle's state diagram, the transition or state under the reader's attention may be lit in the same way as on the map views
  - scenario: Artifact kind, relationship direction, status and selection are each conveyed by text, shape or position and never by colour alone
  - scenario: Information density is high enough that orientation, the artifact list and one artifact's identity and relationships are legible together on an ordinary desktop viewport without decorative whitespace displacing content
  - scenario: On a phone-width viewport the header fits in one row with the views and display options one tap away, text and controls are of a size read and touched without zooming, maps open with their labels at full size, and nothing scrolls sideways
  - scenario: Every property above is confirmed by inspecting the rendered page in a browser, in both appearances, and recorded as screenshots at desktop, narrow and phone viewports
---

## Requirement

The generated Product Explorer MUST present itself as a precise, calm engineering instrument rather than a decorated document or a dashboard.

**Appearance.** The interface MUST render in two appearances, light and dark. By default it MUST follow the appearance the reader's environment prefers. It MUST offer exactly one appearance control, with three choices: light, dark, and the environment's preference. A reader's choice is exploration state: it MUST live only in the address of the current view, as FR-EXPLORER-ADDRESSING defines, and MUST NOT be remembered anywhere else. Each appearance MUST be complete: every text, control, kind colour, status indicator and projection has a colour designed for that appearance, and no element carries a colour designed only for the other one.

**Typography.** Body and interface text MUST use the reader's system sans-serif stack. Artifact identifiers and revision values MUST render in a monospaced face wherever they appear, so an identifier is recognizable as an identifier and comparable character by character. No font may be fetched; the requirement is satisfied with faces the reader's system already provides.

**Contrast and structure.** Text contrast MUST be strong throughout, in both appearances. Structure MUST be carried by thin borders, deliberate alignment and consistent spacing rather than by elevation, shadow or enclosure. Elevation MAY mark only a transient overlay — a search dialog, or the summary card a map shows for the artifact under the reader's attention, or the side panel where it overlays the view on a narrow viewport — so the reader can tell it sits above the surface it will close back to. Controls MUST be square or low-radius.

**Colour.** Colour use MUST be restrained: one accent for interactive and selected state, plus a stable palette identifying artifact kinds. Within an appearance, a kind's colour MUST be the same in every view, for every artifact of that kind, and across regenerations; each appearance has its own variant of the palette. Kind colours MUST be distinguishable from one another, not only from the background. Colour MUST NOT be the sole carrier of any meaning: artifact kind, relationship direction, artifact status and selection MUST each also be conveyed by text, shape or position.

**Kind icons.** Every artifact kind MUST have one stable icon, drawn from the file itself and never fetched. Wherever a kind is shown — the artifact list, the collapsed navigation, the Reader, relationship groups, search results, the Overview, and the region, column and group headings of the map views — its icon MUST appear beside its text token, and MUST NOT replace it: the token stays the canonical, colour-independent and shape-independent signal of kind.

**Density.** The interface MUST be compact. Orientation, the artifact list, and the selected artifact's identity and relationships MUST be legible together on an ordinary desktop viewport without decorative whitespace displacing content that the reader needs.

**Phone.** On a viewport as narrow as a phone, the page MUST be read without zooming. The header MUST fit in one row, keeping the title and search visible and putting the views and display options one tap away. Text and controls MUST be of a size a reader reads and touches comfortably. Maps MUST open with their labels at full size, as FR-EXPLORER-PROJECTIONS and FR-EXPLORER-TOPOLOGY require, and no view MAY scroll sideways.

**Neon highlight.** The state diagram FR-EXPLORER-LIFECYCLE defines MAY light the transition or state the reader attends to, with the states and lines it touches, under the same rules as the maps. The context map FR-EXPLORER-CONTEXT-MAP defines MAY light the context the reader attends to, with the contexts it is joined to and the lines between them, under the same rules. On the map views FR-EXPLORER-PROJECTIONS defines, the artifact the reader is hovering, has keyboard focus on or has selected, together with its direct neighbours and the relationship lines between them, MAY be lit with a neon glow drawn in each artifact's kind colour, while everything else dims. The highlight MUST be designed for each appearance — luminous on the dark surface, and crisp rather than washed out on the light one — and MUST keep every lit text at the contrast QR-ACCESSIBILITY requires. It is a transient state of attention, not decoration: it MUST NOT appear on content no one is attending to, and it MUST NOT be the only signal of what is lit, which is also conveyed by an outline or border weight and by the dimming of everything else. One control MAY also glow: the button that opens the context map, drawn in the colour of the bounded-context kind, MAY have a glow lighter than that of a lit artifact while it is hovered or has keyboard focus. It MUST NOT glow otherwise, and its hovered and focused states MUST also be shown without the glow.

**Prohibited treatments.** Apart from the neon highlight above, the page MUST NOT use gradients, glass or blur effects, decorative illustration, oversized hero typography, or a generic rounded-card dashboard treatment of its content.

These properties are product obligations about the reading experience, not a stylesheet. How they are realized — the specific values, the layout technique, the implementation — is a technical-design decision, and the requirement is verified against the rendered page rather than against source.

## Measurement

Measured by inspecting the rendered page in a browser, at a desktop viewport, at a narrow viewport and at a phone viewport 390 CSS pixels wide, in each appearance, for a Product Explorer generated from the current ProductShape model and for one generated from a materially larger model containing high-degree artifacts, isolated artifacts and long titles and bodies. Each measure below is a count with a target of zero, and the inspection is recorded as screenshots so a later regression is comparable against the same evidence.

- **Appearance.** Open the page with the reader's environment expressing a light preference and again expressing a dark preference, with no choice in the address; then choose each option of the appearance control. Measure: the count of openings that do not render the preferred appearance, the count of choices that do not render the chosen appearance, the count of appearance controls beyond one, and the count of elements whose colour belongs to the other appearance.
- **Persistence.** After choosing an appearance, inspect browser storage and cookies and reopen the page without the address. Measure: the count of places the choice was remembered outside the address.
- **Typography.** Inspect the computed font of body text, interface text, artifact identifiers and revision values. Measure: the count of text runs not using the system sans-serif stack where prose is expected, plus the count of identifier and revision occurrences not rendered monospaced.
- **Contrast.** Covered quantitatively by QR-ACCESSIBILITY against WCAG 2.1 AA, in both appearances. Measure here: the count of text-and-background pairs that pass AA but read as low-contrast in the rendered page — reported as a finding for design review rather than a failure.
- **Structure.** Inspect the rendered borders, alignment and control shapes. Measure: the count of regions delimited by shadow or elevation instead of a border, other than transient overlays; the count of misaligned column or row edges within one region; and the count of controls whose corner radius reads as pill or capsule rather than square or low-radius.
- **Colour restraint and stability.** Enumerate the distinct accent colours each appearance uses, and the colour applied to each artifact kind in every view of that appearance. Measure: the count of accent colours beyond one per appearance, plus the count of kinds rendered in more than one colour within an appearance across views, artifacts or two regenerations from identical content, plus the count of kind pairs a reviewer cannot tell apart by colour in the rendered page.
- **Kind icons.** Enumerate every place a kind is shown. Measure: the count without its icon, the count where an icon stands without its text token, and the count of kinds whose icon differs between places.
- **Colour independence.** Render with colour removed. Measure: the count of the four meanings — kind, relationship direction, status, selection — no longer determinable. Shares its procedure with QR-ACCESSIBILITY.
- **Density.** At an ordinary desktop viewport, record whether orientation, the artifact list, and the selected artifact's identity and relationships are legible together without scrolling past decorative space. Measure: the count of those three that are not.
- **Phone.** At the phone viewport, with no zoom gesture, open every view. Measure: the count of header controls cut off or wrapped beyond one row while the menu is closed, plus the count of interface text runs rendered smaller than 11 CSS pixels outside the maps, plus the count of controls smaller than 40 CSS pixels in their shorter dimension, plus the count of maps whose artifact labels open drawn below their full size, plus the count of views that scroll sideways.
- **Neon highlight.** On each map view, on the context map and on a lifecycle's state diagram, in each appearance, light an artifact by hover, by keyboard focus and by selection. Measure: the count of lit states whose lit text fails AA contrast, plus the count of glows present on artifacts no one is attending to, plus the count of lit states not also conveyed by an outline or border weight and by dimming, plus the count of controls that glow, other than the button that opens the context map while it is hovered or focused.
- **Prohibited treatments.** Inspect the rendered page for gradients, glass or blur effects other than the neon highlight, decorative illustration, hero-scale typography, and content enclosed in rounded cards in a dashboard arrangement. Measure: the count of occurrences.

## Verification

- The page is opened with a light and then a dark environment preference and follows each. Each option of the one appearance control renders its appearance, the choice is carried in the address, and nothing is remembered in browser storage or cookies.
- Each appearance is inspected element by element: no text, control, kind colour, status indicator or projection carries a colour belonging to the other appearance.
- Computed styles confirm system sans-serif prose and interface text, and monospaced rendering of every artifact identifier and every revision value — in the orientation view, the artifact list, the artifact detail, the relationship groups, the search results and the map views.
- The rendered page is reviewed against the structure measures: regions are delimited by thin borders, columns and rows align within each region, controls are square or low-radius, and only transient overlays are elevated.
- Each appearance uses one accent colour. Each artifact kind's colour is recorded from every view of an appearance and is identical in all of them, and identical again in a second Product Explorer generated from the same model content; the kinds are distinguishable from one another.
- Every place a kind is shown carries the same icon for that kind beside its text token.
- With colour removed, a reader can still determine each artifact's kind, each relationship's direction, each artifact's status and which artifact is selected.
- At a desktop viewport, orientation, the artifact list and the selected artifact's identity and relationships are all legible without decorative space displacing them; at a narrow viewport the layout adapts as FR-EXPLORER-READER requires and remains compact rather than sparse.
- Each map view is inspected in both appearances with an artifact lit: the glow reads as intended on each surface, lit text keeps AA contrast, and the lit state is also visible with colour removed.
- The button that opens the context map is inspected in both appearances at rest, hovered and focused: it glows only in the last two, and each state is also visible without the glow.
- The rendered page is searched for gradients, glass or blur effects other than the neon highlight, decorative illustration, hero-scale typography and rounded-card dashboard treatment. None is present.
- At a phone viewport every view is opened without zooming: the header is one row with the views one tap away, text and controls are comfortable, maps open at full label size, and nothing scrolls sideways.
- Screenshots at desktop, narrow and phone viewports, in both appearances, for both representative models, are recorded alongside the measures, so the presentation this requirement describes is evidenced rather than asserted.
