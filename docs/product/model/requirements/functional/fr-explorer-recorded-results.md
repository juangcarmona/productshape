---
id: FR-EXPLORER-RECORDED-RESULTS
type: functional-requirement
title: Show recorded test results in a Product Explorer generated with evidence
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - UC-EVIDENCE-COVERAGE
  - BR-CANONICAL
verification:
  - scenario: Generation without evidence embeds no evidence data and shows no recorded-results surface
  - scenario: Generation with evidence embeds the same coverage data the evidence coverage command reports for the same model, configuration and evidence
  - scenario: The Reader section of a requirement or behaviour lists each verification entry with its state, its current and stale result counts, and the tests that reported them
  - scenario: Entries of draft artifacts are shown only when the caller selects that status, and the page names the statuses it covers
  - scenario: Use Cases and bounded contexts show counts of the entries in their scope and no state, score or percentage of their own
  - scenario: The Catalog recorded-results filter combines with the bounded-context filter and its state is reproduced by the page address
  - scenario: Every recorded-results surface names the evidence revision and says that recorded results are not proof of implementation
  - scenario: No recorded-results surface uses the words implemented, complete, done or proof as a label, nor filled, half-filled or empty markers
  - scenario: Generation refuses evidence when the selected specification version is below 0.5.0
  - scenario: The Overview map and the Focus and Columns views are unchanged by evidence while the coverage overlay is off
  - scenario: The coverage overlay is offered only on a page generated with evidence, is off by default, and its state is reproduced by the page address
  - scenario: With the coverage overlay on, each artifact on the Overview map and the Focus and Columns views that has verification entries in scope carries one mark showing how many of its entries are in the most urgent state present, in the colour of that entry state
  - scenario: Every coverage mark states, as text available to assistive technology and on pointing, the count of its artifact's entries in every state
  - scenario: On the context map, each context carries a bar of the verification entries in its scope, divided by state, with every state's count as text
  - scenario: Coverage marks use the same solid shape for every state, with a legend that names every state shown
---

## Requirement

Generation of the Product Explorer MAY be given explicitly selected Verification Evidence documents, by path or from the evidence configuration the evidence coverage command reads. When it is, the page MUST embed the coverage that FR-EVIDENCE-COVERAGE defines for the same model, configuration and evidence, computed by the same rules, so that the Product Explorer and the evidence coverage command never disagree about an entry. The page shows the entries of active artifacts unless the caller selects other statuses, and it MUST name the statuses it covers. Evidence MUST be refused when the selected specification version is below 0.5.0.

On such a page:

- the Reader detail of a functional requirement, quality requirement or structured behaviour MUST show a Recorded test results section listing each verification entry with its state (Passing, Failing, Stale, No evidence), its current and stale result counts and the tests that reported them;
- the Reader detail of a Use Case or bounded context MAY show the counts of the entries in its scope, as counts and a stacked bar, and MUST NOT show a state, score, percentage or verdict of its own;
- the Catalog MUST offer a recorded-results filter by entry state that combines with the type, status and bounded-context filters and whose state the page address reproduces;
- the Overview MUST show the totals of entries by state, and its summary line, which FR-EXPLORER-ORIENTATION defines, MUST show the count of entries in each state present;
- the Overview map and the Focus and Columns views MUST offer a **coverage overlay**, off by default and turned on and off by a control labelled Coverage that says it shows recorded test results. While it is on, each artifact on those views whose verification entries are in scope — a requirement's or behaviour's own entries, and for a Use Case or bounded context the entries counted for its scope — MUST carry exactly one mark: a bar across the foot of the artifact's box or chip, divided between the states of those entries in proportion to their number, in the order Failing, Stale, No evidence, Passing, each part drawn in the colour of its entry state. The bar MUST span the whole box or chip whatever the counts, so that no part of it reads as empty. The mark shows counts of entries, never a state, score or percentage of the artifact. Each mark MUST state the counts of its artifact's entries in every state as text, both to assistive technology and on pointing, and a legend on a line of its own MUST name every state, and it MUST NOT cover or displace anything when the side panel is open. The overlay's state is a presentation choice the page address reproduces, as FR-EXPLORER-ADDRESSING defines;
- each context on the context map FR-EXPLORER-CONTEXT-MAP defines MUST show the verification entries counted for its scope as one bar, divided between their states in the same order and colours as the marks of the coverage overlay. The bar needs no switch. It MUST state every state's count as text, both to assistive technology and on pointing, with the legend of the states on the map;
- the marks of the coverage overlay and the bars of the context map MUST count only entries of artifacts with a status shown by the filter FR-EXPLORER-STATUS defines;
- every recorded-results surface MUST name the evidence revision and MUST say that recorded test results are not proof that behaviour is implemented.

The Overview map and the Focus and Columns views MUST NOT change because of evidence while the coverage overlay is off; the overlay itself changes no position, size, ordering, line or label, as FR-EXPLORER-PROJECTIONS requires. No recorded-results surface may label anything implemented, complete, done or proof, or use filled, half-filled or empty markers: every state is drawn with the same solid shape and told apart by colour and text. No Evidence MUST NOT be presented as not started.

## Rationale

People who read the product through the Product Explorer ask which parts have passing tests, failing tests or none, grouped by bounded context and Use Case. Sending them to a second page breaks the reading. Generating both surfaces from one computation keeps them consistent, and an explicit evidence input keeps the page reproducible: the same model and the same evidence give the same page. The maps were first left untouched because FR-EXPLORER-PROJECTIONS forbids colour that implies maturity the model does not record. Readers then asked to see the results where they already look at the product, on the maps, without opening every artifact. The coverage overlay answers that with one mark per artifact rather than one per entry, because a Use Case with many behaviours drawn entry by entry is unreadable. The mark was first the count of the most urgent state alone, which hid how the rest of the entries stand; a bar divided by state shows both, with the most urgent state first because it is what a reader acts on. It is not a progress bar: it is always full, it carries no percentage, and it says nothing about work left to do. Counting entries keeps a Use Case or bounded context from appearing to have a state of its own.

The Overview map was left without marks at first because its chips seemed too small to carry one. On a large model it is the view that shows where the entries without evidence gather, and a bar along the foot of a chip proved readable. A bounded context gets its bar on the context map for the same reason, as counts and never as a state of the context.

## Acceptance Scenarios

- A page generated without evidence embeds no evidence data and offers no recorded-results filter or section.
- A page generated with evidence shows, for a requirement with one passing and one unsupported entry, the passing entry with its test and the other as No evidence, matching the JSON of the evidence coverage command for the same inputs.
- A reader narrows the Catalog to Failing entries in one bounded context, shares the address, and the recipient sees the same list.
- A reader opens a Use Case and sees counts of its entries by state, with no single verdict.
- In the Focus view of a Use Case whose requirement has three failing entries, the reader turns Coverage on: the Use Case and the requirement each show a bar whose Failing part stands for the three entries, the legend names the four states, and pointing at a mark lists every state's count. The address now carries the overlay, and a recipient of the link sees it on.
