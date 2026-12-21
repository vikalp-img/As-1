import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import env from '../src/config/env.js';
import logger from '../src/config/logger.js';
import { ROLES } from '../src/constants/roles.js';
import { Cart, Category, Order, Product, Review, StripeEvent, User } from '../src/models/index.js';
import { slugify } from '../src/utils/slug.js';

const CATEGORIES = [
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Apparel', slug: 'apparel' },
  { name: 'Home & Living', slug: 'home-living' }
];

const img = (photoId, alt) => ({
  url: `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=900&q=80`,
  publicId: null,
  alt
});

// 33 realistic products across 3 categories (prices in integer paise, 100 paise = ₹1)
const PRODUCT_SEEDS = [
  // Electronics (11)
  {
    name: 'Wireless Noise-Cancelling Headphones',
    description:
      'Over-ear Bluetooth 5.3 headphones with adaptive active noise cancellation, 36-hour battery life, and memory foam ear cushions.',
    price: 1299900,
    categorySlug: 'electronics',
    sku: 'EL-WNC-001',
    stock: 24,
    images: [img('1505740420928-5e560c06d30e', 'Wireless noise-cancelling headphones')]
  },
  {
    name: 'Mechanical Keyboard 75% Layout',
    description:
      'Hot-swappable tactile mechanical keyboard with CNC aluminum frame, PBT keycaps, and USB-C wired or wireless connectivity.',
    price: 699900,
    categorySlug: 'electronics',
    sku: 'EL-MKB-002',
    stock: 15,
    images: [img('1587829741301-dc798b83add3', 'Compact mechanical keyboard')]
  },
  {
    name: '4K USB-C Hub Adapter 7-in-1',
    description:
      'Compact aluminum hub with 4K HDMI output, 100W Power Delivery pass-through, SD/microSD readers, and three USB 3.0 ports.',
    price: 249900,
    categorySlug: 'electronics',
    sku: 'EL-HUB-003',
    stock: 42,
    images: [img('1625842268584-8f3296236761', 'USB-C multiport hub')]
  },
  {
    name: 'Portable Bluetooth Speaker',
    description:
      'IP67 waterproof portable speaker with 360-degree stereo sound, deep bass radiator, and 18 hours of continuous playback.',
    price: 399900,
    categorySlug: 'electronics',
    sku: 'EL-SPK-004',
    stock: 3, // low stock for admin dashboard
    images: [img('1608043152269-423dbba4e7e1', 'Portable Bluetooth speaker')]
  },
  {
    name: 'Ergonomic Wireless Mouse',
    description:
      'Sculpted wireless mouse with precision 4000 DPI sensor, silent switches, magnetic scroll wheel, and multi-device pairing.',
    price: 299900,
    categorySlug: 'electronics',
    sku: 'EL-MOU-005',
    stock: 31,
    images: [img('1527864550417-7fd91fc51a46', 'Ergonomic wireless mouse')]
  },
  {
    name: 'Smart Fitness Watch',
    description:
      'AMOLED fitness smartwatch with heart-rate tracking, SpO2 monitoring, built-in GPS, and 10-day battery endurance.',
    price: 749900,
    categorySlug: 'electronics',
    sku: 'EL-WTC-006',
    stock: 19,
    images: [img('1523275335684-37898b6baf30', 'Minimal smart fitness watch')]
  },
  {
    name: '1080p Studio Webcam',
    description:
      'Full HD autofocus webcam with dual noise-reducing microphones, built-in privacy shutter, and low-light correction.',
    price: 349900,
    categorySlug: 'electronics',
    sku: 'EL-CAM-007',
    stock: 2, // low stock
    images: [img('1588702547919-26089e690ecc', 'Desk setup with studio webcam')]
  },
  {
    name: 'Fast GaN 65W Wall Charger',
    description:
      'Ultra-compact gallium nitride charger with dual USB-C and one USB-A port to power laptops, tablets, and phones.',
    price: 199900,
    categorySlug: 'electronics',
    sku: 'EL-CHG-008',
    stock: 50,
    images: [img('1583863788434-e58a36330cf', 'Fast wall charger')]
  },
  {
    name: 'True Wireless Earbuds Pro',
    description:
      'Pocket-sized wireless earbuds with transparency mode, wireless charging case, IPX4 sweat resistance, and crisp calls.',
    price: 499900,
    categorySlug: 'electronics',
    sku: 'EL-EBD-009',
    stock: 27,
    images: [img('1590658268037-6bf12165a8df', 'True wireless earbuds')]
  },
  {
    name: 'Aluminum Laptop Stand',
    description:
      'Foldable anodized aluminum riser that elevates laptops to eye level, improves airflow, and supports devices up to 17 inches.',
    price: 179900,
    categorySlug: 'electronics',
    sku: 'EL-STD-010',
    stock: 36,
    images: [img('1527443224154-c4a3942d3acf', 'Aluminum laptop stand')]
  },
  {
    name: '20000mAh Power Bank',
    description:
      'Airline-safe high-capacity battery pack with 45W USB-C PD output, digital charge percentage display, and braided cable.',
    price: 269900,
    categorySlug: 'electronics',
    sku: 'EL-PWB-011',
    stock: 0, // out of stock test item
    images: [img('1609091839311-d5365f9ff1c5', 'Portable power bank')]
  },

  // Apparel (11)
  {
    name: 'Organic Cotton Heavyweight Tee',
    description:
      'Relaxed-fit 240gsm combed organic cotton crewneck tee pre-shrunk for a clean silhouette wash after wash.',
    price: 79900,
    categorySlug: 'apparel',
    sku: 'AP-TEE-001',
    stock: 60,
    images: [img('1521572163474-6864f9cf17ab', 'Organic cotton t-shirt')]
  },
  {
    name: 'Minimalist Zip Hoodie',
    description:
      'Midweight brushed-fleece hoodie featuring double-lined hood, matte metal zipper, and reinforced kangaroo pockets.',
    price: 229900,
    categorySlug: 'apparel',
    sku: 'AP-HOD-002',
    stock: 22,
    images: [img('1556821840-3a63f95609a7', 'Minimalist fleece hoodie')]
  },
  {
    name: 'Classic Everyday Denim Jacket',
    description:
      'Structured selvedge-inspired denim jacket with copper buttons, chest flap pockets, and soft broken-in wash.',
    price: 349900,
    categorySlug: 'apparel',
    sku: 'AP-DNM-003',
    stock: 14,
    images: [img('1576995853123-5a10305d93c0', 'Classic denim jacket')]
  },
  {
    name: 'Slim Fit Chino Trousers',
    description:
      'Stretch cotton twill chinos tailored for all-day comfort from desk to evening with hidden zip security pocket.',
    price: 199900,
    categorySlug: 'apparel',
    sku: 'AP-CHN-004',
    stock: 30,
    images: [img('1624378439575-d8705ad7ae80', 'Slim fit chino trousers')]
  },
  {
    name: 'Canvas Low-Top Sneakers',
    description:
      'Everyday vulcanized rubber sneakers with breathable organic canvas upper and cushioned cork footbed.',
    price: 299900,
    categorySlug: 'apparel',
    sku: 'AP-SNK-005',
    stock: 18,
    images: [img('1542291026-7eec264c27ff', 'Low-top sneakers')]
  },
  {
    name: 'Merino Wool Crewneck Sweater',
    description:
      'Fine-gauge breathable merino sweater that regulates temperature naturally without itch or bulk.',
    price: 399900,
    categorySlug: 'apparel',
    sku: 'AP-SWT-006',
    stock: 4, // low stock
    images: [img('1434389677669-e08b4cac3105', 'Merino wool sweater')]
  },
  {
    name: 'Water-Resistant Commuter Backpack',
    description:
      '22L minimalist backpack with padded 16-inch laptop sleeve, hidden passport pocket, and luggage pass-through strap.',
    price: 329900,
    categorySlug: 'apparel',
    sku: 'AP-BAG-007',
    stock: 16,
    images: [img('1553062407-98eeb64c6a62', 'Commuter backpack')]
  },
  {
    name: 'Full-Grain Leather Card Wallet',
    description:
      'Slim vegetable-tanned leather wallet holding up to 8 cards and folded bills with RFID lining.',
    price: 129900,
    categorySlug: 'apparel',
    sku: 'AP-WAL-008',
    stock: 45,
    images: [img('1627123424574-724758594e93', 'Leather card wallet')]
  },
  {
    name: 'Structured Baseball Cap',
    description:
      'Six-panel brushed cotton twill cap with curved brim, breathable eyelets, and antique brass clasp.',
    price: 69900,
    categorySlug: 'apparel',
    sku: 'AP-CAP-009',
    stock: 52,
    images: [img('1588850561407-ed78c282e89b', 'Structured cotton cap')]
  },
  {
    name: 'Polarized Acetate Sunglasses',
    description:
      'Hand-finished acetate frames with UV400 polarized lenses for glare reduction and clear everyday vision.',
    price: 249900,
    categorySlug: 'apparel',
    sku: 'AP-SUN-010',
    stock: 21,
    images: [img('1572635196237-14b3f281503f', 'Polarized sunglasses')]
  },
  {
    name: 'Lightweight Linen Button-Down',
    description:
      'Airy European flax linen shirt ideal for warm climates with mother-of-pearl buttons and relaxed collar.',
    price: 219900,
    categorySlug: 'apparel',
    sku: 'AP-SHRT-011',
    stock: 28,
    images: [img('1596755094514-f87e34085b2c', 'Linen button-down shirt')]
  },

  // Home & Living (11)
  {
    name: 'Matte Ceramic Pour-Over Coffee Set',
    description:
      'Wheel-thrown stoneware dripper and matching carafe for clean, balanced morning pour-over brewing.',
    price: 249900,
    categorySlug: 'home-living',
    sku: 'HL-COF-001',
    stock: 19,
    images: [img('1495474472287-4d71bcdd2085', 'Ceramic pour-over coffee set')]
  },
  {
    name: 'Modern Brass LED Desk Lamp',
    description:
      'Adjustable architect desk lamp with warm-to-cool stepless dimming, touch base control, and zero flicker.',
    price: 349900,
    categorySlug: 'home-living',
    sku: 'HL-LMP-002',
    stock: 13,
    images: [img('1507473885765-e6ed057f782c', 'Modern LED desk lamp')]
  },
  {
    name: 'Woven Waffle Throw Blanket',
    description:
      'Oversized 100% cotton waffle-weave throw that adds breathable warmth and texture to any sofa or bed.',
    price: 189900,
    categorySlug: 'home-living',
    sku: 'HL-THW-003',
    stock: 29,
    images: [img('1580301762395-21ce84d00bc6', 'Woven waffle throw blanket')]
  },
  {
    name: 'Insulated Stainless Travel Tumbler',
    description:
      'Double-wall vacuum-insulated 20oz tumbler keeps coffee hot for 6 hours and iced water cold for 24 hours.',
    price: 89900,
    categorySlug: 'home-living',
    sku: 'HL-TMB-004',
    stock: 64,
    images: [img('1602143407151-7111542de6e8', 'Insulated travel tumbler')]
  },
  {
    name: 'Cedar & Bergamot Soy Candle',
    description:
      'Hand-poured natural soy wax candle with cotton wick offering 55 hours of clean, subtle woody fragrance.',
    price: 79900,
    categorySlug: 'home-living',
    sku: 'HL-CND-005',
    stock: 38,
    images: [img('1603006905003-be475563bc59', 'Soy wax scented candle')]
  },
  {
    name: 'Minimalist Ceramic Plant Pot Set',
    description:
      'Set of three matte ceramic planters with drainage holes and bamboo saucers for indoor herbs and succulents.',
    price: 149900,
    categorySlug: 'home-living',
    sku: 'HL-PLT-006',
    stock: 25,
    images: [img('1485955900006-10f4d324d411', 'Ceramic indoor plant pots')]
  },
  {
    name: 'Walnut Desk Organizer Tray',
    description:
      'Solid oiled walnut valet tray with recessed compartments for phone, pens, keys, and everyday desk gear.',
    price: 169900,
    categorySlug: 'home-living',
    sku: 'HL-DSK-007',
    stock: 3, // low stock
    images: [img('1593062096033-9a26b09da705', 'Clean walnut desk setup')]
  },
  {
    name: 'French Press Glass Carafe 1L',
    description:
      'Borosilicate glass French press with dual-stage stainless steel filter mesh and ergonomic cool-touch handle.',
    price: 139900,
    categorySlug: 'home-living',
    sku: 'HL-FRP-008',
    stock: 33,
    images: [img('1514432324607-a09d9b4aefdd', 'Coffee carafe and cup')]
  },
  {
    name: 'Stoneware Dinner Mug Set (4-Pack)',
    description:
      'Dishwasher- and microwave-safe 12oz speckled stoneware mugs crafted for daily tea and coffee rituals.',
    price: 179900,
    categorySlug: 'home-living',
    sku: 'HL-MUG-009',
    stock: 22,
    images: [img('1514228742587-6b1558fcca3d', 'Stoneware mugs')]
  },
  {
    name: 'Aromatherapy Ultrasonic Diffuser',
    description:
      'Whisper-quiet ceramic essential oil diffuser with auto shut-off, ambient warm light, and 4-hour timer.',
    price: 159900,
    categorySlug: 'home-living',
    sku: 'HL-DIF-010',
    stock: 17,
    images: [img('1600857544200-b2f666a9a2ec', 'Home wellness diffuser')]
  },
  {
    name: 'Bamboo Serving & Cutting Board',
    description:
      'Reversible sustainably harvested bamboo board with deep juice groove, built-in grip handles, and food-safe finish.',
    price: 119900,
    categorySlug: 'home-living',
    sku: 'HL-BRD-011',
    stock: 41,
    images: [img('1594385208974-2e75f8d7bb48', 'Wooden cutting and serving board')]
  }
];

async function syncAllIndexes() {
  await Promise.all([
    User.syncIndexes(),
    Category.syncIndexes(),
    Product.syncIndexes(),
    Cart.syncIndexes(),
    Order.syncIndexes(),
    Review.syncIndexes(),
    StripeEvent.syncIndexes()
  ]);
}

async function seed() {
  await connectDB();
  await syncAllIndexes();

  // 1. Admin user (idempotent upsert)
  const passwordHash = await bcrypt.hash(env.ADMIN_SEED_PASSWORD, env.BCRYPT_SALT_ROUNDS);
  const admin = await User.findOneAndUpdate(
    { email: env.ADMIN_SEED_EMAIL.toLowerCase() },
    {
      $setOnInsert: {
        name: env.ADMIN_SEED_NAME,
        email: env.ADMIN_SEED_EMAIL.toLowerCase(),
        passwordHash,
        role: ROLES.ADMIN,
        isActive: true
      }
    },
    { upsert: true, new: true }
  );

  // 2. Categories (idempotent upsert)
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $set: { name: cat.name, slug: cat.slug } },
      { upsert: true, new: true }
    );
    categoryMap.set(doc.slug, doc._id);
  }

  // 3. Products (idempotent upsert by slug)
  let upsertedCount = 0;
  for (const item of PRODUCT_SEEDS) {
    const slug = slugify(item.name);
    const categoryId = categoryMap.get(item.categorySlug);

    await Product.findOneAndUpdate(
      { slug },
      {
        $set: {
          name: item.name,
          slug,
          description: item.description,
          price: item.price,
          category: categoryId,
          images: item.images,
          sku: item.sku,
          isDeleted: false
        },
        $setOnInsert: {
          stock: item.stock,
          avgRating: 0,
          reviewCount: 0
        }
      },
      { upsert: true, new: true }
    );
    upsertedCount += 1;
  }

  logger.info('Seed completed successfully', {
    adminEmail: admin.email,
    categories: categoryMap.size,
    products: upsertedCount
  });
}

seed()
  .catch((error) => {
    logger.error('Seed failed', { message: error.message, stack: error.stack });
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
