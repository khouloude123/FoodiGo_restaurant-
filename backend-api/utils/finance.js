const roundMoney = (amount) => Math.round((amount + Number.EPSILON) * 1000) / 1000;

const calculateSettlement = (subtotal, commissionRate) => {
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    throw new TypeError('subtotal must be a non-negative number');
  }
  if (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 100) {
    throw new TypeError('commissionRate must be between 0 and 100');
  }

  const amount = roundMoney(subtotal * commissionRate / 100);
  return {
    grossSubtotal: roundMoney(subtotal),
    rate: commissionRate,
    amount,
    restaurantEarnings: roundMoney(subtotal - amount),
  };
};

module.exports = { calculateSettlement, roundMoney };
