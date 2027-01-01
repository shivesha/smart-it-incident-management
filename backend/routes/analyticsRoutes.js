const express = require('express');
const { getDashboardAnalytics } = require('../controllers/analyticsController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);
router.get('/dashboard', getDashboardAnalytics);
router.get('/admin', authorize('admin'), getDashboardAnalytics);

module.exports = router;
