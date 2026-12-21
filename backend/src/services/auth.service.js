import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import { ROLES } from '../constants/roles.js';
import { User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { createTokenPair, hashToken, verifyRefreshToken } from '../utils/tokens.js';

const issueAndPersistTokens = async (user) => {
  const { accessToken, refreshToken } = createTokenPair(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });
  return { accessToken, refreshToken };
};

export const register = async ({ name, email, password }) => {
  const normalizedEmail = email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role: ROLES.CUSTOMER,
    isActive: true
  });

  const tokens = await issueAndPersistTokens(user);
  return { user: user.toJSON(), ...tokens };
};

export const login = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordHash +refreshTokenHash'
  );

  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  const passwordMatch = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatch) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Your account has been deactivated');
  }

  const tokens = await issueAndPersistTokens(user);
  return { user: user.toJSON(), ...tokens };
};

export const refreshSession = async (refreshToken) => {
  if (!refreshToken) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid or expired refresh token');
  }

  if (decoded.type !== 'refresh') {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid refresh token');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');

  if (!user || !user.refreshTokenHash) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh session expired');
  }

  if (!user.isActive) {
    user.refreshTokenHash = null;
    await user.save({ validateBeforeSave: false });
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Your account has been deactivated');
  }

  const incomingHash = hashToken(refreshToken);
  if (incomingHash !== user.refreshTokenHash) {
    // Reuse detection: old/rotated token presented -> revoke active session
    user.refreshTokenHash = null;
    await user.save({ validateBeforeSave: false });
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh token has been revoked');
  }

  const tokens = await issueAndPersistTokens(user);
  return { user: user.toJSON(), ...tokens };
};

export const logout = async (refreshToken) => {
  if (!refreshToken) return;

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const incomingHash = hashToken(refreshToken);
    await User.updateOne(
      { _id: decoded.sub, refreshTokenHash: incomingHash },
      { $set: { refreshTokenHash: null } }
    );
  } catch {
    // Ignore invalid/expired token on logout — cookie is still cleared
  }
};
