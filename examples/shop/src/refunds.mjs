// The refund window comes from BR-REFUND-001, cited in refunds.citations.yml.
const REFUND_WINDOW_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

/** Dates are ISO calendar days, such as 2026-03-01. */
export function requestRefund({ deliveredOn, requestedOn }) {
  const days = (Date.parse(requestedOn) - Date.parse(deliveredOn)) / DAY;
  if (days < 0) return { accepted: false, reason: 'The order has not been delivered' };
  if (days > REFUND_WINDOW_DAYS) return { accepted: false, reason: 'The refund window has closed' };
  return { accepted: true };
}
