---
id: SB-CONFIRM
type: structured-behaviour
title: Confirm on payment
status: active
illustrates:
  - BR-PAYMENT
covers-transition:
  lifecycle: LC-ORDER
  transition: CONFIRM
given:
  - An order is placed and waiting for its payment
when: The payment is authorised
then:
  - The order is confirmed
uses-terms:
  - TERM-ORDER
  - TERM-PAYMENT
---
## Intent

Authorisation of the payment is what confirms an order.

## Boundaries

None.
