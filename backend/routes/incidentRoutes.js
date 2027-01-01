const express = require('express');
const { body } = require('express-validator');
const {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncident,
  assignIncident,
  updateIncidentStatus,
  addAttachments,
} = require('../controllers/incidentController');
const { getComments, addComment } = require('../controllers/commentController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../utils/constants');

const router = express.Router();

router.use(authenticate);

// Create incident (employees and admins)
router.post(
  '/',
  authorize('employee', 'admin'),
  upload.array('attachments', 5),
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Incident title is required')
      .isLength({ min: 5, max: 200 })
      .withMessage('Title must be between 5 and 200 characters'),
    body('description')
      .trim()
      .notEmpty()
      .withMessage('Incident description is required')
      .isLength({ min: 10, max: 5000 })
      .withMessage('Description must be between 10 and 5000 characters'),
    body('category')
      .isIn(CATEGORIES)
      .withMessage('Please select a valid incident category'),
    body('priority')
      .optional()
      .isIn(PRIORITIES)
      .withMessage('Priority must be Low, Medium, High, or Critical'),
  ],
  validateRequest,
  createIncident
);

router.get('/', getIncidents);
router.get('/:id', getIncidentById);

router.patch(
  '/:id',
  [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 5, max: 200 })
      .withMessage('Title must be between 5 and 200 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ min: 10, max: 5000 })
      .withMessage('Description must be between 10 and 5000 characters'),
    body('category')
      .optional()
      .isIn(CATEGORIES)
      .withMessage('Please select a valid incident category'),
    body('priority')
      .optional()
      .isIn(PRIORITIES)
      .withMessage('Priority must be Low, Medium, High, or Critical'),
    body('resolutionNotes')
      .optional()
      .trim()
      .isLength({ max: 5000 })
      .withMessage('Resolution notes cannot exceed 5000 characters'),
  ],
  validateRequest,
  updateIncident
);

router.patch(
  '/:id/assign',
  authorize('admin'),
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

router.patch(
  '/:id/status',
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

router.post('/:id/attachments', upload.array('attachments', 5), addAttachments);

// Comments sub-routes
router.get('/:id/comments', getComments);
router.post(
  '/:id/comments',
  [
    body('text')
      .trim()
      .notEmpty()
      .withMessage('Comment text cannot be empty')
      .isLength({ max: 3000 })
      .withMessage('Comment cannot exceed 3000 characters'),
    body('isInternal')
      .optional()
      .isBoolean()
      .withMessage('isInternal must be a boolean'),
  ],
  validateRequest,
  addComment
);

module.exports = router;
