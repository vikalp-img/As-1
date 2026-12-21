import { createSlice } from '@reduxjs/toolkit';

const GUEST_CART_STORAGE_KEY = 'gk_guest_cart_v1';

const loadGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const persistGuestCart = (items) => {
  try {
    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
};

const initialState = {
  guestItems: loadGuestCart(),
  isDrawerOpen: false
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCartDrawerOpen(state, action) {
      state.isDrawerOpen = Boolean(action.payload);
    },
    addGuestItem(state, action) {
      const { productId, quantity = 1, product } = action.payload;
      const maxStock = Number.isFinite(product?.stock) ? product.stock : Infinity;
      const existing = state.guestItems.find((item) => item.productId === productId);

      if (existing) {
        existing.quantity = Math.min(existing.quantity + quantity, maxStock);
        if (product) existing.product = product;
      } else {
        state.guestItems.push({
          productId,
          quantity: Math.min(quantity, maxStock),
          product: product || null
        });
      }
      persistGuestCart(state.guestItems);
    },
    updateGuestItemQty(state, action) {
      const { productId, quantity } = action.payload;
      const item = state.guestItems.find((entry) => entry.productId === productId);
      if (!item) return;

      if (quantity <= 0) {
        state.guestItems = state.guestItems.filter((entry) => entry.productId !== productId);
      } else {
        const maxStock = Number.isFinite(item.product?.stock) ? item.product.stock : Infinity;
        item.quantity = Math.min(quantity, maxStock);
      }
      persistGuestCart(state.guestItems);
    },
    removeGuestItem(state, action) {
      state.guestItems = state.guestItems.filter((entry) => entry.productId !== action.payload);
      persistGuestCart(state.guestItems);
    },
    clearGuestCart(state) {
      state.guestItems = [];
      persistGuestCart([]);
    }
  }
});

export const {
  setCartDrawerOpen,
  addGuestItem,
  updateGuestItemQty,
  removeGuestItem,
  clearGuestCart
} = cartSlice.actions;

export const selectGuestCartItems = (state) => state.cart.guestItems;
export const selectIsCartDrawerOpen = (state) => state.cart.isDrawerOpen;
export const selectGuestCartCount = (state) =>
  state.cart.guestItems.reduce((sum, item) => sum + item.quantity, 0);

export default cartSlice.reducer;
