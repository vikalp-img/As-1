import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'refreshToken';

export const generateAccessToken = (user) =>
  jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      type: 'access'
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      issuer: env.APP_NAME,
      jwtid: crypto.randomUUID()
    }
  );

export const generateRefreshToken = (user) =>
  jwt.sign(
    {
      sub: String(user._id),
      type: 'refresh'
    },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
      issuer: env.APP_NAME,
      jwtid: crypto.randomUUID()
    }
  );

export const verifyAccessToken = (token) => jwt.verify(token, env.JWT_ACCESS_SECRET);

export const verifyRefreshToken = (token) => jwt.verify(token, env.JWT_REFRESH_SECRET);

export const createTokenPair = (user) => ({
  accessToken: generateAccessToken(user),
  refreshToken: generateRefreshToken(user)
});

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.IS_PROD ? 'none' : 'lax',
  path: `${env.API_PREFIX}/auth`,
  maxAge: 7 * 24 * 60 * 60 * 1000
});

export const getClearRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.IS_PROD ? 'none' : 'lax',
  path: `${env.API_PREFIX}/auth`
});
