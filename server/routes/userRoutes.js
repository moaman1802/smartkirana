const express = require('express');
const {
  createStaff,
  getUsers,
  updateUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.post('/', createStaff);
router.get('/', getUsers);
router.put('/:id', updateUser);

module.exports = router;
