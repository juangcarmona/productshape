---
id: BR-SDD
type: business-rule
title: SDD frameworks cite product knowledge but do not own product semantics
status: active
applies-to:
  - BC-DELIVERY-INTEGRATION
---

## Rule

SDD frameworks consume canonical product knowledge through citations that bind their documents to the product model and configuration that informs through the framework's own surface, retain native ownership of their own specification, design, task and verification artifacts, MAY report questions and contradictions back, and MUST NOT silently rewrite canonical product knowledge.

A repository MAY decide that its product model is the only permanent description of behaviour. An SDD framework then keeps its specs only as drafts of unfinished work, and the product MAY delete a permanent spec when a person asks for that spec by name and each of its parts has a recorded place.

## Rationale

An SDD framework is excellent at driving one implementation increment from spec to verified code, but its artifacts are scoped to that increment and expressed in its own conventions. If SDD artifacts could redefine product semantics, the product definition would fragment across framework-specific formats and the canonical model would stop being canonical. The citation boundary keeps both sides strong: the product model supplies stable canonical text whose identity and digest a consumer document can pin, and the SDD framework works natively; its proposals, specs and tasks are never mirrored into or overwritten by the product side. Feedback still flows, but as explicit questions and contradictions that a human resolves through the change process, never as silent edits.

A spec that outlives its increment becomes a second description of the product, and it drifts from the first. Some teams accept that cost. Others decide not to, and that decision belongs to them, never to a tool. Deleting a spec they named does not redefine what the framework owns: it ends a document whose content already lives elsewhere.

## Examples

- Product knowledge reaches an OpenSpec increment through citations: the OpenSpec documents cite the product artifacts they derive from by id and digest, and PDaC authority context and citation rules arrive through the framework's own configuration surface. OpenSpec keeps full native ownership of its proposal, specs and tasks.
- During implementation a developer discovers that two active business rules contradict each other for an edge case. The contradiction becomes input to a Product Change on the product side; the SDD framework never patches the rules itself.
- An SDD tool proposes rewording a domain term to match its spec language. The rewording is raised as feedback on the product side; nothing in the canonical model changes until a Product Change says so.
- A team decides to keep no permanent specs. The spec of an issue is written, used and deleted when its last task is done. A spec from before the decision stays until a person has placed each of its parts and asks for its removal.

## Exceptions

None.
