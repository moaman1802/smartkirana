const express = require('express');
const { createBill, getBills } = require('../controllers/billController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, getBills);
router.post('/', protect, createBill);

module.exports = router;
