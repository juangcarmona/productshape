# Sorting a repository with many specs

When most specs are not sorted, offer a first pass before the detailed work. Read the names and the opening of each spec, in batches of about twenty. Propose a kind for each one with a short reason, and record only what the engineer confirms.

- **product**: what the product does. The normal case.
- **engineering**: how the software is built or how the team works, such as commit hooks or deployment. Its content belongs in the architecture.
- **duplicate**: another spec or the model says the same. Name it in the reason.
- **obsolete**: what it describes no longer exists. Check the code before you propose it.

A spec that is not about the product can be settled in one step: `prodshape specs record <name> --all-pending`. Check first that no part of it holds product behaviour.
