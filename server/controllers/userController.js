const User = require('../models/User');

const createStaff = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body || {};

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
        data: null,
      });
    }

    if (role !== 'staff') {
      return res.status(400).json({
        success: false,
        message: "Role must be 'staff'",
        data: null,
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
        data: null,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists',
        data: null,
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'staff',
    });

    const userData = user.toObject();
    delete userData.password;

    return res.status(201).json({
      success: true,
      message: 'Staff user created successfully',
      data: userData,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists',
        data: null,
      });
    }

    return next(error);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password');

    return res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: users,
    });
  } catch (error) {
    return next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { name, isActive, password } = req.body || {};

    if (
      name !== undefined &&
      (typeof name !== 'string' || !name.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name must be a non-empty string',
        data: null,
      });
    }

    if (isActive !== undefined && typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean',
        data: null,
      });
    }

    if (
      password !== undefined &&
      (typeof password !== 'string' || password.length < 6)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
        data: null,
      });
    }

    if (
      name === undefined &&
      isActive === undefined &&
      password === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide name, isActive, or password to update',
        data: null,
      });
    }

    if (
      String(req.user._id).toLowerCase() === req.params.id.toLowerCase() &&
      isActive === false
    ) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account',
        data: null,
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        data: null,
      });
    }

    if (name !== undefined) user.name = name.trim();
    if (isActive !== undefined) user.isActive = isActive;
    if (password !== undefined) user.password = password;

    await user.save();

    const userData = user.toObject();
    delete userData.password;

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: userData,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
        data: null,
      });
    }

    return next(error);
  }
};

module.exports = { createStaff, getUsers, updateUser };
