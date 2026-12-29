# `prodshape citations coverage`

> Available since `@prodshape/cli@0.29.0`.

```bash
prodshape citations coverage --code src --tests tests
```

It lists the product artifacts that something outside the product definition refers to, and the ones that nothing does. Use it to find what to check next. An artifact that nothing cites may not be built yet, or may be built and never cited. A person has to look: cite it, or take it to the backlog.

The command is derived and read-only. It writes nothing to the repository and is never a precondition for validation, apply or acceptance.

## Options

| Option | Meaning |
| --- | --- |
| `--format <format>` | `text` (default), `json` or `markdown`. |
| `--status <statuses>` | Artifact statuses to include, comma-separated. Default `active,draft`, counted apart. |
| `--kind <kinds>` | Artifact kinds to include, comma-separated. Default: `use-case`, `functional-requirement`, `quality-requirement`, `business-rule`, `constraint` and `structured-behaviour`. |
| `--code <path>` | Source files where artifact IDs are looked for. Repeatable. Relative to the repository root. |
| `--tests <path>` | The same for test files. A file under both is a test. |
| `--root <dir>` | Product repository root, as for the other commands. |

## States

| State | Rule | What to do |
| --- | --- | --- |
| Cited in code or tests | A current citation for a source or test file, usually in the sidecar beside it. | Record its test results, if it has none. |
| Cited, stale | It has citations and none is current: the artifact changed after they were written. | Review what cites it. |
| Mentioned in code or tests | Its bare ID is in a file under a `--code` or `--tests` path, for example a `@behaviour:SB-EXPIRED-LINK` tag on a test. | Turn the mention into a citation. |
| Cited in documents only | Current citations, all in specifications or other documents. | It is specified. Check whether it is built. |
| Not cited | None of the above. | Check the product: cite it, or take it to the backlog. |

The states are decided in this order, and each artifact has one. The JSON and the Product Explorer list every file that cites or mentions it, with its origin.

- A citation in a sidecar speaks for the file beside it, so `src/refunds.citations.yml` is reported as `src/refunds.ts`. The sidecar is found wherever it is, also without `--code` or `--tests`.
- A file is a test when it is under a `--tests` path, or when its path or name says so: `tests/`, `e2e/`, `*.spec.*`, `*.test.*`, `*Tests.*` or `*.feature`. Markdown is always a document, and YAML is one unless it is under a named path.
- Without `--code` and `--tests`, artifact IDs are not looked for in source files, so nothing is Mentioned.
- Citations are read from every Markdown and YAML document in the repository, whatever `citations.consumer-roots` says. Folders whose name starts with a dot are left out.
- Citations inside the product definition do not count. Neither do tampered or unresolved ones; the report says how many there are.
- A mention carries no digest, so it cannot be verified and never counts as a citation. Files over 1 MiB, binary files, Markdown, YAML, and the folders `node_modules`, `bin`, `obj` and `dist` are not searched.
- A state is never inferred from a related artifact. A use case can be Not cited while all its requirements are cited.
- When a model was recovered from the same specifications that now cite it, most artifacts are Cited in documents only from the start. That says they are specified, not that they are built.

## In the Product Explorer

`prodshape graph --format html --citations` adds the same report to the page, with the same `--code` and `--tests` options: counts on the Overview, a filter in the Catalog (`u=` in the address) and a Citations section in the Reader. The Overview, Focus and Columns maps get a **Citations** switch (`o=u` in the address) that puts one round mark on each artifact and a legend; the layout does not change and each bounded context on the context map carries a bar of the artifacts related to it, divided by state.

It combines with `--evidence`. The page then has both switches, Coverage for recorded test results and Citations, and only one can be on. Add `--evidence-status active,draft` to show results for draft artifacts too.

## In a pipeline

```bash
prodshape citations coverage --code src --tests tests --format markdown >> "$GITHUB_STEP_SUMMARY"
prodshape graph --format html --citations --code src --tests tests
```

## Exit codes

- `0`: the report was produced, whatever it says.
- `1`: the product model is invalid.
- `2`: invalid option, or a named path that does not exist.
