# Citing from code and tests

> **Unreleased.** `cite --to` and `impact --consumers` are not in a published CLI yet.

When a product artifact changes, the first question is what to look at. `prodshape impact` answers it inside the product definition. With citations beside the code and tests, it answers it for the repository too:

```bash
prodshape impact BR-REFUND-001 --consumers
```

```text
  files to review (3):
    Leads to review, not a verdict: a listed file may need no change, and a file that cites nothing is not listed.
    specifications and documents (1):
      openspec/specs/refunds/spec.md  cites BR-REFUND-001
    code (1):
      src/refunds.mjs  cites BR-REFUND-001
    tests (1):
      tests/refunds.test.mjs  cites FR-REFUND-REQUEST (put in question), cites SB-REFUND-001 (put in question)
```

## The sidecar

A code or test file cites from `<name>.citations.yml` beside it. `refunds.mjs` has `refunds.citations.yml`:

```yaml
citations:
  - id: BR-REFUND-001
    digest: sha256:6db0e969200a2dcb4b69f5d237e0089bd6a9af6fb81a030520a8afafd9374c92
```

It is a separate file, so a rule against code comments does not apply to it. Comments inside source files are not read as citations.

Write it with the command, which reads the digest from the model and does not touch the source file:

```bash
prodshape cite --id BR-REFUND-001 --to src/refunds.mjs
prodshape cite --id FR-REFUND-REQUEST --anchor S2 --to tests/refunds.test.mjs
```

The second run for the same artifact and anchor updates the digest. Other entries stay as they are. `--dry-run` prints the sidecar instead of writing it. A sidecar that does not parse is reported and left alone. The command refuses a Markdown or YAML file: those carry the citation in a comment of their own.

## What to cite

Start with end-to-end and acceptance tests, then other tests of a rule or requirement, then the source files where a rule is decided. Cite what the file checks or decides, and nothing else. A file that cites twenty artifacts appears in every review and helps in none.

`/product:bind` can do this for an existing repository when you ask it for tests or code.

## What `--consumers` lists

- Files that cite the artifact itself.
- Files that cite an artifact its change puts in question: the same one-step set the command prints first. It does not follow the whole graph, because in a connected model that reaches almost everything.
- With `--code <path>` and `--tests <path>`, files there that only mention one of those IDs, such as a test tagged `@behaviour:SB-REFUND`. A mention has no digest, so it is a weaker lead.

`--depth` and `--direction` do not change this list. Archived OpenSpec changes are counted and not listed. `--format json` adds a `consumers` object to the report; without the option the output is what it was.

The list is a starting set. A listed file may need no change, and code that cites nothing is not in it.

## Keeping it current

`prodshape citations verify .` checks every citation, sidecars included. `--provider openspec` and `--provider speckit` cover only the documents of those frameworks.

When an artifact changes, its citations become stale. Read the file against the new text and run `cite --to` again when they agree. Refreshing without reading removes the only signal that somebody should have looked.
