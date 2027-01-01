const User = require('../models/User');
const { signToken } = require('../config/jwt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/auth/register — public registration creates Employee accounts only
const register = asyncHandler(async (req, res) => {
  const { name, email, password, department, jobTitle, phone } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  // Strictly enforce employee role for public self-registration
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    role: 'employee',
    department: department || 'General',
    jobTitle: jobTitle || '',
    phone: phone || '',
    isActive: true,
    lastLoginAt: new Date(),
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

const PORTAL_LABELS = {
  admin: 'Admin Portal',
  engineer: 'Engineer Portal',
  employee: 'Employee Portal',
};

const ROLE_LABELS = {
  admin: 'Administrator',
  engineer: 'IT Support Engineer',
  employee: 'Employee',
};

// Shared login implementation with optional strict portal role verification
const performLogin = async (req, res, forcedPortalRole = null) => {
  const { email, password } = req.body;
  const requestedPortal = forcedPortalRole || req.body.portalRole || req.body.expectedRole || null;
  const expectedRole = requestedPortal ? String(requestedPortal).trim().toLowerCase() : null;

  if (expectedRole && !Object.prototype.hasOwnProperty.call(PORTAL_LABELS, expectedRole)) {
    throw new ApiError(400, 'Invalid portal role specified.');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact an administrator.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const userRole = String(user.role || '').toLowerCase();
  if (expectedRole && userRole !== expectedRole) {
    const actualPortal = PORTAL_LABELS[userRole] || 'your assigned portal';
    const targetPortal = PORTAL_LABELS[expectedRole];
    const actualLabel = ROLE_LABELS[userRole] || userRole;
    throw new ApiError(
      403,
      `Access denied for ${targetPortal}. This account has the "${actualLabel}" role — please sign in via the ${actualPortal}.`
    );
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      token,
      user: user.toJSON(),
      portal: userRole,
    },
  });
};

// POST /api/auth/login
const login = asyncHandler(async (req, res) => performLogin(req, res));

// POST /api/auth/admin/login | /api/auth/engineer/login | /api/auth/employee/login
const createPortalLogin = (portalRole) =>
  asyncHandler(async (req, res) => performLogin(req, res, portalRole));

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  res.status(200).json({
    success: true,
    data: { user },
  });
});

// PATCH /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'department', 'jobTitle', 'phone'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  }).select('-password');

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

// PATCH /api/auth/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = {
  register,
  login,
  createPortalLogin,
  getMe,
  updateProfile,
  changePassword,
};
