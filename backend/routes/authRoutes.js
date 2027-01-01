const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const {
  register,
  login,
  createPortalLogin,
  getMe,
  updateProfile,
  changePassword,
} = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});

router.post(
  '/register',
  authLimiter,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Full name is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('department')
      .optional()
      .trim()
      .isLength({ max: 80 })
      .withMessage('Department cannot exceed 80 characters'),
    body('jobTitle')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Job title cannot exceed 100 characters'),
    body('phone')
      .optional()
      .trim()
      .isLength({ max: 30 })
      .withMessage('Phone cannot exceed 30 characters'),
  ],
  validateRequest,
  register
);

const loginValidation = [
  body('email').trim().isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  body('portalRole')
    .optional()
    .isIn(ROLES)
    .withMessage('Portal role must be admin, engineer, or employee'),
  body('expectedRole')
    .optional()
    .isIn(ROLES)
    .withMessage('Expected role must be admin, engineer, or employee'),
];

router.post('/login', authLimiter, loginValidation, validateRequest, login);
router.post('/admin/login', authLimiter, loginValidation, validateRequest, createPortalLogin('admin'));
router.post(
  '/engineer/login',
  authLimiter,
  loginValidation,
  validateRequest,
  createPortalLogin('engineer')
);
router.post(
  '/employee/login',
  authLimiter,
  loginValidation,
  validateRequest,
  createPortalLogin('employee')
);

router.get('/me', authenticate, getMe);

router.patch(
  '/profile',
  authenticate,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('department')
      .optional()
      .trim()
      .isLength({ max: 80 })
      .withMessage('Department cannot exceed 80 characters'),
    body('jobTitle')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Job title cannot exceed 100 characters'),
    body('phone')
      .optional()
      .trim()
      .isLength({ max: 30 })
      .withMessage('Phone cannot exceed 30 characters'),
  ],
  validateRequest,
  updateProfile
);

router.patch(
  '/password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long'),
  ],
  validateRequest,
  changePassword
);

module.exports = router;
