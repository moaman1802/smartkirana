const express = require('express');
const {
  createBill,
  getBills,
  getBillById,
} = require('../controllers/billController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, getBills);
router.get('/:id', protect, getBillById);
router.post('/', protect, createBill);

module.exports = router;
