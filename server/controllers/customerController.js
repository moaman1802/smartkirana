const Customer = require('../models/Customer');
const Bill = require('../models/Bill');

const getCustomers = async (req, res, next) => {
  try {
    const filter = {};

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
        const searchRegex = new RegExp(escapedSearch, 'i');
        filter.$or = [{ name: searchRegex }, { phone: searchRegex }];
      }
    }

    const customers = await Customer.find(filter);

    return res.status(200).json({
      success: true,
      message: 'Customers retrieved successfully',
      data: customers,
    });
  } catch (error) {
    return next(error);
  }
};

const getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Customer retrieved successfully',
      data: customer,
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

const getCustomerBills = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
        data: null,
      });
    }

    const bills = await Bill.find({ customer: customer._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: 'Customer bills retrieved successfully',
      data: bills,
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

const createCustomer = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body || {};
    const customer = await Customer.create({ name, phone, address });

    return res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data: customer,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A customer with this phone number already exists',
        data: null,
      });
    }

    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: error.message,
        data: null,
      });
    }

    return next(error);
  }
};

const updateCustomer = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body || {};
    const updates = { name, phone, address };

    if (Object.values(updates).every((value) => value === undefined)) {
      return res.status(400).json({
        success: false,
        message: 'Provide customer fields to update',
        data: null,
      });
    }

    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
        data: null,
      });
    }

    if (name !== undefined) customer.name = name;
    if (phone !== undefined) customer.phone = phone;
    if (address !== undefined) customer.address = address;

    await customer.save();

    return res.status(200).json({
      success: true,
      message: 'Customer updated successfully',
      data: customer,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A customer with this phone number already exists',
        data: null,
      });
    }

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID',
        data: null,
      });
    }

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
        data: null,
      });
    }

    return next(error);
  }
};

const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found',
        data: null,
      });
    }

    if (customer.balance > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete customer with pending udhaar (balance > 0)',
        data: null,
      });
    }

    await customer.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Customer deleted successfully',
      data: customer,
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

module.exports = {
  getCustomers,
  getCustomerById,
  getCustomerBills,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};
