// The part of the order lifecycle this example runs. The product rules live in docs/product/model.
export function placeOrder(items) {
  return { items: [...items], state: 'placed' };
}

export function confirm(order, payment) {
  return payment.authorised ? { ...order, state: 'confirmed' } : order;
}

export function dispatch(order) {
  if (order.state !== 'confirmed') throw new Error(`Cannot dispatch a ${order.state} order`);
  return { ...order, state: 'dispatched' };
}

export function cancel(order) {
  if (order.state === 'placed' || order.state === 'confirmed') {
    return { accepted: true, order: { ...order, state: 'cancelled' } };
  }
  return { accepted: false, order, offer: 'refund' };
}
