import { FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_FEE_CENTS } from '../constants/orderStatus.js';

/**
 * All currency math on the backend operates on integer cents (never floating point).
 */
export const calculateLineTotalCents = (unitPriceCents, quantity) => {
  if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
    throw new TypeError('unitPriceCents must be a non-negative integer');
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new TypeError('quantity must be a non-negative integer');
  }
  return unitPriceCents * quantity;
};

export const calculateShippingCents = (subtotalCents) => {
  if (subtotalCents <= 0) return 0;
  return subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_FEE_CENTS;
};

export const calculateOrderTotals = (items = []) => {
  const subtotal = items.reduce(
    (sum, item) => sum + calculateLineTotalCents(item.price, item.quantity),
    0
  );
  const shipping = calculateShippingCents(subtotal);
  const total = subtotal + shipping;
  return { subtotal, shipping, total };
};
