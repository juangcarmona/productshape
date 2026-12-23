// What the CLI prints for the example shop after its rule change, shortened for the home page.
// Only line breaks and indentation differ from the real output: tests/site-builder.test.ts runs the
// commands and compares every line below "…".
export const impactOutput = `$ prodshape impact BR-REFUND-001 --consumers
…
files to review (3):
  specifications and documents (1):
    openspec/specs/refunds/spec.md
      cites BR-REFUND-001 (out of date)
  code (1):
    src/refunds.mjs
      cites BR-REFUND-001 (out of date)
  tests (1):
    tests/refunds.test.mjs
      cites FR-REFUND-REQUEST (put in question)
      cites SB-REFUND-001 (put in question) (out of date)
      cites SB-REFUND-002 (put in question) (out of date)`;

export const evidenceOutput = `$ prodshape --spec-version 0.5.0 evidence coverage
…
SB-REFUND-001  Refund on the last day
  behaviour  Outdated
    No current result; 1 stale result (passed) recorded
    against an earlier version of the cited artifact
SB-REFUND-002  Refund one day late
  behaviour  Outdated
    No current result; 1 stale result (passed) recorded
    against an earlier version of the cited artifact`;
