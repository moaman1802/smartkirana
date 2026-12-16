const Bill = require('../models/Bill');
const Customer = require('../models/Customer');
const Product = require('../models/Product');

const createLocalDate = (
  year,
  monthIndex,
  day,
  hours = 0,
  minutes = 0,
  seconds = 0,
  milliseconds = 0
) => {
  const date = new Date(0);
  date.setFullYear(year, monthIndex, day);
  date.setHours(hours, minutes, seconds, milliseconds);
  return date;
};

const parseLocalDay = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split('-').map(Number);
  const start = createLocalDate(year, month - 1, day);

  if (
    start.getFullYear() !== year ||
    start.getMonth() !== month - 1 ||
    start.getDate() !== day
  ) {
    return null;
  }

  const end = new Date(start);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

const parseLocalMonth = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return null;
  }

  const [year, month] = value.split('-').map(Number);
  const start = createLocalDate(year, month - 1, 1);
  const end = createLocalDate(year, month, 0, 23, 59, 59, 999);

  if (start.getFullYear() !== year || start.getMonth() !== month - 1) {
    return null;
  }

  return { start, end };
};

const getDashboardStats = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const lowStockFilter = {
      isActive: true,
      $expr: { $lte: ['$quantity', '$lowStockLimit'] },
    };

    const [
      todayBillStats,
      lowStockCount,
      pendingUdhaarTotals,
      recentBills,
      lowStockProducts,
      totalProducts,
      totalCustomers,
      totalBills,
    ] = await Promise.all([
      Bill.aggregate([
        {
          $match: {
            createdAt: { $gte: startOfDay, $lte: endOfDay },
          },
        },
        {
          $group: {
            _id: null,
            todaySales: { $sum: '$grandTotal' },
            todayBills: { $sum: 1 },
          },
        },
      ]),
      Product.countDocuments(lowStockFilter),
      Customer.aggregate([
        {
          $group: {
            _id: null,
            totalPendingUdhaar: { $sum: '$balance' },
          },
        },
      ]),
      Bill.find({})
        .populate('customer', 'name phone')
        .sort({ createdAt: -1 })
        .limit(5),
      Product.find(lowStockFilter).sort({ quantity: 1 }).limit(5),
      Product.countDocuments({ isActive: true }),
      Customer.countDocuments({}),
      Bill.countDocuments({}),
    ]);

    const todayStats = todayBillStats[0] || {};
    const pendingTotals = pendingUdhaarTotals[0] || {};

    return res.status(200).json({
      success: true,
      message: 'Dashboard statistics retrieved successfully',
      data: {
        todaySales: todayStats.todaySales || 0,
        todayBills: todayStats.todayBills || 0,
        lowStockCount,
        totalPendingUdhaar: pendingTotals.totalPendingUdhaar || 0,
        recentBills,
        lowStockProducts,
        totalProducts,
        totalCustomers,
        totalBills,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getDailyReport = async (req, res, next) => {
  try {
    const dateRange = parseLocalDay(req.query.date);

    if (!dateRange) {
      return res.status(400).json({
        success: false,
        message: 'A valid date in YYYY-MM-DD format is required',
        data: null,
      });
    }

    const bills = await Bill.find({
      createdAt: {
        $gte: dateRange.start,
        $lte: dateRange.end,
      },
    })
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 });

    const byPaymentMode = {
      cash: { count: 0, total: 0 },
      upi: { count: 0, total: 0 },
      udhaar: { count: 0, total: 0 },
    };

    let totalSales = 0;
    for (const bill of bills) {
      totalSales += bill.grandTotal;

      const paymentModeStats = byPaymentMode[bill.paymentMode];
      if (paymentModeStats) {
        paymentModeStats.count += 1;
        paymentModeStats.total += bill.grandTotal;
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Daily report retrieved successfully',
      data: {
        date: req.query.date,
        totalSales,
        billCount: bills.length,
        byPaymentMode,
        bills,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getMonthlyReport = async (req, res, next) => {
  try {
    const monthRange = parseLocalMonth(req.query.month);

    if (!monthRange) {
      return res.status(400).json({
        success: false,
        message: 'A valid month in YYYY-MM format is required',
        data: null,
      });
    }

    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const dailyResults = await Bill.aggregate([
      {
        $match: {
          createdAt: {
            $gte: monthRange.start,
            $lte: monthRange.end,
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: timeZone,
            },
          },
          bills: { $sum: 1 },
          total: { $sum: '$grandTotal' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const daily = dailyResults.map((item) => ({
      date: item._id,
      bills: item.bills,
      total: item.total,
    }));
    const monthTotal = daily.reduce((sum, item) => sum + item.total, 0);

    return res.status(200).json({
      success: true,
      message: 'Monthly report retrieved successfully',
      data: { daily, monthTotal },
    });
  } catch (error) {
    return next(error);
  }
};

const getPendingUdhaarReport = async (req, res, next) => {
  try {
    const customers = await Customer.find({ balance: { $gt: 0 } }).sort({
      balance: -1,
    });
    const totalPending = customers.reduce(
      (sum, customer) => sum + customer.balance,
      0
    );

    return res.status(200).json({
      success: true,
      message: 'Pending udhaar report retrieved successfully',
      data: { customers, totalPending },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDailyReport,
  getMonthlyReport,
  getPendingUdhaarReport,
};
