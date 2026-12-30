---
id: FR-EXPLORER-CATALOG
type: functional-requirement
title: Discover artifacts at scale through the Catalog
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-IDENTITY
verification:
  - scenario: Artifacts are discoverable by stable identifier, by title and by indexed content, and browsable by canonical artifact family
  - scenario: Result sets can be narrowed by canonical fields — artifact type, status, and bounded context where the field exists — and by nothing invented
  - scenario: Narrowing by status is the status filter of the page header, which the Catalog follows and does not repeat
  - scenario: The active narrowing is visible beside the list as named filters, each removable in one step, and clearing them all restores every artifact whose status is shown
  - scenario: A query-and-filter state produces a deterministic result set, and its address reproduces the same result set when opened elsewhere
  - scenario: Opening an artifact from the Catalog preserves the active query and filters, and returning resumes them
  - scenario: Identical query-and-filter states produce identical addresses, and changing a filter or the query updates the address in place without adding a history entry
  - scenario: Search, filtering and browsing remain responsive at the reference model scale
  - scenario: No requirement of the Catalog names a UI framework, virtualization library or implementation algorithm
  - scenario: On a page generated with evidence, the recorded-results filter narrows by entry state, combines with the type, status and bounded-context filters, and is absent from a page generated without evidence
---

## Requirement

The Product Explorer MUST provide a Catalog: the primary large-scale discovery mechanism over the complete model.

The Catalog MUST support search by stable identifier, by title and by indexed content — ranked as FR-EXPLORER-SEARCH defines — and browsing by canonical artifact family. It MUST support narrowing by canonical fields: artifact type, status, and bounded context where the model declares one. Narrowing by status is the filter FR-EXPLORER-STATUS defines, offered in the page header and not repeated in the Catalog. It MUST NOT invent filterable properties the canonical model does not record. There are two exceptions. The citation filter FR-EXPLORER-CITATIONS defines is offered only on a page generated with citations and is labelled as citations. The recorded-results filter FR-EXPLORER-RECORDED-RESULTS defines is offered only on a page generated with evidence, it is labelled as recorded test results and not as a property of the artifact, and it combines with the other filters like any of them. Whatever other narrowing is active MUST be visible beside the list as named filters, each removable in one step, with a single step that clears them all and leaves the status filter as it is; the number listed MUST be stated against the number in the model: a reader looking at a narrowed list must always be able to see that it is narrowed, and by what.

A given query-and-filter state MUST produce a deterministic result set for identical model content, and that state MUST be linkable: its address reproduces the same result set, consistent with FR-EXPLORER-ADDRESSING. Identical states MUST produce identical addresses. Changing a filter or the query MUST update the address in place, replacing the current history entry. A narrowing by name or identifier carried by the address of an earlier Product Explorer MUST still apply. Opening an artifact from the Catalog MUST preserve the active query and filters, so that returning to the Catalog resumes the discovery in progress rather than restarting it.

Search, filtering and browsing MUST remain responsive at the reference model scale that QR-SCALABILITY defines.

This requirement states observable behaviour only. It MUST NOT be read as choosing a UI framework, a virtualization library, an index structure or any implementation algorithm.

## Rationale

At model scale, discovery is the experience: a reader who cannot find an artifact cannot read it, and a reader who loses their query every time they open a result will stop opening results. The Catalog is where "every artifact is reachable" becomes a practical claim rather than a structural one — reachable in a few keystrokes, not reachable in principle.

Determinism and linkability extend the Product Explorer's existing philosophy to result sets: two readers who share an address must see the same list, for the same reason they must see the same artifact. Preserving the query across an open-and-return is what makes the Catalog a workspace instead of a lookup dialog — real discovery is iterative, and each iteration must not restart the last.

A narrowed list that does not say it is narrowed reads as the whole model, which is the same silent-truncation failure the search requirement forbids. Naming each active filter where the list is, with a way to drop it, keeps the narrowing as visible as the list itself.

Filtering only by canonical fields keeps the Catalog honest: a filter is a claim that the model records a distinction, and inventing one would put knowledge in the Product Explorer that the authored files do not carry.

## Acceptance Scenarios

- A reader types a stable identifier, a title fragment and a body phrase; each finds its artifact, ranked as the search requirement defines. A reader browses into one artifact family and reaches every artifact of that family.
- A reader filters by type and status, then by bounded context on a model that declares them. The result set narrows exactly; no filter is offered for a property the model does not record.
- With a kind and a bounded-context filter active, the list states both beside it; removing one widens the list by exactly that filter, and clearing both restores every artifact whose status is shown.
- The address of a query-and-filter state is copied and opened in a fresh window from local disk: the same result set appears in the same order.
- A reader opens a result, reads it, and returns: the query, the filters and the result set are as they were left.
- The same interactions are exercised on the reference model and remain responsive, measured as QR-SCALABILITY requires.
