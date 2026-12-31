---
id: FR-RECOVER-LABELS
type: functional-requirement
title: Keep per-claim evidence labels out of the accepted model
status: draft
derived-from:
  - UC-RECOVER
  - BR-AI
  - BR-CANONICAL
verification:
  - id: S1
    scenario: While a recovered candidate is under review in the initial change, its body may label each claim as observed, inferred or decided
  - id: S2
    scenario: At handover the AI assistant lists every per-claim label still in a candidate body, with the class it proposes for it
  - id: S3
    scenario: A label that records evidence is written, claim by claim, to an evidence record inside the initial change's directory, is summarised in the candidate's provenance, and leaves the body
  - id: S4
    scenario: A label that describes a defect of the existing system is proposed as an issue and leaves the body
  - id: S5
    scenario: A label that records a decision becomes plain reasoning in the candidate body, without the label
  - id: S6
    scenario: The assistant never moves a label by itself; the engineer confirms each class before the initial change is approved
  - id: S7
    scenario: A note the assistant cannot tell apart from a label is listed at handover as a doubt for the engineer
---

## Requirement

During recovery, the AI assistant MAY label each claim in a candidate's body as observed, inferred or decided, so that the engineer reviewing the initial change sees which claim rests on what and which one a person decided. These labels are a review aid for the initial change and MUST NOT reach the accepted model.

Labels use only that fixed vocabulary. At handover, the assistant MUST search every candidate body for them and MUST list every per-claim label it finds, and MUST also list, as doubts for the engineer, any note it cannot tell apart from a label. The search is the assistant's job, not a deterministic check, because notes are written in prose. For each label it MUST propose one class:

- **Evidence**: the label says where a claim came from. Its detail, which claim of which artifact rests on which source, is written to an evidence record inside the initial change's directory, beside `change.md` and outside `proposed/`, and the candidate's `provenance` carries its summary. The label leaves the body.
- **Defect**: the label says the existing system does not do what the claim says. It is proposed as an issue for the engineer to open, and leaves the body.
- **Decision**: the label records a choice someone made. Its content becomes reasoning in the candidate body, as plain prose without the label.

The engineer MUST confirm each class before the initial change is approved. The assistant MUST NOT move, rewrite or drop a label without that confirmation, and MUST NOT flatten several labels into one `provenance.source` string, because that loses which claim each one supported.

The evidence record MUST survive the session: apply archives it with the initial change, so it stays in the change history, which is immutable once the change is accepted. It is not part of the model, so it adds nothing to any artifact's digest. The recovery session record under the generated-output root is not a durable place for it, because generated output is not kept in version control.

The reasoning the contract does not carry stays in the body, as `UC-RECOVER` already says. Only the per-claim labels leave it.

## Rationale

A citation pins an artifact by a digest of the whole file. A label in the body therefore ties every citation of the artifact to bookkeeping about where a claim came from: correcting a source, or removing a label once its claim is confirmed, makes every citation stale although the meaning did not change. In a pilot, inline notes naming one spec were found in dozens of model files, so retiring that spec would have sent all their citations stale for no change of meaning.

The labels are still worth writing during recovery. The engineer reviewing the initial change needs to see which claims were observed and which inferred, and nobody cites a candidate before it is accepted, so the labels cost nothing there. Classifying them at handover is the point where they stop being free.

Three classes are needed because the pilot showed that not every note is evidence. "The current code does not check this" describes a defect, and a defect belongs in a ticket where someone will act on it. "Decided: Q-0031" records a decision, and its content belongs to the artifact's reasoning. Moving every note into `provenance.source` would lose both, and would merge the support of many sentences into one string.

## Acceptance Scenarios

- A recovered business rule carries three labelled claims: two observed in code and one that says the code does not enforce the rule. At handover the assistant proposes the first two as evidence and the third as a defect. The engineer confirms; the body keeps the rule and its reasoning, the change's evidence record keeps the evidence, and the engineer has one issue to open.
- A candidate's body says a figure was decided in answer to a recovery question. The assistant proposes it as a decision, and the accepted body states the figure and why, with no label.
