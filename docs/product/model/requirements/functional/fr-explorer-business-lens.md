---
id: FR-EXPLORER-BUSINESS-LENS
type: functional-requirement
title: Read the selected artifact in business language through the business lens
status: active
derived-from:
  - UC-EXPLORER-BROWSE
  - BR-CANONICAL
verification:
  - scenario: Business is one of the two wordings of the side panel, chosen by one visible control on every view, and is a presentation choice carried in the address
  - scenario: With the lens on, a selected use case shows a business card with its Goal and Trigger as authored, its actors and journeys, the business rules it must obey by their statements, the structured behaviours that illustrate them with given, when and then, and its functional requirements, quality requirements and constraints one line each
  - scenario: The card states what a change to the use case would put in question, as the one-hop impact of the compiled graph, by name
  - scenario: The card shows no artifact identifier and no relationship type name, and connects its sections with plain verbs such as used by, must obey and illustrated by
  - scenario: No wording of the lens calls a structured behaviour proof, an executed test or evidence of implementation
  - scenario: Every fact on the card comes from the data the Product Explorer embeds, quoted or derived without rewording; a section with nothing to show says so, and nothing the Product Explorer does not carry is presented
  - scenario: Every artifact named on the card becomes the selected artifact in one step, in the same view
  - scenario: With the lens on, any other selected artifact shows its title, plain kind, first authored statement and every related artifact by title under plain verbs
  - scenario: A selected structured behaviour shows its given, when and then, what it illustrates, the terms it uses, and the use cases behind it with the rule or requirement that connects them
  - scenario: With the lens on, the Focus view labels relationships with the same plain verbs and names neighbours by title
  - scenario: With the lens off, nothing about the views changes
---

## Requirement

The Product Explorer MUST offer a **business lens**: a business presentation of the same model, read in the side panel FR-EXPLORER-PANEL defines. The lens is on while the panel is open in its Business wording, and off otherwise. The lens is a presentation choice: turning it on or off MUST update the address in place as FR-EXPLORER-ADDRESSING defines, and MUST NOT change the selected artifact or the active view.

With the lens on, a selected use case MUST be presented as a **business card** stating:

- its **Goal** and its **Trigger**, as the use case's own sections author them;
- **who uses it**: its primary and supporting actors, and the journeys it is a step of;
- **what it must obey**: each business rule governing it or applying to it, by the rule's statement as authored;
- **what illustrates that**: each structured behaviour illustrating the use case, illustrating one of those rules or verifying a requirement derived from the use case, with its given, when and then;
- **what it must do**: each functional requirement derived from it, one line each by title;
- **what it must also be**: each quality requirement and constraint that applies to it, one line each by title;
- **what a change would put in question**: the artifacts the compiled graph's one-hop impact names for the use case, by title, grouped by kind.

A structured behaviour is an example the model declares. The lens MUST NOT describe it as proof, as an executed test or as evidence that anything is implemented; recorded results are shown only where FR-EXPLORER-RECORDED-RESULTS defines.

The card MUST NOT show artifact identifiers or relationship type names. It MUST connect its sections with plain verbs — "used by", "part of", "must obey", "illustrated by", "must do", "must also be", "a change here puts in question" — and name each artifact by its title. Every fact on it MUST come from the data the Product Explorer embeds, quoted or derived without rewording, and a section the model gives nothing for MUST say so rather than disappear. The card MUST NOT present anything the Product Explorer does not carry — such as Product Changes in progress or the freshness of citations — and MUST NOT summarise, interpret or rank what it quotes. Every artifact named on the card MUST become the selected artifact in one step, in the same view. The full authored content the reader opens in the panel is shown as written, and is not part of the card.

With the lens on, the Focus view MUST label each relationship with the same plain verbs and name each neighbour by title, keeping kind visible by token and icon. A selected artifact of any other kind MUST be presented, without identifiers or relationship type names, by its title, plain kind name and first authored statement, followed by every artifact it is related to in either direction, by title, grouped under plain verbs. A structured behaviour MUST also show its given, when and then, and the use cases behind it: those connected to it through a rule, constraint or requirement it illustrates or verifies, each naming what connects them. A domain lifecycle MUST also show its states and transitions as FR-EXPLORER-LIFECYCLE defines. With the lens off, every view MUST present exactly as it does without this requirement.

## Rationale

The Product Explorer's widest audience — product owners, stakeholders, people preparing a decision — asks of a use case what it is for, when it starts, who it serves, what it must respect, which examples illustrate it and what moving it would disturb. The model already answers every one of those questions, but scattered across a use case, its rules, behaviours, requirements and the reverse references the files never state, and labelled in the vocabulary of its relationships. Gathering those answers on one card in the reader's language turns the Product Explorer from a model to navigate into a product to understand, without adding a single fact the canonical files do not hold.

The same questions arise about every kind. A reader who selects a behaviour wants to know what it illustrates and which use cases stand behind it, so the lens answers for any selected artifact and not only for use cases.

The lens says "illustrated by" because a structured behaviour declares an expected example. Whether a test ran and what it reported is a different fact, and a business reader who sees "proved" cannot tell the two apart.

Quoting rather than summarising, and saying so when a section is empty, keeps the lens as honest as the rest of the Explorer: a business reader is the one least able to notice an invented sentence, so none may appear. Omitting changes in progress and citation freshness is not a gap the lens papers over; those belong to the repository side, as UC-EXPLORER-BROWSE states.

## Acceptance Scenarios

- A reader turns the lens on and selects a use case on the Overview map: the panel shows its Goal and Trigger exactly as authored, its actors and journeys, the statements of its governing rules, the behaviours illustrating them with given, when and then, its quality requirements and constraints one line each, and what a change would put in question. No identifier and no relationship type name appears.
- A use case with no governing rule shows that section stating there is none.
- From the card the reader selects a governing rule. The view stays the same and the panel presents the rule. The Focus view and the Reader are each one step away.
- The reader selects a structured behaviour: the panel shows its given, when and then, the rule it illustrates, the terms it uses, and the use cases that rule connects it to.
- With the lens on, the Focus view on a use case labels its neighbours "used by", "must obey" and "illustrated by" and names them by title.
- The reader turns the lens off: every view is exactly as before, and the address changed in place without a new history entry.
- The card is compared with the embedded data: every sentence on it is present there, verbatim or as a derived list, and nothing else is shown.
