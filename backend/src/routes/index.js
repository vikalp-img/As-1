import { Router } from 'express';
import mongoose from 'mongoose';
import HTTP_STATUS from '../constants/httpStatus.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

router.get('/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const dbStatus = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'API is healthy',
    data: {
      status: 'ok',
      database: dbStatus[readyState] || 'unknown',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    }
  });
});

export default router;
