# Retiring our specs

ProductShape kept permanent OpenSpec specs beside its own product model. In December 2026, before releasing the [single-source mode](single-source.md), we used it to retire them. This page is the audit: where we started, what we found, where we ended and what it cost.

## Before and after

|                                                                | Before | After |
| -------------------------------------------------------------- | -----: | ----: |
| Permanent specs                                                |     17 |     0 |
| Finished changes that still had their documents                |      1 |     0 |
| Scenarios in specs                                             |    285 |     0 |
| Active product artifacts                                       |     89 |    89 |
| Artifacts that a test cites                                    |      0 |    44 |
| Differences between specs and model that somebody had recorded |      0 |     – |

The first row of the last column matters less than the last row. Every spec cited the model, every citation was valid, and nobody had recorded a single difference.

## Where the content went

The specs had 438 parts.

| Destination                                  | Parts |
| -------------------------------------------- | ----: |
| The product model                            |   318 |
| The architecture and other lasting documents |    49 |
| An issue                                     |    15 |
| Dropped, with a reason                       |    56 |

Most dropped parts were placeholders, history, or a description of what a workflow file already shows.

`git show 8fb6f23 -- .product/spec-retirement` has the destination of each part. Each spec was then removed in a commit of its own.

## What we found

**The model did not say everything.** 104 parts described something that the model left out. We added what the product really does, in 23 artifacts, through the Product Change `CHG-SPEC-KNOWLEDGE`. Rules that belong to the PDaC specification stayed there.

**The model was wrong twice.** It said that initialization stops and asks before it keeps an existing file, and the product keeps the file and continues. It also offered search as a way out of an unknown address, and the page offers the list. In both cases the spec and the product agreed.

**The product was wrong, and is fixed:**

- `doctor` approved a repository whose configuration named an integration that was not installed.
- `fix --filenames` renamed some files and then said that no rename could run.
- The order of generated output followed the language of the machine.
- The exploration skill did not end with the offer that the model requires, and did not say to use business language.
- The manifesto allowed an exception for the first baseline that the rules forbid.
- 16 links in the documentation led nowhere, and the link check did not look at them.

**Still open:** the public site and the portal (#367), a selection budget for the Explorer (#368), repository checks that are missing or never fail (#369) and tests (#366).

## What the tests cover

Of the 318 parts in the model, 93 have a test that checks all of them, 185 have a test that checks some of the outcomes, and 40 have none. The missing checks are in #366.

We found them by reading the tests. We did not write the missing tests or break the code on purpose, which is the step where DomusMind found most of its defects. So this migration probably missed some.

## What it changed in the tool

- A test can cover only a part of a behaviour. `specs record` accepts the test together with a reason, and now the skill and the help say so.
- Some rules belong to a document that is not the architecture, such as a release guide or an external standard. The `architecture` destination accepts any lasting document, and the guide says so.
- The records are YAML files that a format check can reject. The guide says to leave them out.
- Recording 438 parts took almost five minutes, because each command reads the repository again. It does not matter when a person works on one requirement at a time.

## How we did it

Seven agents compared the specs with the model, the code and the tests, and only wrote plans. A script checked that every quote and every test name in the plans existed, and we read a random sample of 14 equivalences against both texts. All 14 were right. Four agents then wrote the missing text, and we reviewed every sentence.

The first comparison took about ten minutes, with the agents working at the same time. That is fast because the specs cited the model, so the agents knew where to look. A repository whose specs cite nothing needs more time.

We retired all the specs in one piece of work because it was our own repository and one owner answered for it. The skill does not work that way. It takes one spec at a time, and we recommend it.
