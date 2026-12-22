---
id: SB-REFUND-APPROVE
type: structured-behaviour
title: Approve a refund
status: active
illustrates:
  - UC-APPROVE-REFUND
covers-transition:
  lifecycle: LC-ORDER
  transition: REFUND
given:
  - A delivered order has a refund request made inside the window
when: A support agent approves the request
then:
  - The order is refunded
uses-terms:
  - TERM-ORDER
  - TERM-REFUND
---
## Intent

The order closes when the refund is approved, not when it is requested.

## Boundaries

None.
