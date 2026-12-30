---
name: retire-spec
description: Retire one permanent spec (OpenSpec or Spec Kit) by comparing it part by part with the product model, the architecture, the code and the tests, and recording where each part went; use when a repository wants the product model to be its only permanent description of behaviour.
---

# Retire Spec

## Purpose

Take one permanent spec out of the repository without losing behaviour or decisions. The CLI divides the spec into parts, records where each one went and refuses to delete it early (`prodshape specs`). This skill owns the judgement: what each part means, whether the model already says it, and what the code really does.

A spec that disagrees with the model is the reason for this work, so expect to find defects. Most of them appear when a test has to check every outcome of a behaviour, not when two texts are compared.

## When to use

- The engineer names a spec to retire, or asks to continue one.
- `prodshape doctor` says that the repository keeps permanent specs, and the team wants to do something about it.

Work on one spec. If the engineer asks for all of them, explain that a review of hundreds of specs at once is not a review, and offer the first one.

Not for a repository without a product model: recover one first with the `recover-product` skill.

## Required inputs

- A product model that validates with zero errors (`prodshape validate`).
- One spec name. Without a name, run `prodshape specs next`, say which spec it proposes and why, and ask. Never start before the engineer confirms.

## Files to read

- `references/many-specs.md`: how to sort the specs first. Read it when most specs are not sorted.
- `references/frameworks.md`: what a spec is in OpenSpec and in Spec Kit, and where its parts usually go.
- The documents of the spec, and the ones of the specs that `prodshape specs show` lists as similar.
- The product model, the architecture documents, the code and the tests that the parts lead to.

## Deterministic commands

- `prodshape specs status [--all]`: the specs of the repository, by area.
- `prodshape specs next`: one proposal with its reason.
- `prodshape specs show <name> [--pending]`: the parts, the artifacts each one names, and other specs that use similar words.
- `prodshape specs show <name> --part R3.*`: the text of a requirement with its scenarios.
- `prodshape specs sort <name...> --as product|engineering|duplicate|obsolete [--reason <text>]`: what a person said a spec is.
- `prodshape specs record <name> --part <ids> --as model --ref <ID> --test <file>`: the part is in the model, and that test cites it. When a test checks only a part of it, name the test and say what it leaves out with `--reason <text>`. Use `--untested <reason>` only when no test applies or its issue exists.
- `prodshape specs record <name> --part <ids> --as architecture --ref <document>` (the architecture or any other lasting document, such as a release guide or a reference of an external standard), `--as issue --ref <url>` or `--as dropped --reason <text>`.
- `prodshape specs remove <name> [--dry-run]`: delete the spec when nothing is pending. It prints a table for the pull request.
- `prodshape cite --id <ID> [--anchor <scenario>] --to <test file>`: record what a test checks.

## Reasoning procedure

1. Run `prodshape specs show <name>`. Read the whole spec once, and the specs it lists as similar.
2. Take one requirement at a time, with its scenarios. For each scenario, find the artifact that says the same: the names in the output are hints, and the search in the model is yours. Compare the whole Given, When and Then. A similar title proves nothing.
3. Read the text around the scenarios sentence by sentence. A few words can hold a rule that no scenario repeats.
4. Decide each part:
   - **The model says it.** Read the code and the test. If a test checks every outcome, record its citation and then the part. If no test does, write one, or open an issue when the engineer prefers it. Break the code on purpose to see the test fail.
   - **The model does not say it, and the product does it.** Put it in a Product Change, with the `analyze-product-change` skill. Record the part after the change is applied.
   - **The spec and the model disagree.** Read the code to learn what the product does today. Show the engineer the three versions and ask. Do not assume that the model is right because it is canonical, or that the newest text is right because it is newer.
   - **The product does not do it.** It is a defect or something never built. Open an issue, or ask for one, and record the part there.
   - **It says how the software is built.** Move what is worth keeping to the architecture. Drop what the code already shows.
   - **It is outdated, or it is about the spec itself.** Drop it and say why.
5. Record each requirement as you finish it, and commit the progress. Stop when you must: `--pending` shows the next person where to continue.
6. When nothing is pending, run `prodshape specs remove <name> --dry-run`. Show the engineer the table, the defects and the decisions, and ask for the removal.
7. After the approval, run it without `--dry-run`. Then search for links to the deleted path, and run `prodshape specs check` and `prodshape citations verify .`.

## Two specs that disagree

Framework folders often hold one spec for each feature, so two of them can describe the same behaviour at different times. Show both texts and what the code does. A person decides which one is right. Record the decision in the reason of the part that lost.

## Allowed modifications

- `.product/specs.yaml` and `.product/spec-retirement/`, only through `prodshape specs`.
- Tests of product behaviour, and their citation sidecars.
- The architecture documents that receive a part.
- Links to the deleted spec.
- The spec itself, only to delete it with `prodshape specs remove`.

## Forbidden actions

- Retiring more than one spec in a run.
- Editing the text of a spec so that it agrees with the model or the code.
- Editing `docs/product/model` outside a Product Change.
- Fixing a disagreement without telling the engineer.
- Recording a part as in the model because an artifact has a similar title.
- Citing an artifact from a test that does not check it, or using `--untested` because writing the test is work.
- Dropping a part because it is hard to place.

## Human approval points

- The spec to work on, when the engineer did not name it.
- What kind each spec is.
- Every product decision: a contradiction, new behaviour in the model, behaviour that is given up.
- The removal.

## Expected outputs

- One spec fewer, or its recorded progress.
- For the pull request: the table of what the spec leaves behind, the defects found with their state, and the decisions of the engineer.

## Completion checks

- `prodshape specs check` passes and the spec is not in `.product/specs.yaml`.
- `prodshape validate` reports zero errors, and `prodshape citations verify .` has no new problem.
- The tests named in the records ran and passed.
- Nothing links to the deleted path.
- The handover happened. Nothing was merged by you.
