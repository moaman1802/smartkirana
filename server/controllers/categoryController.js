const Category = require('../models/Category');
const Product = require('../models/Product');

const createCategory = async (req, res, next) => {
  try {
    const { name } = req.body || {};

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required',
        data: null,
      });
    }

    const normalizedName = name.trim();
    const existingCategory = await Category.findOne({ name: normalizedName });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
        data: null,
      });
    }

    const category = await Category.create({ name: normalizedName });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
        data: null,
      });
    }

    return next(error);
  }
};

const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find();

    return res.status(200).json({
      success: true,
      message: 'Categories retrieved successfully',
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const { name } = req.body || {};

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required',
        data: null,
      });
    }

    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
        data: null,
      });
    }

    const normalizedName = name.trim();
    const existingCategory = await Category.findOne({
      name: normalizedName,
      _id: { $ne: category._id },
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
        data: null,
      });
    }

    category.name = normalizedName;
    await category.save();

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID',
        data: null,
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
        data: null,
      });
    }

    return next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
        data: null,
      });
    }

    const productExists = await Product.exists({ category: category._id });

    if (productExists) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete category. Products are using it.',
        data: null,
      });
    }

    await category.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
      data: category,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID',
        data: null,
      });
    }

    return next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
