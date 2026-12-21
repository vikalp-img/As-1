import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/features/auth/authSlice';
import cartReducer, { addGuestItem } from '@/features/cart/cartSlice';
import CartPage from '@/features/cart/pages/CartPage';

const sampleProduct = {
  _id: '660000000000000000000001',
  name: 'Test Wireless Headphones',
  slug: 'test-wireless-headphones',
  price: 50000, // ₹500 in integer paise
  stock: 2,
  images: [{ url: 'https://example.com/headphones.jpg', alt: 'Headphones' }]
};

const renderCart = (preloadedItems = []) => {
  localStorage.clear();
  const store = configureStore({
    reducer: { auth: authReducer, cart: cartReducer }
  });

  preloadedItems.forEach((entry) => store.dispatch(addGuestItem(entry)));

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>
  );
};

describe('CartPage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders empty state when cart has no items', () => {
    renderCart();
    expect(screen.getByText(/your shopping cart is empty/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /explore products/i })).toBeInTheDocument();
  });

  it('updates INR totals and caps quantity at available stock', async () => {
    const user = userEvent.setup();
    renderCart([{ productId: sampleProduct._id, quantity: 1, product: sampleProduct }]);

    expect(screen.getByText('Test Wireless Headphones')).toBeInTheDocument();
    expect(screen.getByText('₹599')).toBeInTheDocument(); // ₹500 + ₹99 shipping

    const incBtn = screen.getByRole('button', {
      name: /increase quantity of test wireless headphones/i
    });
    await user.click(incBtn);

    // Qty becomes 2 (₹1,000 subtotal >= ₹999 -> FREE shipping!)
    expect(screen.getByText('Free')).toBeInTheDocument();
    expect(incBtn).toBeDisabled(); // Capped at stock = 2

    const removeBtn = screen.getByRole('button', {
      name: /remove test wireless headphones/i
    });
    await user.click(removeBtn);
    expect(screen.getByText(/your shopping cart is empty/i)).toBeInTheDocument();
  });
});
