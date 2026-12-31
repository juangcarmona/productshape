---
id: CHG-RECOVER-PROVENANCE
type: product-change
title: Classify per-claim evidence labels before a recovered model is accepted
status: draft
base-revision: 'ef05aa9'
operations:
  add:
    - FR-RECOVER-LABELS
    - SB-RECOVER-LABEL-CLASSIFIED
  modify:
    - UC-RECOVER
  remove: []
---

## Problem

The recovery skill asks the assistant to label each claim in a candidate's body as observed or inferred, and recovered models also carry claims labelled as decided in answer to a recovery question. Nothing removes those labels before the model is accepted, so they stay in the canonical artifacts. A citation pins an artifact by a digest of the whole file, so every later edit of a label, such as correcting a source or retiring a spec it names, makes every citation of the artifact stale although its meaning did not change. In a pilot, inline notes naming one spec about to be retired were found in dozens of model files. The notes also mix three things: where a claim came from, defects of the existing system, and decisions.

## Intended Product Outcome

Per-claim labels are a review aid that lives only while the initial change is under review. At handover the assistant lists every label still in a candidate body and proposes a class for each: evidence, which is written claim by claim to an evidence record in the initial change's directory and summarised in `provenance`; a defect, which becomes an issue; or a decision, which becomes plain reasoning in the body. The engineer confirms each class before approving. The accepted model carries the reasoning and no per-claim labels.

## Rationale

The labels help the engineer judge a recovered candidate, and nobody cites a candidate before it is accepted, so they cost nothing during review. They become a cost only in the accepted model, where the whole-file digest ties them to every citation. Classifying them at handover keeps their value and removes the cost, without any change to the PDaC specification or to the digest.

Decided in review: finding the labels is the assistant's job, using the fixed vocabulary `observed`, `inferred` and `decided`, and any note it cannot tell apart from a label is listed as a doubt. Labels are written in prose, so a deterministic search would need a fixed syntax that recovered models do not have.

Decided in review: a model already accepted with labels keeps them until a re-pin exists that can prove only labels changed. Its cleanup is then an ordinary Product Change whose citations are re-pinned in the same pull request, instead of going stale.

Decided in review: the detail of evidence labels goes to an evidence record inside the initial change's directory, which apply archives with the change. The recovery session record lives in generated output that version control does not keep, so the detail would otherwise be lost.

Three classes instead of one move because a defect and a decision are not evidence: moving them into `provenance.source` would lose the defect and flatten the support of many sentences into one string. `UC-RECOVER` already keeps in the body the reasoning the contract does not carry; this change keeps that and only takes the labels out.

## Affected Product Areas

Brownfield recovery: the handover of the initial change and what a recovered model looks like once accepted.

## Open Questions

None.

## Product Acceptance

A reader of the accepted definition can tell that per-claim labels may appear only in candidates under review, that the assistant lists and classifies them at handover, that the engineer confirms each class, what happens to each class, and that the accepted model keeps its reasoning without labels.

## Out of Scope

Re-pinning citations, a digest that ignores provenance, any change to the PDaC specification, the structure of the recovery session record and the format of the change's evidence record, and cleaning up models that were accepted with labels.
