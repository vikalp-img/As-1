export const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled'
});

export const ORDER_STATUS_VALUES = Object.freeze(Object.values(ORDER_STATUS));

export const CANCELLABLE_ORDER_STATUSES = Object.freeze([
  ORDER_STATUS.PENDING,
  ORDER_STATUS.PAID
]);

export const ADMIN_ORDER_TRANSITIONS = Object.freeze({
  [ORDER_STATUS.PAID]: [ORDER_STATUS.SHIPPED],
  [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED]
});

// Flat shipping rule in integer cents ($9.99, free at $100+)
export const SHIPPING_FEE_CENTS = 999;
export const FREE_SHIPPING_THRESHOLD_CENTS = 10000;
