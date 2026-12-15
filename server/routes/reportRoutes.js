const express = require('express');
const {
  getDashboardStats,
  getDailyReport,
  getMonthlyReport,
  getPendingUdhaarReport,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', protect, authorize('admin'), getDashboardStats);
router.get('/daily', protect, authorize('admin'), getDailyReport);
router.get('/monthly', protect, authorize('admin'), getMonthlyReport);
router.get('/udhaar', protect, authorize('admin'), getPendingUdhaarReport);

module.exports = router;
