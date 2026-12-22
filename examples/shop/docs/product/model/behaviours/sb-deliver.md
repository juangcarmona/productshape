---
id: SB-DELIVER
type: structured-behaviour
title: Deliver a dispatched order
status: active
illustrates:
  - UC-TRACK-ORDER
covers-transition:
  lifecycle: LC-ORDER
  transition: DELIVER
given:
  - An order has been dispatched
when: The order is handed to the customer
then:
  - The order is shown as delivered with its delivery date
uses-terms:
  - TERM-ORDER
  - TERM-DELIVERY
---
## Intent

The delivery date is the day the refund window is counted from.

## Boundaries

None.
