# Refunds

## Purpose

Let a customer request a refund for a delivered order, and a support agent approve it.

<!-- pdac:cite id="BR-REFUND-001" digest="sha256:6db0e969200a2dcb4b69f5d237e0089bd6a9af6fb81a030520a8afafd9374c92" -->

## Requirements

### Requirement: Refund requests respect the refund window

The system SHALL accept a refund request only inside the window defined by BR-REFUND-001, counted from delivery.

#### Scenario: Last day of the window

- **GIVEN** an order delivered on March 1
- **WHEN** the customer requests a refund on March 31
- **THEN** the request is accepted

#### Scenario: One day late

- **GIVEN** an order delivered on March 1
- **WHEN** the customer requests a refund on April 1
- **THEN** the request is rejected
