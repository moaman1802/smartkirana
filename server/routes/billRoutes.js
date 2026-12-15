const express = require('express');
const { createBill } = require('../controllers/billController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, createBill);

module.exports = router;
