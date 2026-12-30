---
id: CHG-SINGLE-SOURCE-SPECS
type: product-change
title: Let a repository keep the product model as its only permanent description of behaviour
status: applied
base-revision: '9871524'
operations:
  add:
    - UC-SPECS-RETIRE
    - FR-SPECS-SINGLE-SOURCE
    - FR-SPECS-RETIRE
  modify:
    - BR-SDD
    - FR-DOCTOR
    - FR-OPENSPEC
    - FR-SPECKIT
  remove: []
---

## Problem

A repository that keeps permanent specs beside its product model describes the same behaviour twice. The two descriptions grow apart, and nobody notices. In DomusMind, retiring the spec of one area uncovered eight defects, and the spec had recorded one of them. Most of them appeared when a test had to check every word of a behaviour, not when the texts were compared.

ProductShape can bind a spec to the model with citations, but it cannot help a team that decides not to keep the spec. Its guidance still asks for one.

## Intended Product Outcome

A Repository Maintainer sees that the repository keeps permanent specs and what that risks. They can turn on a mode in which the product model is the only permanent description of behaviour. From then on a check refuses new permanent specs, and the ones that exist are retired one at a time, without losing behaviour or decisions.

A spec stays useful during the work on an issue. In this mode it is a draft that is deleted when the work ends.

## Rationale

The mode is a choice, because a team without a complete model still depends on its specs. One setting has three states: not decided, on, and off. Two settings would allow combinations that mean nothing.

Existing specs are recorded in a list that can only get shorter. A team can then turn the mode on the first day, with hundreds of specs, instead of waiting until the last one is gone.

Specs are retired one at a time because a repository can hold hundreds, and one alone can hold two hundred scenarios. Nobody can review more than that with care.

## Affected Product Areas

Delivery integration: the boundary with SDD frameworks, the OpenSpec and Spec Kit integrations, and the health report. The product model, Product Changes and the citation contract do not change.

## Open Questions

None.

## Product Acceptance

In a repository with OpenSpec and Spec Kit specs, the packaged CLI shows the notice, turns the mode on, refuses a new permanent spec and a changed one, accepts a draft spec of unfinished work, records the outcome of each part of one spec, and removes that spec only when no part is pending.

## Out of Scope

Kiro and any other framework without a ProductShape integration. Judging whether a spec and the model mean the same. Removing specs that nobody reviewed. Turning the mode on by default.
