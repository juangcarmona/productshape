---
id: FR-EXPLORER-RECORDED-RESULTS
type: functional-requirement
title: Show recorded test results in a Product Explorer generated with evidence
status: draft
derived-from:
  - UC-EXPLORER-BROWSE
  - UC-EVIDENCE-COVERAGE
  - BR-CANONICAL
verification:
  - scenario: Generation without evidence produces no recorded-results surface and a byte-identical page
  - scenario: Generation with evidence embeds the same coverage data the evidence coverage command reports for the same model, configuration and evidence
  - scenario: The Reader section of a requirement or behaviour lists each verification entry with its state, its current and stale result counts, and the tests that reported them
  - scenario: Use Cases and bounded contexts show counts of the entries in their scope and no state, score or percentage of their own
  - scenario: The Catalog recorded-results filter combines with the bounded-context filter and its state is reproduced by the page address
  - scenario: Every recorded-results surface names the evidence revision and says that recorded results are not proof of implementation
  - scenario: No recorded-results surface uses the words implemented, complete, done or proof as a label, nor filled, half-filled or empty markers
  - scenario: Generation refuses evidence when the selected specification version is below 0.5.0
  - scenario: The Overview, Focus and Columns maps are unchanged by evidence
---

## Requirement

Generation of the Product Explorer MAY be given explicitly selected Verification Evidence documents, by path or from the evidence configuration the evidence coverage command reads. When it is, the page MUST embed the coverage that FR-EVIDENCE-COVERAGE defines for the same model, configuration and evidence, computed by the same rules, so that the Product Explorer and the evidence coverage command never disagree about an entry. Evidence MUST be refused when the selected specification version is below 0.5.0.

On such a page:

- the Reader detail of a functional requirement, quality requirement or structured behaviour MUST show a Recorded test results section listing each verification entry with its state (Passing, Failing, Outdated, No evidence), its current and stale result counts and the tests that reported them;
- the Reader detail of a Use Case or bounded context MAY show the counts of the entries in its scope, as counts and a stacked bar, and MUST NOT show a state, score, percentage or verdict of its own;
- the Catalog MUST offer a recorded-results filter by entry state that combines with the type, status and bounded-context filters and whose state the page address reproduces;
- the Overview MAY show the totals of entries by state;
- every recorded-results surface MUST name the evidence revision and MUST say that recorded test results are not proof that behaviour is implemented.

The Overview, Focus and Columns maps MUST NOT change because of evidence. No recorded-results surface may label anything implemented, complete, done or proof, or use filled, half-filled or empty markers. No Evidence MUST NOT be presented as not started.

## Rationale

People who read the product through the Product Explorer ask which parts have passing tests, failing tests or none, grouped by bounded context and Use Case. Sending them to a second page breaks the reading. Generating both surfaces from one computation keeps them consistent, and an explicit evidence input keeps the page reproducible: the same model and the same evidence give the same page. The maps stay untouched because FR-EXPLORER-PROJECTIONS forbids colour or size that implies maturity the model does not record; any map overlay needs its own change.

## Acceptance Scenarios

- A page generated without evidence is byte-identical to the page generated before this change, and offers no recorded-results filter or section.
- A page generated with evidence shows, for a requirement with one passing and one unsupported entry, the passing entry with its test and the other as No evidence, matching the JSON of the evidence coverage command for the same inputs.
- A reader narrows the Catalog to Failing entries in one bounded context, shares the address, and the recipient sees the same list.
- A reader opens a Use Case and sees counts of its entries by state, with no single verdict.
