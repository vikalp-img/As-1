import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanish = z.preprocess((value) => {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off', ''].includes(normalized)) return false;
  }
  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  APP_NAME: z.string().trim().min(1).default('graphketing-store-api'),
  API_PREFIX: z.string().trim().default('/api/v1'),
  MONGODB_URI: z.string().trim().min(1, 'MONGODB_URI is required'),
  CORS_ORIGIN: z.string().trim().min(1, 'CORS_ORIGIN allow-list is required'),
  CLIENT_URL: z.string().trim().url().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'verbose', 'debug', 'silly']).default('info'),
  JWT_ACCESS_SECRET: z.string().trim().min(20, 'JWT_ACCESS_SECRET must be at least 20 chars'),
  JWT_REFRESH_SECRET: z.string().trim().min(20, 'JWT_REFRESH_SECRET must be at least 20 chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().trim().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().trim().default('7d'),
  COOKIE_SECURE: booleanish.optional(),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(10),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(200),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(5),
  STRIPE_SECRET_KEY: z.string().trim().min(1, 'STRIPE_SECRET_KEY is required'),
  STRIPE_WEBHOOK_SECRET: z.string().trim().min(1, 'STRIPE_WEBHOOK_SECRET is required'),
  STRIPE_CURRENCY: z.string().trim().toLowerCase().default('inr'),
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1, 'CLOUDINARY_CLOUD_NAME is required'),
  CLOUDINARY_API_KEY: z.string().trim().min(1, 'CLOUDINARY_API_KEY is required'),
  CLOUDINARY_API_SECRET: z.string().trim().min(1, 'CLOUDINARY_API_SECRET is required'),
  CRON_ENABLED: booleanish.default(true),
  ORDER_EXPIRY_MINUTES: z.coerce.number().int().positive().default(30),
  ORDER_EXPIRY_CRON: z.string().trim().default('*/5 * * * *'),
  ADMIN_SEED_NAME: z.string().trim().default('Store Admin'),
  ADMIN_SEED_EMAIL: z.string().trim().email().default('admin@graphketing-store.com'),
  ADMIN_SEED_PASSWORD: z.string().trim().min(8).default('ChangeMe@12345')
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');

  throw new Error(`Invalid environment configuration:\n${issues}`);
}

const rawEnv = parsedEnv.data;

if (rawEnv.CORS_ORIGIN === '*' && rawEnv.NODE_ENV === 'production') {
  throw new Error('CORS_ORIGIN cannot be "*" in production; provide an explicit allow-list');
}

const corsOrigin = rawEnv.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const env = {
  ...rawEnv,
  CORS_ORIGIN: corsOrigin,
  IS_PROD: rawEnv.NODE_ENV === 'production',
  IS_DEV: rawEnv.NODE_ENV === 'development',
  IS_TEST: rawEnv.NODE_ENV === 'test',
  COOKIE_SECURE: rawEnv.COOKIE_SECURE ?? rawEnv.NODE_ENV === 'production',
  MAX_FILE_SIZE_BYTES: rawEnv.MAX_FILE_SIZE_MB * 1024 * 1024,
  STRIPE: {
    secretKey: rawEnv.STRIPE_SECRET_KEY,
    webhookSecret: rawEnv.STRIPE_WEBHOOK_SECRET,
    currency: rawEnv.STRIPE_CURRENCY
  },
  CLOUDINARY: {
    cloudName: rawEnv.CLOUDINARY_CLOUD_NAME,
    apiKey: rawEnv.CLOUDINARY_API_KEY,
    apiSecret: rawEnv.CLOUDINARY_API_SECRET
  }
};

export default Object.freeze(env);
