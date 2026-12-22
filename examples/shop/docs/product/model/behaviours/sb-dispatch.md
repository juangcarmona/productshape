---
id: SB-DISPATCH
type: structured-behaviour
title: Dispatch a confirmed order
status: active
illustrates:
  - UC-TRACK-ORDER
covers-transition:
  lifecycle: LC-ORDER
  transition: DISPATCH
given:
  - An order is confirmed
when: The order leaves the warehouse
then:
  - The order is shown as dispatched
uses-terms:
  - TERM-ORDER
---
## Intent

The customer can tell that the order is on its way.

## Boundaries

None.
