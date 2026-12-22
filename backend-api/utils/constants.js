// =====================================================
// FoodiGo — utils/constants.js
// Constantes globales : rôles, statuts, enums
// =====================================================

const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  RESTAURANT_OWNER: 'restaurant_owner',
  CLIENT: 'client',
  DELIVERY_DRIVER: 'delivery_driver',
});

const USER_STATUS = Object.freeze({
  ACTIVE: 'active',
  BLOCKED: 'blocked',
  PENDING: 'pending',
});

const RESTAURANT_STATUS = Object.freeze({
  PENDING: 'pending',
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  BLOCKED: 'blocked',
});

const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  PREPARING: 'preparing',
  READY: 'ready',
  ASSIGNED_TO_DELIVERY: 'assigned_to_delivery',
  PICKED_UP: 'picked_up',
  ON_THE_WAY: 'on_the_way',
  DELIVERED: 'delivered',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
});

const DRIVER_STATUS = Object.freeze({
  AVAILABLE: 'available',
  ACCEPTED: 'accepted',
  PICKED_UP: 'picked_up',
  ON_THE_WAY: 'on_the_way',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

const DRIVER_OFFER_STATUS = Object.freeze({
  OFFERED: 'offered',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  TIMED_OUT: 'timed_out',
  UNAVAILABLE: 'unavailable',
});

const PAYMENT_METHOD = Object.freeze({
  CASH_ON_DELIVERY: 'cash_on_delivery',
  ONLINE: 'online',
});

const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
});

const VEHICLE_TYPE = Object.freeze({
  MOTO: 'moto',
  SCOOTER: 'scooter',
  BIKE: 'bike',
  CAR: 'car',
});

const NOTIFICATION_TYPE = Object.freeze({
  RESTAURANT_PENDING: 'restaurant_pending',
  NEW_ORDER: 'new_order',
  ORDER_ACCEPTED: 'order_accepted',
  ORDER_REJECTED: 'order_rejected',
  ORDER_READY: 'order_ready',
  DRIVER_OFFER: 'driver_offer',
  DRIVER_ASSIGNED: 'driver_assigned',
  NO_DRIVER_AVAILABLE: 'no_driver_available',
  ORDER_PICKED_UP: 'order_picked_up',
  ORDER_ON_THE_WAY: 'order_on_the_way',
  ORDER_DELIVERED: 'order_delivered',
  WALLET_RECHARGE_REQUEST: 'wallet_recharge_request',
  WALLET_RECHARGE_APPROVED: 'wallet_recharge_approved',
  WALLET_RECHARGE_REJECTED: 'wallet_recharge_rejected',
  ADMIN_MESSAGE: 'admin_message',
});

module.exports = {
  ROLES,
  USER_STATUS,
  RESTAURANT_STATUS,
  ORDER_STATUS,
  DRIVER_STATUS,
  DRIVER_OFFER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  VEHICLE_TYPE,
  NOTIFICATION_TYPE,
};
