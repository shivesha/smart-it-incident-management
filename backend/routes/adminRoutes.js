const express = require('express');
const mongoose = require('mongoose');
const { body } = require('express-validator');
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
} = require('../controllers/userController');
const { getDashboardAnalytics } = require('../controllers/analyticsController');
const { getIncidents, assignIncident } = require('../controllers/incidentController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');
const Incident = require('../models/Incident');
const { ACTIVE_STATUSES, ROLES } = require('../utils/constants');

const router = express.Router();

// Strictly isolate ALL /api/admin/* endpoints to role: "admin"
router.use(authenticate, authorize('admin'));

// System stats overview
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const [
      totalUsers,
      activeUsers,
      admins,
      engineers,
      employees,
      totalIncidents,
      openIncidents,
      inProgressIncidents,
      resolvedIncidents,
      closedIncidents,
      overdueIncidents,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ role: 'engineer' }),
      User.countDocuments({ role: 'employee' }),
      Incident.countDocuments({}),
      Incident.countDocuments({ status: 'Open' }),
      Incident.countDocuments({ status: 'In Progress' }),
      Incident.countDocuments({ status: 'Resolved' }),
      Incident.countDocuments({ status: 'Closed' }),
      Incident.countDocuments({
        status: { $in: ACTIVE_STATUSES },
        dueDate: { $lt: new Date() },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        users: { total: totalUsers, active: activeUsers, admins, engineers, employees },
        incidents: {
          total: totalIncidents,
          open: openIncidents,
          inProgress: inProgressIncidents,
          resolved: resolvedIncidents,
          closed: closedIncidents,
          overdue: overdueIncidents,
        },
        system: {
          database: dbStates[mongoose.connection.readyState] || 'unknown',
          uptimeSeconds: Math.round(process.uptime()),
          timestamp: new Date().toISOString(),
        },
      },
    });
  })
);

// Admin analytics
router.get('/analytics/dashboard', getDashboardAnalytics);

// Admin user management
router.get('/users', getUsers);
router.get('/users/:id', getUserById);
router.post(
  '/users',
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
    body('role')
      .optional()
      .isIn(ROLES)
      .withMessage('Role must be employee, engineer, or admin'),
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
  createUser
);
router.patch(
  '/users/:id',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('role')
      .optional()
      .isIn(ROLES)
      .withMessage('Role must be employee, engineer, or admin'),
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('isActive must be a boolean'),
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
  updateUser
);

// Admin incident management
router.get('/incidents', getIncidents);
router.patch(
  '/incidents/:id/assign',
  [
    body('engineerId').notEmpty().withMessage('Please select an engineer to assign'),
    body('note')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Assignment note cannot exceed 500 characters'),
  ],
  validateRequest,
  assignIncident
);

module.exports = router;
