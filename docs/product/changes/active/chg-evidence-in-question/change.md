---
id: CHG-EVIDENCE-IN-QUESTION
type: product-change
title: Show beside a recorded result when a live change questions its entry
status: draft
base-revision: 'ef05aa9'
operations:
  add:
    - SB-PASSING-BEHAVIOUR-IN-QUESTION
  modify:
    - FR-EVIDENCE-COVERAGE
  remove: []
---

## Problem

The evidence coverage view shows the state of each verification entry from recorded results. A Structured Behaviour can pass while a live Product Change is changing it, or while that change still has an open question about what it should say. In a pilot, a defect hid in a behaviour whose example did not say which day a monthly rule falls on while its weekly test passed. The view showed Passing, and nothing told the reader that the meaning was undecided.

## Intended Product Outcome

An entry whose Structured Behaviour or requirement a live Product Change modifies carries a note beside its state that names the change, marked when the change has an open question. The state, the counts and every total stay exactly as the specification defines them.

## Rationale

A recorded pass and an undecided meaning can both be true, and a reader needs both. A new state would break the coverage states the specification defines, and changing a state because of a change would mix what results recorded with what the definition is doing. A note beside the state keeps both facts visible and apart.

Decided in review: the note appears in the evidence coverage view only. The Product Explorer, which shows the same results, stays as it is for now, because carrying the note there touches several of its requirements.

The note shows only what a live change records. In the pilot case, nobody had opened a change, so the note would have shown nothing. It works together with `CHG-CHANGE-BEHAVIOUR-IMPACT`, under which whoever finds a case a Structured Behaviour leaves undecided opens a draft change for it; without that rule, the gap stays invisible here.

Every live change that modifies an entry gets the note, not only those with open questions, because the meaning is about to change either way; the open question is marked because it is the more urgent case. This matches what the pull request report lists as put in question.

## Affected Product Areas

The evidence coverage view, in every format it produces.

## Open Questions

None.

## Product Acceptance

A reader of the accepted definition can tell that an entry a live change modifies carries a note naming the change, that the note is marked when the change has an open question, and that no state, count or total changes because of it.

## Out of Scope

New coverage states, any change to the PDaC specification, the pull request report, and the Product Explorer.
