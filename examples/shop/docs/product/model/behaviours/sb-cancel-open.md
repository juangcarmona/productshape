---
id: SB-CANCEL-OPEN
type: structured-behaviour
title: Cancel before dispatch
status: active
illustrates:
  - BR-CANCEL
covers-transition:
  lifecycle: LC-ORDER
  transition: CANCEL
given:
  - An order is confirmed and has not been dispatched
when: The customer cancels it
then:
  - The order is cancelled
uses-terms:
  - TERM-ORDER
---
## Intent

Until dispatch, the customer can still change their mind.

## Boundaries

None.
