---
id: SB-REDIRECT-CHAIN
type: structured-behaviour
title: A short link that points at another short link is followed once
status: active
illustrates:
  - BR-VALID-URL
given:
  - A short link whose target is itself a short link
when: A visitor opens the first link
then:
  - The visitor is sent to the final target
---

## Intent

Establish that chained links resolve without a loop.

## Boundaries

This example does not cover chains longer than two links.
