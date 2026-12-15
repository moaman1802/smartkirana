const mongoose = require('mongoose');

const billItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  quantity: {
    type: Number,
    min: 1,
    required: true,
  },
  total: {
    type: Number,
    required: true,
  },
});

const billSchema = new mongoose.Schema(
  {
    billNumber: {
      type: String,
      unique: true,
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    items: {
      type: [billItemSchema],
      required: true,
    },
    subtotal: {
      type: Number,
      required: true,
    },
    discount: {
      type: Number,
      default: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
    },
    paymentMode: {
      type: String,
      enum: ['cash', 'upi', 'udhaar'],
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

billSchema.pre('validate', async function () {
  if (!this.isNew) {
    return;
  }

  const latestBill = await this.constructor.findOne().sort({ billNumber: -1 });
  let nextNumber = 1;

  if (latestBill) {
    const match = latestBill.billNumber.match(/^SK-(\d+)$/);

    if (!match) {
      throw new Error('Unable to generate bill number from the latest bill.');
    }

    nextNumber = Number(match[1]) + 1;
  }

  this.billNumber = `SK-${String(nextNumber).padStart(6, '0')}`;
});

module.exports = mongoose.model('Bill', billSchema);
