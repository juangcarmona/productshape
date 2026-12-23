---
id: UC-IMPACT
type: use-case
title: Analyze structural impact of a product artifact
status: active
primary-actor: ACT-PRODUCT-ENGINEER
supporting-actors:
  - ACT-AI-ASSISTANT
bounded-context: BC-PRODUCT-DEFINITION
governed-by:
  - BR-IDENTITY
  - BR-RELATIONSHIPS
uses-terms:
  - TERM-PRODUCT-GRAPH
---

## Goal

Before changing an artifact, know every product artifact structurally connected to it, distinguished by distance and direction, and on request the specifications, code and tests worth reviewing.

## Trigger

The Product Engineer runs `prodshape impact <ID>`, optionally bounding the traversal by depth or restricting it to one direction, or asking for the consumer files as well.

## Preconditions

- The repository contains a product model in which the artifact exists.

## Main Flow

1. The engineer runs `prodshape impact <ID>` with any depth or direction options.
2. The product graph is traversed deterministically from the artifact.
3. Connected artifacts are reported, distinguishing direct from transitive connections and incoming from outgoing relationships.
4. The same input always yields the same result: the analysis is repeatable anywhere.

## Alternative Flows

- Consumer files requested: the product also lists the specifications, code and tests that cite the artifact or one its change puts in question, each with the reason it is listed. The engineer reads them and decides which need a change.
- Semantic interpretation: the AI Assistant takes the structural result as input and reasons about what the connections mean for the intended modification — a separate, explicitly AI-assisted activity layered on top of the deterministic traversal.

## Failure Conditions

- Unknown ID: the command reports that no artifact carries that ID and performs no traversal.

## Postconditions

- The engineer holds a deterministic map of everything structurally connected to the artifact.
- Consumer files, when listed, are leads: a listed file may need no change, and a file that cites nothing is not listed.
- No semantic claim has been made: structural impact says what is connected, never whether or how the connected artifacts must change. That judgment belongs to the semantic analysis and, ultimately, to humans.
- The repository state is unmodified.
