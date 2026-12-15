const express = require('express');
const {
  recordPayment,
  getPayments,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, recordPayment);
router.get('/', protect, getPayments);

module.exports = router;
