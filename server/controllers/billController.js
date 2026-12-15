const mongoose = require('mongoose');
const Bill = require('../models/Bill');
const Customer = require('../models/Customer');
const Product = require('../models/Product');

const parseDateBoundary = (value, endOfDay = false) => {
  if (value === undefined || value === '') {
    return null;
  }

  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(
    `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`
  );

  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return false;
  }

  return date;
};

const getBills = async (req, res, next) => {
  try {
    const fromDate = parseDateBoundary(req.query.from);
    const toDate = parseDateBoundary(req.query.to, true);

    if (fromDate === false || toDate === false) {
      return res.status(400).json({
        success: false,
        message: 'From and to must be valid dates in YYYY-MM-DD format',
        data: null,
      });
    }

    if (fromDate && toDate && fromDate > toDate) {
      return res.status(400).json({
        success: false,
        message: 'From date cannot be after to date',
        data: null,
      });
    }

    if (
      req.query.billNumber !== undefined &&
      typeof req.query.billNumber !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Bill number search must be a string',
        data: null,
      });
    }

    const filter = {};
    const createdAt = {};

    if (fromDate) {
      createdAt.$gte = fromDate;
    }

    if (toDate) {
      createdAt.$lte = toDate;
    }

    if (Object.keys(createdAt).length > 0) {
      filter.createdAt = createdAt;
    }

    const billNumber = req.query.billNumber?.trim();
    if (billNumber) {
      const escapedBillNumber = billNumber.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );
      filter.billNumber = { $regex: escapedBillNumber, $options: 'i' };
    }

    const customer = req.query.customer;
    if (customer !== undefined && customer !== '') {
      if (
        typeof customer !== 'string' ||
        !mongoose.Types.ObjectId.isValid(customer)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Customer must be a valid customer ID',
          data: null,
        });
      }

      filter.customer = customer;
    }

    const page =
      req.query.page === undefined ? 1 : Number(req.query.page);
    const limit =
      req.query.limit === undefined ? 10 : Number(req.query.limit);

    if (
      (req.query.page !== undefined && typeof req.query.page !== 'string') ||
      !Number.isSafeInteger(page) ||
      page < 1
    ) {
      return res.status(400).json({
        success: false,
        message: 'Page must be a positive integer',
        data: null,
      });
    }

    if (
      (req.query.limit !== undefined && typeof req.query.limit !== 'string') ||
      !Number.isSafeInteger(limit) ||
      limit < 1
    ) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be a positive integer',
        data: null,
      });
    }

    const [bills, total] = await Promise.all([
      Bill.find(filter)
        .populate('customer', 'name phone')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Bill.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Bills retrieved successfully',
      data: {
        bills,
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getBillById = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate('customer', 'name phone address')
      .populate('createdBy', 'name');

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: 'Bill not found',
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Bill retrieved successfully',
      data: bill,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid bill ID',
        data: null,
      });
    }

    return next(error);
  }
};

const createBill = async (req, res, next) => {
  try {
    const { customer, items, paymentMode } = req.body || {};
    const discount = req.body?.discount === undefined ? 0 : req.body.discount;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Bill must contain at least one item',
        data: null,
      });
    }

    if (
      !items.every(
        (item) =>
          item &&
          typeof item.product === 'string' &&
          mongoose.Types.ObjectId.isValid(item.product) &&
          typeof item.quantity === 'number' &&
          Number.isFinite(item.quantity) &&
          item.quantity > 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Each item must have a valid product ID and quantity greater than 0',
        data: null,
      });
    }

    if (typeof discount !== 'number' || !Number.isFinite(discount) || discount < 0) {
      return res.status(400).json({
        success: false,
        message: 'Discount must be a non-negative number',
        data: null,
      });
    }

    if (!['cash', 'upi', 'udhaar'].includes(paymentMode)) {
      return res.status(400).json({
        success: false,
        message: 'Payment mode must be cash, upi, or udhaar',
        data: null,
      });
    }

    if (paymentMode === 'udhaar' && !customer) {
      return res.status(400).json({
        success: false,
        message: 'Customer is required for udhaar payment',
        data: null,
      });
    }

    if (customer && !mongoose.Types.ObjectId.isValid(customer)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID',
        data: null,
      });
    }

    const requestedQuantities = new Map();
    for (const item of items) {
      const productId = item.product;
      requestedQuantities.set(
        productId,
        (requestedQuantities.get(productId) || 0) + item.quantity
      );
    }

    const products = await Product.find({
      _id: { $in: Array.from(requestedQuantities.keys()) },
    });
    const productsById = new Map(
      products.map((product) => [product._id.toString(), product])
    );

    for (const [productId, requestedQuantity] of requestedQuantities) {
      const product = productsById.get(productId);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
          data: null,
        });
      }

      if (product.quantity < requestedQuantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}`,
          data: null,
        });
      }
    }

    if (customer) {
      const customerExists = await Customer.exists({ _id: customer });

      if (!customerExists) {
        return res.status(404).json({
          success: false,
          message: 'Customer not found',
          data: null,
        });
      }
    }

    const billItems = items.map((item) => {
      const product = productsById.get(item.product);
      const price = product.sellingPrice;

      return {
        product: product._id,
        name: product.name,
        price,
        quantity: item.quantity,
        total: price * item.quantity,
      };
    });
    const subtotal = billItems.reduce((sum, item) => sum + item.total, 0);

    if (discount > subtotal) {
      return res.status(400).json({
        success: false,
        message: 'Discount cannot be greater than subtotal',
        data: null,
      });
    }

    const grandTotal = subtotal - discount;
    const bill = await Bill.create({
      customer: customer || null,
      items: billItems,
      subtotal,
      discount,
      grandTotal,
      paymentMode,
      createdBy: req.user.id,
    });

    for (const item of billItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { quantity: -item.quantity },
      });
    }

    if (paymentMode === 'udhaar') {
      await Customer.findByIdAndUpdate(customer, {
        $inc: { balance: grandTotal },
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Bill created successfully',
      data: bill,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { createBill, getBills, getBillById };
