const Product = require('../models/Product');

const isNonNegativeNumber = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      'category',
      'name'
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Product retrieved successfully',
      data: product,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID',
        data: null,
      });
    }

    return next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const pageValue = req.query.page;
    const limitValue = req.query.limit;
    const page = pageValue === undefined ? 1 : Number(pageValue);
    const limit = limitValue === undefined ? 10 : Number(limitValue);

    if (!Number.isSafeInteger(page) || page < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page must be a positive integer',
        data: null,
      });
    }

    if (!Number.isSafeInteger(limit) || limit < 1) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be a positive integer',
        data: null,
      });
    }

    const filter = { isActive: true };

    if (req.query.search !== undefined) {
      if (typeof req.query.search !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Search must be a string',
          data: null,
        });
      }

      const search = req.query.search.trim();
      if (search) {
        const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.name = new RegExp(escapedSearch, 'i');
      }
    }

    if (req.query.category !== undefined) {
      if (
        typeof req.query.category !== 'string' ||
        !req.query.category.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: 'Category must be a valid category ID',
          data: null,
        });
      }

      filter.category = req.query.category;
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name')
        .skip((page - 1) * limit)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Products retrieved successfully',
      data: {
        products,
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Category must be a valid category ID',
        data: null,
      });
    }

    return next(error);
  }
};

const getLowStockProducts = async (req, res, next) => {
  try {
    const products = await Product.find({
      isActive: true,
      $expr: { $lte: ['$quantity', '$lowStockLimit'] },
    })
      .populate('category', 'name')
      .sort({ quantity: 1 });

    return res.status(200).json({
      success: true,
      message: 'Low stock products retrieved successfully',
      data: products,
    });
  } catch (error) {
    return next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      category,
      unit,
      purchasePrice,
      sellingPrice,
      quantity,
      lowStockLimit,
      isActive,
    } = req.body || {};

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof category !== 'string' ||
      !category.trim() ||
      sellingPrice === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, category, and selling price are required',
        data: null,
      });
    }

    if (!isNonNegativeNumber(sellingPrice)) {
      return res.status(400).json({
        success: false,
        message: 'Selling price must be a number greater than or equal to 0',
        data: null,
      });
    }

    if (
      purchasePrice !== undefined &&
      purchasePrice !== null &&
      !isNonNegativeNumber(purchasePrice)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Purchase price must be a number greater than or equal to 0',
        data: null,
      });
    }

    if (quantity !== undefined && !isNonNegativeNumber(quantity)) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a number greater than or equal to 0',
        data: null,
      });
    }

    if (
      lowStockLimit !== undefined &&
      (typeof lowStockLimit !== 'number' || !Number.isFinite(lowStockLimit))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Low stock limit must be a number',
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

    if (typeof unit !== 'string' || !unit) {
      return res.status(400).json({
        success: false,
        message: 'Unit is required',
        data: null,
      });
    }

    const product = await Product.create({
      name: name.trim(),
      category: category.trim(),
      unit,
      purchasePrice,
      sellingPrice,
      quantity,
      lowStockLimit,
      isActive,
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
        data: null,
      });
    }

    return next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const {
      name,
      category,
      unit,
      purchasePrice,
      sellingPrice,
      quantity,
      lowStockLimit,
      isActive,
    } = req.body || {};

    const updates = {
      name,
      category,
      unit,
      purchasePrice,
      sellingPrice,
      quantity,
      lowStockLimit,
      isActive,
    };
    const hasUpdates = Object.values(updates).some(
      (value) => value !== undefined
    );

    if (!hasUpdates) {
      return res.status(400).json({
        success: false,
        message: 'Provide product fields to update',
        data: null,
      });
    }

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

    if (
      category !== undefined &&
      (typeof category !== 'string' || !category.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Category must be a valid category ID',
        data: null,
      });
    }

    if (unit !== undefined && typeof unit !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Unit must be a string',
        data: null,
      });
    }

    if (
      purchasePrice !== undefined &&
      purchasePrice !== null &&
      !isNonNegativeNumber(purchasePrice)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Purchase price must be a number greater than or equal to 0',
        data: null,
      });
    }

    if (
      sellingPrice !== undefined &&
      !isNonNegativeNumber(sellingPrice)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Selling price must be a number greater than or equal to 0',
        data: null,
      });
    }

    if (quantity !== undefined && !isNonNegativeNumber(quantity)) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a number greater than or equal to 0',
        data: null,
      });
    }

    if (
      lowStockLimit !== undefined &&
      (typeof lowStockLimit !== 'number' || !Number.isFinite(lowStockLimit))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Low stock limit must be a number',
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

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null,
      });
    }

    if (name !== undefined) product.name = name.trim();
    if (category !== undefined) product.category = category.trim();
    if (unit !== undefined) product.unit = unit;
    if (purchasePrice !== undefined) product.purchasePrice = purchasePrice;
    if (sellingPrice !== undefined) product.sellingPrice = sellingPrice;
    if (quantity !== undefined) product.quantity = quantity;
    if (lowStockLimit !== undefined) product.lowStockLimit = lowStockLimit;
    if (isActive !== undefined) product.isActive = isActive;

    await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
        data: null,
      });
    }

    return next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null,
      });
    }

    product.isActive = false;
    await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
      data: product,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID',
        data: null,
      });
    }

    return next(error);
  }
};

// --- YE NAYA FUNCTION ADD KIYA GAYA HAI ---
const updateStock = async (req, res, next) => {
  try {
    const { type, quantity } = req.body;
    
    if (type !== 'add' && type !== 'set') {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid type. Use "add" or "set"', 
        data: null 
      });
    }

    if (typeof quantity !== 'number' || quantity <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Quantity must be a number greater than 0', 
        data: null 
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ 
        success: false, 
        message: 'Product not found', 
        data: null 
      });
    }

    if (type === 'add') {
      product.quantity += quantity;
    } else if (type === 'set') {
      product.quantity = quantity;
    }

    if (product.quantity < 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Final quantity cannot be negative', 
        data: null 
      });
    }

    await product.save();

    res.status(200).json({ 
      success: true, 
      message: 'Stock updated successfully', 
      data: product 
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID',
        data: null,
      });
    }
    return next(error);
  }
};

module.exports = {
  getProducts,
  getLowStockProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock, // <-- Ye yahan add karna zaroori tha
};