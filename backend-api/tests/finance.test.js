const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateSettlement } = require('../utils/finance');

test('calculateSettlement splits subtotal by configured commission rate', () => {
  assert.deepEqual(calculateSettlement(100, 12.5), {
    grossSubtotal: 100,
    rate: 12.5,
    amount: 12.5,
    restaurantEarnings: 87.5,
  });
});

test('calculateSettlement rounds to millimes and supports zero commission', () => {
  assert.deepEqual(calculateSettlement(12.3456, 0), {
    grossSubtotal: 12.346,
    rate: 0,
    amount: 0,
    restaurantEarnings: 12.346,
  });
});

test('calculateSettlement rejects invalid financial inputs', () => {
  assert.throws(() => calculateSettlement(-1, 10), /subtotal/);
  assert.throws(() => calculateSettlement(10, 101), /commissionRate/);
});
