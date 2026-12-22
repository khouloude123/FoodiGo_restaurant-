// =====================================================
// Machine d'etat + logique metier commandes
// =====================================================

const { ORDER_STATUS } = require('../utils/constants');
const ApiError = require('../utils/ApiError');

// Transitions autorisees : { from: [to1, to2] }
const TRANSITIONS = {
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.ACCEPTED, ORDER_STATUS.REJECTED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.ACCEPTED]: [ORDER_STATUS.PREPARING],
  [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY],
  [ORDER_STATUS.READY]: [ORDER_STATUS.ASSIGNED_TO_DELIVERY],
  [ORDER_STATUS.ASSIGNED_TO_DELIVERY]: [ORDER_STATUS.PICKED_UP],
  [ORDER_STATUS.PICKED_UP]: [ORDER_STATUS.ON_THE_WAY],
  [ORDER_STATUS.ON_THE_WAY]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.REJECTED]: [],
  [ORDER_STATUS.CANCELLED]: [],
};

const canTransition = (from, to) => {
  return TRANSITIONS[from] && TRANSITIONS[from].includes(to);
};

const assertTransition = (from, to) => {
  if (!canTransition(from, to)) {
    throw new ApiError(
      400,
      `Transition invalide : ${from} -> ${to}`,
      'INVALID_TRANSITION'
    );
  }
};

// Calcul serveur des totaux (jamais faire confiance au client)
const computeTotals = (items, deliveryFee) => {
  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const total = subtotal + (deliveryFee || 0);
  return { subtotal, total };
};

module.exports = { canTransition, assertTransition, computeTotals, TRANSITIONS };
