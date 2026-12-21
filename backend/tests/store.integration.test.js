import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

// Set required test env BEFORE importing app/env
process.env.NODE_ENV = 'test';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-minimum-20-characters';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-minimum-20-characters';
process.env.STRIPE_SECRET_KEY = 'sk_test_placeholder_for_unit_tests';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_placeholder_for_unit_tests';
process.env.CLOUDINARY_CLOUD_NAME = 'replace_test';
process.env.CLOUDINARY_API_KEY = 'replace_test';
process.env.CLOUDINARY_API_SECRET = 'replace_test';
process.env.BCRYPT_SALT_ROUNDS = '10';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/placeholder';

const { default: app } = await import('../src/app.js');
const models = await import('../src/models/index.js');
const { handleVerifiedStripeEvent } = await import('../src/services/payment.service.js');
const { expirePendingOrders } = await import('../src/jobs/orderExpiry.job.js');

const { Category, Order, Product, Review, User } = models;

let replSet;

const shippingAddress = {
  fullName: 'Jane Tester',
  phone: '555-0101',
  line1: '100 Main St',
  city: 'Austin',
  state: 'TX',
  postalCode: '78701',
  country: 'United States'
};

const extractRefreshCookie = (res) => {
  const cookies = res.headers['set-cookie'] || [];
  return cookies.find((c) => c.startsWith('refreshToken='))?.split(';')[0] || '';
};

const registerUser = async (email, name = 'Test Buyer') => {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ name, email, password: 'Password@123' });

  expect(res.status).toBe(201);
  return {
    user: res.body.data.user,
    accessToken: res.body.data.accessToken,
    refreshCookie: extractRefreshCookie(res)
  };
};

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' }
  });
  await mongoose.connect(replSet.getUri());
  await Promise.all(Object.values(models).map((m) => m.syncIndexes()));
});

afterEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const collection of collections) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.close();
  if (replSet) await replSet.stop();
});

describe('Auth, rotation, RBAC & deactivation', () => {
  test('rotates refresh token on every use and rejects reused old token', async () => {
    const first = await registerUser('rotate@example.com');
    expect(first.refreshCookie).toContain('refreshToken=');

    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', first.refreshCookie);
    expect(refreshed.status).toBe(200);
    const secondCookie = extractRefreshCookie(refreshed);
    expect(secondCookie).not.toBe(first.refreshCookie);

    // Reusing old refresh token must fail
    const reused = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', first.refreshCookie);
    expect(reused.status).toBe(401);
  });

  test('blocks customer from admin routes and blocks deactivated user login', async () => {
    const customer = await registerUser('customer@example.com');

    const adminHit = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${customer.accessToken}`);
    expect(adminHit.status).toBe(403);

    await User.updateOne({ _id: customer.user._id }, { $set: { isActive: false } });

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'customer@example.com', password: 'Password@123' });
    expect(loginRes.status).toBe(403);
  });
});

describe('Order & stock consistency (concurrency, cancel, expiry, webhook)', () => {
  let category;
  let product;

  beforeEach(async () => {
    category = await Category.create({ name: 'Electronics', slug: 'electronics' });
    product = await Product.create({
      name: 'Last Unit Gadget',
      slug: 'last-unit-gadget',
      description: 'Only one unit left for concurrency race test.',
      price: 5000,
      category: category._id,
      stock: 1,
      sku: 'RACE-001'
    });
  });

  test('two simultaneous orders for the last unit: exactly one succeeds', async () => {
    const buyerA = await registerUser('buyera@example.com', 'Buyer A');
    const buyerB = await registerUser('buyerb@example.com', 'Buyer B');

    await Promise.all([
      request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${buyerA.accessToken}`)
        .send({ productId: String(product._id), quantity: 1 }),
      request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${buyerB.accessToken}`)
        .send({ productId: String(product._id), quantity: 1 })
    ]);

    const [orderResA, orderResB] = await Promise.all([
      request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${buyerA.accessToken}`)
        .send({ shippingAddress }),
      request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${buyerB.accessToken}`)
        .send({ shippingAddress })
    ]);

    const statuses = [orderResA.status, orderResB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const updatedProduct = await Product.findById(product._id).lean();
    expect(updatedProduct.stock).toBe(0);

    const orderCount = await Order.countDocuments();
    expect(orderCount).toBe(1);
  });

  test('cancelling an order restores stock atomically', async () => {
    const buyer = await registerUser('cancel@example.com');
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ productId: String(product._id), quantity: 1 });

    const created = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ shippingAddress });
    expect(created.status).toBe(201);
    expect((await Product.findById(product._id)).stock).toBe(0);

    const cancelled = await request(app)
      .post(`/api/v1/orders/${created.body.data._id}/cancel`)
      .set('Authorization', `Bearer ${buyer.accessToken}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe('cancelled');
    expect((await Product.findById(product._id)).stock).toBe(1);
  });

  test('replaying the same Stripe webhook event is idempotent', async () => {
    const buyer = await registerUser('webhook@example.com');
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ productId: String(product._id), quantity: 1 });

    const order = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ shippingAddress });
    const orderId = order.body.data._id;

    const fakeEvent = {
      id: 'evt_test_replay_123',
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_test_123',
          metadata: { orderId }
        }
      }
    };

    const first = await handleVerifiedStripeEvent(fakeEvent);
    expect(first.duplicate).toBe(false);
    const paidOrder = await Order.findById(orderId);
    expect(paidOrder.status).toBe('paid');
    const firstPaidAt = paidOrder.paidAt.getTime();

    const replay = await handleVerifiedStripeEvent(fakeEvent);
    expect(replay.duplicate).toBe(true);
    const stillPaidOrder = await Order.findById(orderId);
    expect(stillPaidOrder.paidAt.getTime()).toBe(firstPaidAt);
  });

  test('expiry cron cancels pending orders older than 30 min and restores stock', async () => {
    const buyer = await registerUser('expire@example.com');
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ productId: String(product._id), quantity: 1 });

    const order = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ shippingAddress });
    expect((await Product.findById(product._id)).stock).toBe(0);

    // Backdate createdAt to 45 minutes ago
    await Order.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(order.body.data._id) },
      { $set: { createdAt: new Date(Date.now() - 45 * 60 * 1000) } }
    );

    const expiredCount = await expirePendingOrders(30);
    expect(expiredCount).toBe(1);
    expect((await Order.findById(order.body.data._id)).status).toBe('cancelled');
    expect((await Product.findById(product._id)).stock).toBe(1);
  });
});

describe('Verified reviews rules', () => {
  test('rejects non-buyer and duplicate review, updates avgRating on create/delete', async () => {
    const category = await Category.create({ name: 'Apparel', slug: 'apparel' });
    const product = await Product.create({
      name: 'Verified Tee',
      slug: 'verified-tee',
      description: 'Soft cotton shirt for review test.',
      price: 2999,
      category: category._id,
      stock: 10,
      sku: 'REV-001'
    });

    const buyer = await registerUser('reviewer@example.com');

    // Non-buyer rejected
    const nonBuyerRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ productId: String(product._id), rating: 5, comment: 'Great shirt!' });
    expect(nonBuyerRes.status).toBe(403);

    // Create delivered order for buyer
    await Order.create({
      orderNumber: 'GK-TEST-0001',
      user: buyer.user._id,
      items: [{ product: product._id, name: product.name, price: product.price, quantity: 1 }],
      shippingAddress,
      subtotal: 2999,
      shipping: 999,
      total: 3998,
      status: 'delivered',
      deliveredAt: new Date()
    });

    const created = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ productId: String(product._id), rating: 4, comment: 'Very comfortable fit.' });
    expect(created.status).toBe(201);

    let updatedProduct = await Product.findById(product._id);
    expect(updatedProduct.avgRating).toBe(4);
    expect(updatedProduct.reviewCount).toBe(1);

    // Duplicate rejected
    const duplicate = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ productId: String(product._id), rating: 5, comment: 'Trying again.' });
    expect(duplicate.status).toBe(409);

    // Delete resets aggregate
    const delRes = await request(app)
      .delete(`/api/v1/reviews/${created.body.data._id}`)
      .set('Authorization', `Bearer ${buyer.accessToken}`);
    expect(delRes.status).toBe(200);
    expect(await Review.countDocuments()).toBe(0);

    updatedProduct = await Product.findById(product._id);
    expect(updatedProduct.avgRating).toBe(0);
    expect(updatedProduct.reviewCount).toBe(0);
  });
});
