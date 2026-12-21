<!-- pdac-scope: cited -->

## 1. Safety net (tests first, green on main)

- [x] 1.1 Add `explorer/output-stability.test.ts` and `output-stability.json` with sha256 pins for the `examples/shop` model, the evidence-coverage fixture with and without evidence, a minimal model, and the stylesheet and client script on their own. Verify it passes against the unchanged `explorer.ts`, and fails when one character of the script is changed by hand and then reverted.
- [x] 1.2 Support `UPDATE_EXPLORER_PINS=1` to rewrite the pins. Verify that running it on unchanged code leaves `output-stability.json` byte-identical.
- [x] 1.3 Add unit tests for `kindAggregate`, `metaPairs`, `shiftHeadings`, `textLines`, `sortedByKind` and the `<` escape of the payload, exporting them from their current location. Verify they pass on the unchanged code.

<!-- pdac:cite id="FR-EXPLORER-PAGE" digest="sha256:dc0ccf35fd846017719333c78c91f103d4b080540aecdf7574d7f256ba862a34" -->
<!-- pdac:cite id="QR-DETERMINISM" digest="sha256:96900884875f14787927c8bc1d20f1c1e083171167609ec1b754dfb097610409" -->

## 2. Server modules

- [x] 2.1 Move the theme constants and `kindIconPaths` to `explorer/theme.ts`, re-exported from `explorer.ts`. Verify that the pins, `evidence-coverage-html` tests and the typecheck pass.
- [x] 2.2 Move the stylesheet to `explorer/style.ts`. Verify that the stylesheet pin and the page pins pass.
- [x] 2.3 Move the payload helpers to `explorer/data.ts` and the aggregate, grid, token and map-box helpers to `explorer/overview.ts`, pointing the 1.3 tests at the new modules. Verify that the pins and unit tests pass.
- [x] 2.4 Move `explorer-evidence.ts` to `explorer/evidence.ts`. Verify that the evidence pin and `graph-evidence.test.ts` pass.

## 3. Client chunks

- [ ] 3.1 Create `explorer/client/` with one `String.raw` chunk per section group (`core`, `routing`, `presentation`, `catalog`, `reader`, `maps`, `cards`, `overview-map`, `focus`, `columns`, `map-events`, `search`, `entry-points`, `init`), and `client/index.ts` that concatenates them in order, applies the `/*KIND_ICONS*/` splice and trims. Move one group per step. Verify that the script pin passes after every step.
- [ ] 3.2 Confirm that every escaping path in the reader and search chunks is unchanged, with no edits other than the move. Verify that the hostile-content tests in `explorer.test.ts` pass and that `git diff --color-moved` on those chunks shows only moved lines.

<!-- pdac:cite id="FR-EXPLORER-READER" digest="sha256:8347b1fa2d7ac7064fdfc47c4a85ac46eea30c3f83c989bebde48c6d5b52382e" -->

## 4. Guards and documentation

- [ ] 4.1 Generalize `tests/conformance/source-hygiene.test.ts` to check every `String.raw` literal under `explorer/client/` for backticks and `${`. Verify that injecting `${style}` into one chunk makes it fail, then revert.
- [ ] 4.2 Update the architecture documentation that names `explorer.ts` as one file, if any, to describe the module layout. Verify with `git grep -n "explorer.ts" docs`.
- [ ] 4.3 Check that no file under `src/packages/core/src/explorer/` and `explorer.ts` exceeds about 700 lines. Verify with `wc -l`.

## 5. Verification

- [ ] 5.1 Run `pnpm verify`, `prodshape validate`, `prodshape change validate` and `prodshape citations verify --provider openspec` for this change's documents. Verify that all pass and that the counts are no worse than main.
- [ ] 5.2 Generate this repository's Explorer before and after the change with the same revision and confirm the files are byte-identical with `cmp`.
- [ ] 5.3 Open the pull request, recording what was verified and what was not (no independent review, nothing released).
