const express = require('express');
const { body } = require('express-validator');
const { getDashboardAnalytics } = require('../controllers/analyticsController');
const {
  getIncidents,
  getIncidentById,
  updateIncident,
  updateIncidentStatus,
} = require('../controllers/incidentController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { STATUSES } = require('../utils/constants');

const router = express.Router();

// Strictly isolate ALL /api/engineer/* endpoints to role: "engineer" or "admin"
router.use(authenticate, authorize('engineer', 'admin'));

// Engineer workbench dashboard (automatically scoped to engineer's assigned incidents)
router.get('/dashboard', getDashboardAnalytics);

// Assigned queue (engineer sees only assigned incidents; admin sees all)
router.get('/incidents', getIncidents);
router.get('/incidents/:id', getIncidentById);

// Update resolution notes on assigned incident
router.patch(
  '/incidents/:id',
  [
    body('resolutionNotes')
      .optional()
      .trim()
      .isLength({ max: 5000 })
      .withMessage('Resolution notes cannot exceed 5000 characters'),
  ],
  validateRequest,
  updateIncident
);

// Status and resolution updates
router.patch(
  '/incidents/:id/status',
  [
    body('status').isIn(STATUSES).withMessage('Please provide a valid incident status'),
    body('resolutionNotes')
      .optional()
      .trim()
      .isLength({ max: 5000 })
      .withMessage('Resolution notes cannot exceed 5000 characters'),
    body('note')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Status note cannot exceed 1000 characters'),
  ],
  validateRequest,
  updateIncidentStatus
);

module.exports = router;
