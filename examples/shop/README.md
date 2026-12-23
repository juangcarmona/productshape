# Shop example

A small online shop described as a product model: 45 artifacts covering catalogue, cart, checkout, payment, order tracking, cancellation, refunds and the lifecycle of an order. It is the model behind the refund-window demo on [pdac.dev](https://pdac.dev/) (`BR-REFUND-001`, a 30-day refund window).

The public site generates its example Product Explorer from this directory on every build, with recorded test results and citations, and serves it at `/en/explore/`. A second page, `/en/explore/after-change/`, shows the same shop after the refund window goes from 30 to 14 days while the code and tests stay as they are. The home page tells that story, so `src/scripts/example-explorer.mjs` holds the edit and fails if this model stops matching it.

Layout mirrors a consumer repository: the model is under `docs/product/model/`, and `openspec/`, `.agents/`, `src/` and `tests/` hold consumer documents that cite it. `src/` is a few functions for the cart, orders and refunds, enough to run the tests. It is not a shop you can deploy.

## Running the CLI against this example

The model uses PDaC 0.5.0 with serialization `v1alpha2`.

```bash
prodshape --spec-version 0.5.0 validate --root examples/shop
prodshape --spec-version 0.5.0 citations verify --root examples/shop
cd examples/shop && prodshape graph --format html --product-name "Example shop"
```

Validation reports `0 error(s), 0 warning(s)` across the 45 artifacts and every citation is `current`. The conformance tests check both on every run.

## Recorded test results

```bash
cd examples/shop
node tests/record-evidence.mjs
prodshape --spec-version 0.5.0 evidence coverage
prodshape --spec-version 0.5.0 graph --format html --evidence-from-config --product-name "Example shop"
```

`tests/record-evidence.mjs` needs `pnpm install` at the repository root. It runs the tests and writes their results to `evidence/verification-evidence.json`. That file is not committed: it names the revision the tests ran on, so it is recorded again at each one. For the same reason the script refuses to run with uncommitted changes in this directory, unless you pass `--allow-dirty`.

10 of the 16 verification entries have a passing result. The other six (search, order tracking, delivery, refund approval, the refund audit and search latency) have no code or test here and show as "No evidence". They are left that way on purpose.

To see the other states, change `REFUND_WINDOW_DAYS` in `src/refunds.mjs` to 14 and record again: `SB-REFUND-001` fails. Or change the date in `SB-REFUND-001` and record again: its result becomes outdated, because the test still cites the earlier version. Both need `--allow-dirty`.

## Identifiers

`BR-REFUND-001` keeps its numeric suffix because the published drift demo uses that ID. `SB-REFUND-001` and `SB-REFUND-002` keep theirs because removing the suffix would make them collide. The other artifacts use IDs without a numeric suffix.

## Formatting

The files are kept byte-for-byte as authored, and the repository formatter skips this directory: reformatting a cited artifact changes its digest and turns its citations stale.
