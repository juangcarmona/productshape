// Each title starts with the artifact the test checks. orders.test.citations.yml pins its version.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCart } from '../src/cart.mjs';
import { cancel, confirm, dispatch, placeOrder } from '../src/orders.mjs';

const authorised = { authorised: true };
const declined = { authorised: false };
const confirmed = () => confirm(placeOrder(['book']), authorised);

test('FR-CART: a product added to the cart is still there at checkout', () => {
  const cart = createCart();
  cart.add('book');
  cart.add('lamp');
  cart.remove('lamp');
  assert.deepEqual(cart.checkout().items, ['book']);
});

test('FR-CHECKOUT: only an authorised payment confirms the order', () => {
  assert.equal(confirm(placeOrder(['book']), authorised).state, 'confirmed');
  assert.equal(confirm(placeOrder(['book']), declined).state, 'placed');
});

test('SB-CONFIRM: a placed order is confirmed once its payment is authorised', () => {
  const order = placeOrder(['book']);
  assert.equal(order.state, 'placed');
  assert.equal(confirm(order, authorised).state, 'confirmed');
});

test('SB-DISPATCH: a confirmed order that leaves the warehouse is dispatched', () => {
  assert.equal(dispatch(confirmed()).state, 'dispatched');
});

test('FR-CANCEL: an undispatched order can be cancelled and a dispatched one cannot', () => {
  assert.equal(cancel(placeOrder(['book'])).accepted, true);
  assert.equal(cancel(confirmed()).accepted, true);
  assert.equal(cancel(dispatch(confirmed())).accepted, false);
});

test('SB-CANCEL-OPEN: cancelling a confirmed order leaves it cancelled', () => {
  assert.equal(cancel(confirmed()).order.state, 'cancelled');
});

test('SB-CANCEL: a dispatched order stays dispatched and the customer is offered a refund', () => {
  const result = cancel(dispatch(confirmed()));
  assert.equal(result.accepted, false);
  assert.equal(result.order.state, 'dispatched');
  assert.equal(result.offer, 'refund');
});
