import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import { User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }
  return user.toJSON();
};

export const updateUserProfile = async (userId, payload) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  if (payload.name !== undefined) {
    user.name = payload.name;
  }

  if (payload.address !== undefined) {
    user.address = {
      ...(user.address?.toObject ? user.address.toObject() : user.address || {}),
      ...payload.address
    };
  }

  await user.save();
  return user.toJSON();
};

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+passwordHash +refreshTokenHash');
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'New password must be different from your current password'
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  user.passwordChangedAt = new Date();
  user.refreshTokenHash = null;
  await user.save();
};

export const listUsers = async (query, { excludeUserId = null } = {}) => {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20 });
  const filter = {};

  if (excludeUserId) filter._id = { $ne: excludeUserId };
  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;

  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } }
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter)
  ]);

  return {
    items: users.map((u) => u.toJSON()),
    meta: buildPaginationMeta({ page, limit, total })
  };
};

export const setUserActiveStatus = async ({ targetUserId, actorUserId, isActive }) => {
  if (String(targetUserId) === String(actorUserId) && !isActive) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'You cannot deactivate your own admin account');
  }

  const update = { isActive };
  if (!isActive) {
    update.refreshTokenHash = null;
  }

  const user = await User.findByIdAndUpdate(targetUserId, { $set: update }, { new: true });

  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  return user.toJSON();
};
