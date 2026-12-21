import HTTP_STATUS from '../constants/httpStatus.js';
import * as userService from '../services/user.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { getClearRefreshCookieOptions, REFRESH_COOKIE_NAME } from '../utils/tokens.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getUserProfile(req.user._id);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Profile fetched',
    data: user
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await userService.updateUserProfile(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Profile updated successfully',
    data: user
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  await userService.changePassword(req.user._id, req.body);
  res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Password updated. Please sign in again'
  });
});

export const adminListUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await userService.listUsers(req.query, {
    excludeUserId: req.user._id
  });
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Users fetched',
    data: items,
    meta
  });
});

export const adminUpdateUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.setUserActiveStatus({
    targetUserId: req.params.id,
    actorUserId: req.user._id,
    isActive: req.body.isActive
  });

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: req.body.isActive ? 'User reactivated' : 'User deactivated',
    data: user
  });
});
