# Citing from tests and code

A citation beside a test or a source file says that a person or an agent tied that file to a product artifact. When the artifact changes, `prodshape impact <ID> --consumers` lists the file as worth reading. It does not say that the behaviour is implemented or that the test passes.

## Where the citation goes

In `<name>.citations.yml` beside the file: `refunds.spec.ts` has `refunds.spec.citations.yml`. The sidecar is a separate file, so a rule against code comments does not apply to it, and the test or source file stays byte-identical. Always write it with the command, which reads the digest from the model:

```bash
prodshape cite --id SB-REFUND --to e2e/refunds.spec.ts
prodshape cite --id FR-REFUND --anchor S2 --to e2e/refunds.spec.ts
```

Two files that differ only in the extension would share one sidecar. When that happens and they do not share the artifact, tell the engineer instead of citing.

## Which files

Work in this order and stop where the engineer asked you to:

1. End-to-end and acceptance tests. They check behaviour a product person would recognise.
2. Other tests that check a business rule or a requirement.
3. Source files where a rule or requirement is decided, such as the function that computes a refund limit.

Leave out configuration, wiring, generated files and helpers. A file that every feature goes through leads a reviewer nowhere.

## Choosing the artifact

- Read what the test asserts, not only its title.
- Follow existing references first: a tag naming a specification scenario leads to a requirement that already cites artifacts. Check that the test covers each of them before you cite it; a requirement can cite more than one test does.
- Cite the most specific artifact: the structured behaviour or the scenario anchor before the whole requirement, and the rule itself when the test checks its parameter.
- When no artifact fits, leave the file uncited and list it for the engineer. It may be behaviour the definition lacks.
- When the file contradicts the artifact, do not cite it. Report the conflict.

## When a sidecar is stale

The artifact changed after the file was tied to it. Read the file against the new text. If they agree, run the same `cite --to` command again. If they do not, the file needs a change: report it, and leave the citation stale until that is done.

## Handover

List the files cited with their artifacts, the files left out with the reason, and the conflicts. End with the output of `prodshape citations verify .`.
