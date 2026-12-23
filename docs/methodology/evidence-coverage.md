# What the evidence coverage view is and is not

> Available since `@prodshape/cli@0.28.0`. See the [command reference](../specification/evidence-coverage.md).

Stakeholders often ask which parts of a product are implemented. PDaC deliberately records no authored implementation status ([RFC 0004](https://github.com/product-definition-as-code/spec/blob/main/rfcs/0004-delivery-model-reset.md)), so the model cannot answer. The evidence coverage view answers a narrower question from data the product already reads: **which verification entries have recorded test results, and what do those results say?**

## What it is

- A **report of recorded test results**. An external provider ran something and recorded an outcome (`passed`, `failed` or `inconclusive`) and a level, citing a requirement or a Structured Behaviour at a digest. The view relates those records to the scenarios they support.
- **Per verification entry.** One scenario, one state: Passing, Failing, Outdated or No evidence.
- **Derived and read-only.** It is computed from the repository and the evidence documents you name, written to nowhere unless you ask for a file, never stored as product state and never a precondition for apply or acceptance.
- **Honest about disagreement.** A current failure is shown next to a current pass. Evidence carries a revision, not a time order, so no result supersedes another.

## What it is not

- **Not proof.** It records which external claims exist. It does not prove that a test ran, that behaviour is implemented or that the intent was correctly verified. A passing test can verify the wrong meaning. For that reason the page and the text output never say "implemented", "complete" or "proof".
- **Not a verdict on a requirement.** A requirement or a Use Case shows counts of its entries ("2 of 3 scenarios passing, 1 failing") and a stacked bar. It has no state, score or percentage, because the specification forbids combining entries, outcomes or levels into one figure: two passing trivial scenarios do not offset one failing important one.
- **Not inferred.** An unanchored citation of a requirement does not support its anchored scenarios, and a citation of a requirement does not support the Structured Behaviours it references. One broad test must not make every scenario look supported. Such a citation is reported as a requirement-level result instead.
- **Not part of the Product Explorer.** `FR-EXPLORER-PROJECTIONS` allows exactly three maps and no colour that implies maturity the model does not record, and `FR-EXPLORER-BUSINESS-LENS` forbids showing what the Explorer does not carry. The page is generated apart and links back to the Explorer.
- **Not a coverage percentage of the product.** Draft and deprecated artifacts are shown in their own groups so that a model that is mostly draft does not look mostly untested.

## Reading the states

| State | Read it as |
| --- | --- |
| Passing | A current recorded pass, and no current recorded failure. |
| Failing | A current recorded failure or inconclusive result, whatever else passed. |
| Outdated | Results exist, but they cite an older version of the artifact, so they say nothing about it today. |
| No evidence | No result supports this entry. That can mean untested, or that the recorder cannot cite this entry. |

Input quality decides everything. With no evidence document every entry is No evidence. Evidence recorded at another commit than the model is the most frequent cause of a misleading view, so the report says when the revisions differ. A recorder that finds only Structured Behaviour IDs cannot support inline requirement entries, and they will show No evidence.

## Vocabulary

This view reports "recorded test results". The Business Lens labels a declared Structured Behaviour differently, and issue #338 tracks settling one vocabulary for "declared example", "linked verifier" and "executed result" across both. Until it is settled, do not read a state here as saying a scenario is "proved by" anything.
