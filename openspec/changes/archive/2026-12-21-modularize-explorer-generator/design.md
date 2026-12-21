<!-- pdac-scope: cited -->

## Context

See proposal.md for the motivation. Today `src/packages/core/src/explorer.ts` has four parts:

| Part | Lines | Shape |
| --- | --- | --- |
| Theme | 29–188 | Exported constants (`kindOrder`, `kindLabels`, `kindColors`, tokens, `lightBlock`, `darkBlock`, classes). `evidence-coverage-html.ts` imports some of them. |
| Stylesheet | 189–792 | One template string `style`. |
| Icons and client | 793–3898 | `kindIconPaths`, then `script = String.raw\`…\``with`/_KIND_ICONS_/` replaced and the result trimmed. The script is one IIFE: every section shares its closure (`state`, `byId`, `el`, `go`, …), and its sections are marked by `/* ---- name */` comments. |
| Assembly | 3900–4370 | Payload, aggregate and grid helpers, `buildExplorerHtml`. |

`explorer-evidence.ts` (recorded test results) already sits beside it as a module.

The generated page must not change by one byte.

<!-- pdac:cite id="FR-EXPLORER-PAGE" digest="sha256:dc0ccf35fd846017719333c78c91f103d4b080540aecdf7574d7f256ba862a34" -->
<!-- pdac:cite id="QR-DETERMINISM" digest="sha256:96900884875f14787927c8bc1d20f1c1e083171167609ec1b754dfb097610409" -->

## Goals / Non-Goals

**Goals:**

- Every file under about 700 lines, with one responsibility.
- Byte-identical output, proved by a test that ran green before the first move.
- Direct unit tests for the server helpers.

**Non-Goals:**

- Typing, linting or bundling the client code.
- Any visual or behavioural change, which belongs to #339.
- Renaming client variables or reordering client code.

## Decisions

### 1. Characterization by hash, with a deliberate update path

`src/packages/core/src/explorer/output-stability.test.ts` builds the page for fixed inputs and compares sha256 digests with a committed JSON file (`output-stability.json`). The inputs are:

- the `examples/shop` model (not this repository's model, which every product change would move);
- the evidence-coverage fixture, with and without evidence;
- a minimal model, with a fixed revision and product name.

It also hashes the stylesheet and the client script separately, so a failure says which part moved.

When a later change alters the page on purpose, `UPDATE_EXPLORER_PINS=1 pnpm vitest run …/output-stability.test.ts` rewrites the JSON, and the diff shows that it was refreshed.

- **Alternative, committed golden HTML files:** rejected. They are about 700 KB each, and a diff of minified-looking HTML gives a reviewer nothing a hash does not.
- **Alternative, comparing with the output of `main` at test time:** rejected. It needs a second build of the old code.

### 2. Client chunks are string modules concatenated in the current order

`src/packages/core/src/explorer/client/` holds one file per existing section, each exporting one `String.raw` literal. The section boundaries are the existing `/* ---- */` comments, grouped to keep files cohesive:

- `core` (prelude and icons)
- `routing`
- `presentation`
- `catalog` (master list)
- `reader` (detail)
- `maps` (layout, plain-language verbs, lighting)
- `cards`
- `overview-map`
- `focus`
- `columns`
- `map-events`
- `search` (ranked search and dialog)
- `entry-points` (Overview)
- `init` (render and init)

`client/index.ts` joins them with no separator, applies the `/*KIND_ICONS*/` splice and `trim()`, exactly as today, and exports `clientScript`.

All chunks still run in the one IIFE scope, so no variable needs to be passed between them. The order is a hard dependency: `var` declarations and function expressions are evaluated top to bottom. A comment in `index.ts` says so.

- **Alternative, real modules with exports bundled by tsup:** rejected for this change. It changes the bytes and the build, and it would need every closure variable threaded through. It is the natural next change once the files are separate.

### 3. Server modules

| File | Content |
| --- | --- |
| `explorer/theme.ts` | Kind order, labels, colours, tokens, status colours, `lightBlock`, `darkBlock`, kind and status classes, `kindIconPaths` |
| `explorer/style.ts` | `style` |
| `explorer/data.ts` | `sortedByKind`, `metaValue`, `metaPairs`, `shiftHeadings`, `textLines`, `explorerDataJson` |
| `explorer/overview.ts` | `token`, `kindAggregate`, `kindAggregateRows`, `kindGrid`, `mapBox` |
| `explorer/evidence.ts` | Today's `explorer-evidence.ts`, moved |
| `explorer.ts` | `ExplorerOptions` and `buildExplorerHtml`, plus re-exports of the theme |

`explorer.ts` stays at its path, so `index.ts`, `evidence-coverage-html.ts` and the tests keep their imports.

### 4. Hygiene guard covers every chunk

`tests/conformance/source-hygiene.test.ts` today finds one `const script = String.raw\`` in `explorer.ts`. It will scan every file in `explorer/client/`and check that each`String.raw`literal holds no backtick and no`${`. That is the quiet-interpolation risk the guard documents.

Authored content still reaches the page through the same escaping, `escapeHtml` and the payload's `<` escape, and through the same client functions, which keep their bodies byte for byte.

<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:8347b1fa2d7ac7064fdfc47c4a85ac46eea30c3f83c989bebde48c6d5b52382e" -->

## Risks / Trade-offs

- **[A chunk boundary drops or duplicates a newline]** → The script hash fails at once. Each move is one commit, run against the test.
- **[The pins hide a real regression after the refactor]** → They only say that bytes changed. The behavioural tests (`explorer.test.ts`, `graph-evidence.test.ts`) still judge behaviour, and an update needs an explicit environment variable.
- **[Cross-platform line endings]** → Sources are LF and Prettier enforces it. CI runs the test on Linux, macOS and Windows.
- **[Client chunks remain untyped strings]** → This is accepted and named as the follow-up. The split makes that follow-up incremental.

## Migration Plan

One pull request, in this commit order:

1. the characterization test;
2. unit tests for the helpers;
3. the theme and stylesheet;
4. the data and Overview modules;
5. the evidence module;
6. the client chunks;
7. the hygiene test.

Every commit keeps `pnpm verify` green. Rollback is a revert: nothing outside the package changes.
