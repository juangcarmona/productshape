---
id: LC-ORDER
type: domain-lifecycle
title: Order lifecycle
status: active
subject: TERM-ORDER
states:
  - id: PLACED
    title: Placed
    initial: true
  - id: CONFIRMED
    title: Confirmed
  - id: DISPATCHED
    title: Dispatched
  - id: DELIVERED
    title: Delivered
  - id: CANCELLED
    title: Cancelled
    terminal: true
  - id: REFUNDED
    title: Refunded
    terminal: true
transitions:
  - id: CONFIRM
    title: Confirm
    from:
      - PLACED
    to: CONFIRMED
    trigger: The payment is authorised
    initiated-by:
      - ACT-PAYMENT-SERVICE
    governed-by:
      - BR-PAYMENT
    realized-by:
      - UC-CHECKOUT
      - UC-PAY
  - id: CANCEL
    title: Cancel
    from:
      - PLACED
      - CONFIRMED
    to: CANCELLED
    trigger: The customer cancels the order
    initiated-by:
      - ACT-CUSTOMER
    governed-by:
      - BR-CANCEL
    realized-by:
      - UC-CANCEL-ORDER
  - id: DISPATCH
    title: Dispatch
    from:
      - CONFIRMED
    to: DISPATCHED
    trigger: The order leaves the warehouse
  - id: DELIVER
    title: Deliver
    from:
      - DISPATCHED
    to: DELIVERED
    trigger: The order is handed to the customer
  - id: REFUND
    title: Refund
    from:
      - DELIVERED
    to: REFUNDED
    trigger: A support agent approves the refund request
    initiated-by:
      - ACT-SUPPORT-AGENT
    governed-by:
      - BR-REFUND-001
    realized-by:
      - UC-APPROVE-REFUND
uses-terms:
  - TERM-PAYMENT
  - TERM-DELIVERY
  - TERM-REFUND
---
## Purpose

The states an order goes through, from checkout to delivery, cancellation or refund.

## Invariants

An order is in exactly one state at a time.

## State Semantics

A placed order is waiting for its payment. A confirmed order is paid and waiting to leave the warehouse. A dispatched order is in transit. Cancelled and refunded orders are closed.

## Transition Semantics

Cancelling closes at dispatch. From delivery, the only way back is a refund.

## Boundaries

A declined payment leaves the order placed. A refund request does not change the state of the order; its approval does.
