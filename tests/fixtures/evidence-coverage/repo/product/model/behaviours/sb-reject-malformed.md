---
id: SB-REJECT-MALFORMED
type: structured-behaviour
title: A malformed URL is rejected with a reason
status: active
illustrates:
  - BR-VALID-URL
given:
  - A visitor submits text that is not a well-formed URL
when: The service validates the submission
then:
  - No short link is issued
  - The response names what is wrong with the submission
---

## Intent

Establish that rejection is explained rather than silent.

## Boundaries

This example does not cover rate limiting or authentication.
