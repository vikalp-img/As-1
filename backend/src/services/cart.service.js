import HTTP_STATUS from '../constants/httpStatus.js';
import { Cart, Product } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { calculateLineTotalCents, calculateOrderTotals } from '../utils/money.js';

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

/**
 * Hydrates cart items from current database Product records and computes
 * subtotal, shipping, and total in integer cents. Never trusts client-sent prices.
 */
const hydrateCart = async (cart) => {
  const productIds = cart.items.map((item) => item.product);
  const products = await Product.find({ _id: { $in: productIds } })
    .populate('category', 'name slug')
    .lean();

  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const items = [];
  let changed = false;

  for (const entry of cart.items) {
    const product = productMap.get(String(entry.product));
    if (!product || product.isDeleted || product.stock <= 0) {
      changed = true;
      continue;
    }

    const cappedQty = Math.min(entry.quantity, product.stock);
    if (cappedQty !== entry.quantity) {
      changed = true;
    }

    items.push({
      productId: String(product._id),
      product: {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        stock: product.stock,
        images: product.images,
        category: product.category
      },
      quantity: cappedQty,
      price: product.price,
      lineTotal: calculateLineTotalCents(product.price, cappedQty)
    });
  }

  if (changed) {
    cart.items = items.map((item) => ({ product: item.productId, quantity: item.quantity }));
    await cart.save();
  }

  const totals = calculateOrderTotals(items);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    itemCount,
    ...totals
  };
};

export const getCart = async (userId) => {
  const cart = await getOrCreateCart(userId);
  return hydrateCart(cart);
};

export const addItem = async (userId, { productId, quantity }) => {
  const product = await Product.findOne({ _id: productId, isDeleted: false }).lean();
  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
  }
  if (product.stock <= 0) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'This product is currently out of stock');
  }

  const cart = await getOrCreateCart(userId);
  const existing = cart.items.find((item) => String(item.product) === String(productId));
  const nextQuantity = (existing ? existing.quantity : 0) + quantity;

  if (nextQuantity > product.stock) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available in stock`
    );
  }

  if (existing) {
    existing.quantity = nextQuantity;
  } else {
    cart.items.push({ product: product._id, quantity });
  }

  await cart.save();
  return hydrateCart(cart);
};

export const updateItemQuantity = async (userId, productId, quantity) => {
  const cart = await getOrCreateCart(userId);
  const existingIndex = cart.items.findIndex((item) => String(item.product) === String(productId));

  if (existingIndex === -1) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Item not found in cart');
  }

  if (quantity === 0) {
    cart.items.splice(existingIndex, 1);
    await cart.save();
    return hydrateCart(cart);
  }

  const product = await Product.findOne({ _id: productId, isDeleted: false }).lean();
  if (!product) {
    cart.items.splice(existingIndex, 1);
    await cart.save();
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product is no longer available');
  }

  if (quantity > product.stock) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Only ${product.stock} unit${product.stock === 1 ? '' : 's'} available in stock`
    );
  }

  cart.items[existingIndex].quantity = quantity;
  await cart.save();
  return hydrateCart(cart);
};

export const removeItem = async (userId, productId) => {
  const cart = await getOrCreateCart(userId);
  cart.items = cart.items.filter((item) => String(item.product) !== String(productId));
  await cart.save();
  return hydrateCart(cart);
};

export const clearCart = async (userId) => {
  const cart = await getOrCreateCart(userId);
  cart.items = [];
  await cart.save();
  return { items: [], itemCount: 0, subtotal: 0, shipping: 0, total: 0 };
};

export const mergeGuestCart = async (userId, guestItems = []) => {
  const cart = await getOrCreateCart(userId);
  if (!guestItems.length) {
    return hydrateCart(cart);
  }

  const productIds = guestItems.map((entry) => entry.productId);
  const products = await Product.find({
    _id: { $in: productIds },
    isDeleted: false
  }).lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const currentMap = new Map(
    cart.items.map((item) => [String(item.product), item.quantity])
  );

  for (const entry of guestItems) {
    const product = productMap.get(String(entry.productId));
    if (!product || product.stock <= 0) continue;

    const currentQty = currentMap.get(String(product._id)) || 0;
    const mergedQty = Math.min(currentQty + entry.quantity, product.stock);
    currentMap.set(String(product._id), mergedQty);
  }

  cart.items = Array.from(currentMap.entries()).map(([product, quantity]) => ({
    product,
    quantity
  }));
  await cart.save();
  return hydrateCart(cart);
};
