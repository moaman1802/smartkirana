const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Payment = require('../models/Payment');

const recordPayment = async (req, res, next) => {
  try {
    const { customer: customerId, amount, mode, note } = req.body || {};

    if (
      typeof customerId !== 'string' ||
      !mongoose.Types.ObjectId.isValid(customerId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid customer ID is required',
        data: null,
      });
    }

    if (
      typeof amount !== 'number' ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount must be a number greater than 0',
        data: null,
      });
    }

    if (!['cash', 'upi'].includes(mode)) {
      return res.status(400).json({
        success: false,
        message: 'Payment mode must be cash or upi',
        data: null,
      });
    }

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
        data: null,
      });
    }

    if (amount > customer.balance) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount cannot exceed pending balance',
        data: null,
      });
    }

    const updatedCustomer = await Customer.findOneAndUpdate(
      {
        _id: customerId,
        balance: { $gte: amount },
      },
      {
        $inc: { balance: -amount },
      },
      { new: true, runValidators: true }
    );

    if (!updatedCustomer) {
      const currentCustomer = await Customer.findById(customerId);

      if (!currentCustomer) {
        return res.status(404).json({
          success: false,
          message: 'Customer not found',
          data: null,
        });
      }

      return res.status(400).json({
        success: false,
        message: 'Payment amount cannot exceed pending balance',
        data: null,
      });
    }

    try {
      const payment = await Payment.create({
        customer: customerId,
        amount,
        mode,
        note,
        createdBy: req.user.id,
      });

      return res.status(201).json({
        success: true,
        message: 'Payment recorded successfully',
        data: payment,
      });
    } catch (error) {
      await Customer.findByIdAndUpdate(customerId, {
        $inc: { balance: amount },
      });
      throw error;
    }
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

const getPayments = async (req, res, next) => {
  try {
    const filter = {};
    const customerId = req.query.customer;

    if (customerId !== undefined && customerId !== '') {
      if (
        typeof customerId !== 'string' ||
        !mongoose.Types.ObjectId.isValid(customerId)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Customer must be a valid customer ID',
          data: null,
        });
      }

      filter.customer = customerId;
    }

    const payments = await Payment.find(filter)
      .populate('customer', 'name phone')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: 'Payments retrieved successfully',
      data: payments,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID',
        data: null,
      });
    }

    return next(error);
  }
};

module.exports = { recordPayment, getPayments };
