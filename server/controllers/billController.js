const mongoose = require('mongoose');
const Bill = require('../models/Bill');
const Customer = require('../models/Customer');
const Product = require('../models/Product');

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

module.exports = { createBill };
