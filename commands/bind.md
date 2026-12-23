# /product:bind

Bind existing SDD consumer documents to the accepted Product Definition.

Use the `bind-consumers` skill.

- Confirm the baseline validates first (`prodshape validate`), then enumerate the population: `prodshape citations verify --provider <openspec|speckit> --format json`.
- Per current document: find the governing artifacts (model reading widened with `prodshape impact`), emit citations with `prodshape inspect` + `prodshape cite`, and declare `pdac-scope: cited`. Never write a payload by hand.
- A conflict between a document and the model is drift: record `<!-- pdac-drift ... -->` and present it; never fix it quietly. Exemptions (`pdac-scope: none`) are written only with the user's approved reason.
- When the user asks for tests, end-to-end tests or code: record citations in the sidecar beside each file with `prodshape cite --id <ID> --to <file>`, following the skill's `references/code-and-tests.md`. Never add comments to the files.
- Done when provider verification reports every current document bound or exempt and every citation current. Stop at the handover; committing and pull requests are the user's call.
