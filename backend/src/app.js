import { randomUUID } from 'node:crypto';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import helmet from 'helmet';
import hpp from 'hpp';
import mongoose from 'mongoose';
import morgan from 'morgan';
import env from './config/env.js';
import logger from './config/logger.js';
import HTTP_STATUS from './constants/httpStatus.js';
import * as paymentController from './controllers/payment.controller.js';
import errorHandler from './middlewares/errorHandler.js';
import notFound from './middlewares/notFound.js';
import { globalRateLimiter } from './middlewares/rateLimit.js';
import v1Routes from './routes/index.js';
import { sendSuccess } from './utils/response.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || randomUUID();
  res.setHeader('x-request-id', req.id);
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server, curl, Postman, and same-origin requests without Origin header
      if (!origin || env.CORS_ORIGIN.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true
  })
);
app.use(helmet());
app.use(globalRateLimiter);
app.use(compression());
app.use(cookieParser());

// Stripe webhook requires the raw request body for signature verification — mount BEFORE express.json()
app.post(
  `${env.API_PREFIX}/payments/webhook`,
  express.raw({ type: 'application/json' }),
  paymentController.handleWebhook
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(mongoSanitize());
app.use(hpp());

morgan.token('id', (req) => req.id);
app.use(
  morgan(':id :method :url :status :response-time ms', {
    skip: () => env.IS_TEST,
    stream: {
      write: (message) => logger.info(message.trim())
    }
  })
);

app.get('/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const dbStatus = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Service is healthy',
    data: {
      status: 'ok',
      database: dbStatus[readyState] || 'unknown',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    }
  });
});

app.use(env.API_PREFIX, v1Routes);

app.use(notFound);
app.use(errorHandler);

export default app;
