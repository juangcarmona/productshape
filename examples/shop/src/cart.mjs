import { placeOrder } from './orders.mjs';

export function createCart() {
  const items = new Set();
  return {
    add: (product) => items.add(product),
    remove: (product) => items.delete(product),
    checkout: () => placeOrder(items),
  };
}
