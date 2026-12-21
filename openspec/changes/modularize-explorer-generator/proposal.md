<!-- pdac-scope: cited -->

## Why

`src/packages/core/src/explorer.ts` generates the Product Explorer, and it has grown to 4,370 lines in one file. That file holds three different things:

- the theme: tokens, kind colours and icons (about 180 lines);
- the stylesheet, as one string (about 600 lines);
- the client application, as one `String.raw` literal (about 3,080 lines) that no compiler, linter or test reads as code.

Every Explorer change edits the same file, so reviews are hard and conflicts are likely. Issue #339 (Explorer visual cleanup) and phase 2 of #344 (map overlay) are next, and both would land on this file. Splitting it first, without changing what it generates, makes those changes smaller and safer.

The page must stay deterministic and self-contained: identical model content gives a byte-identical file. This refactor must not change a single byte of the generated page.

<!-- pdac:cite id="FR-EXPLORER-PAGE" digest="sha256:dc0ccf35fd846017719333c78c91f103d4b080540aecdf7574d7f256ba862a34" -->
<!-- pdac:cite id="QR-DETERMINISM" digest="sha256:96900884875f14787927c8bc1d20f1c1e083171167609ec1b754dfb097610409" -->

The client renders authored content that must never become markup or script. Moving the client code must keep every escaping path exactly as it is.

<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:8347b1fa2d7ac7064fdfc47c4a85ac46eea30c3f83c989bebde48c6d5b52382e" -->

## What Changes

- **Characterization test first.** A test pins the sha256 of the generated page for representative fixed inputs (fixtures and an example, not this repository's model), and of the stylesheet and client script on their own. It passes on `main` before any code moves. Every later step must keep it green. A documented update path refreshes the pins when a future change alters the page on purpose.
- **Server side split into modules** under `src/packages/core/src/explorer/`:
  - the theme (tokens, colours, icons);
  - the stylesheet;
  - the embedded data payload;
  - the Overview fragments (kind aggregate, grid, map boxes);
  - the recorded-results module, moved from `explorer-evidence.ts`.
- **Client script split into ordered chunks**, one file per section of the application: core, routing, presentation, catalog, reader, maps, cards, Focus, Columns, map events, search, Overview entry points, render and init. An index concatenates them in the current order, so the script is the same string.
- **Unit tests for the server helpers** that today are only covered through the whole page, such as the kind aggregate, metadata pairs, heading shift and payload escaping.
- **Hygiene test generalized.** The guard that forbids a backtick or `${` inside the client literal checks every chunk.
- `explorer.ts` stays the public entry point: `buildExplorerHtml`, `ExplorerOptions` and the theme exports keep their names and import path.

No **BREAKING** change: no output, CLI, option or export changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a pure refactor with no requirement change, so the change sets `skip_specs: true`.

## Impact

- **Code:** `src/packages/core/src/explorer.ts` and `explorer-evidence.ts` move into `src/packages/core/src/explorer/`. `evidence-coverage-html.ts` keeps importing the theme through `explorer.ts`.
- **Tests:**
  - new characterization and unit tests;
  - `tests/conformance/source-hygiene.test.ts` checks the chunk files;
  - existing Explorer tests unchanged.
- **Output:** none. The characterization test proves it.
- **Dependencies:** none added. Bundling the client as typed modules is out of scope: it would change the bytes and the build, and it deserves its own change.

### Impacted product artifacts

- **Bound:** `FR-EXPLORER-PAGE`, `QR-DETERMINISM` and `FR-EXPLORER-READER`, cited above. The refactor must preserve them.
- **Checked and left out:** `npx prodshape impact FR-EXPLORER-PAGE` lists `BR-CANONICAL`, `CON-NO-GRAPH-DATABASE` and `UC-EXPLORER-GENERATE` as direct neighbours. None is touched: the page is still derived from the same canonical inputs, with no new storage and the same command.
- **No Product Change:** product behaviour does not change, so none is needed.
