import fs from 'node:fs';
import path from 'node:path';
import winston from 'winston';
import env from './env.js';
import { LOGS_DIR } from './paths.js';

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

if (!isServerless) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

const SENSITIVE_KEY_PATTERN =
  /password|token|secret|authorization|cookie|apikey|api_key|card|cvc|cvv|stripe-signature/i;

const redactSensitive = (value, seen = new WeakSet()) => {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitive(item, seen));
  }

  const sanitized = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = redactSensitive(val, seen);
    }
  }
  return sanitized;
};

const redactFormat = winston.format((info) => {
  const cleaned = { ...info };
  for (const [key, val] of Object.entries(cleaned)) {
    if (key === 'level' || key === 'message' || key === 'timestamp' || key === 'stack') {
      continue;
    }
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      cleaned[key] = '[REDACTED]';
    } else if (val && typeof val === 'object') {
      cleaned[key] = redactSensitive(val);
    }
  }
  return cleaned;
});

const consoleFormat = winston.format.combine(
  redactFormat(),
  winston.format.colorize(),
  winston.format.timestamp(),
  winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
    const serializedMeta = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}: ${stack || message}${serializedMeta}`;
  })
);

const fileFormat = winston.format.combine(
  redactFormat(),
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const transports = [
  new winston.transports.Console({
    format: env.IS_PROD || isServerless ? fileFormat : consoleFormat
  })
];

if (!isServerless) {
  transports.push(
    new winston.transports.File({
      filename: path.join(LOGS_DIR, 'error.log'),
      level: 'error',
      format: fileFormat
    }),
    new winston.transports.File({
      filename: path.join(LOGS_DIR, 'combined.log'),
      format: fileFormat
    })
  );
}

const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  silent: env.IS_TEST,
  defaultMeta: {
    service: env.APP_NAME,
    environment: env.NODE_ENV
  },
  transports
});

export default logger;
