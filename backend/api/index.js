import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import logger from '../src/config/logger.js';

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (error) {
    logger.error('Database connection failed in serverless handler', {
      name: error?.name,
      message: error?.message
    });

    const pathname = (req.url || '').split('?')[0];
    if (pathname === '/health' || pathname === '/api/v1/health') {
      return app(req, res);
    }

    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(
      JSON.stringify({
        success: false,
        message: 'Database connection unavailable',
        error: error?.name || 'DatabaseError'
      })
    );
  }

  return app(req, res);
}
