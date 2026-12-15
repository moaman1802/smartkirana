const assert = require('node:assert/strict');
const { randomInt, randomUUID } = require('node:crypto');
const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000/api';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const TEST_PASSWORD = `${randomUUID()}Aa1!`;
const SELLING_PRICE = 12.5;
const INITIAL_STOCK = 20;
const PAYMENT_AMOUNT = 7.5;
const MONEY_TOLERANCE = 0.000001;
let currentStep = 'initial setup';

const localDateParts = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return {
    date: `${year}-${month}-${day}`,
    month: `${year}-${month}`,
  };
};

const verify = (condition, message) => {
  assert.ok(condition, message);
  console.log(`  ✓ ${message}`);
};

const verifyMoney = (actual, expected, label) => {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) < MONEY_TOLERANCE,
    `${label}: expected ${expected}, received ${actual}`
  );
  console.log(`  ✓ ${label}: ${actual}`);
};

const runStep = async (name, action) => {
  currentStep = name;
  const result = await action();
  console.log(`PASS ${name}`);
  return result;
};

const request = async (method, endpoint, { token, body, expectedStatus = 200 } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    throw new Error(`Request failed for ${method} ${endpoint}: ${error.message}`);
  }

  const responseText = await response.text();
  let payload;
  try {
    payload = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new Error(
      `${method} ${endpoint} returned non-JSON data (HTTP ${response.status}): ${responseText}`
    );
  }

  if (response.status !== expectedStatus) {
    throw new Error(
      `${method} ${endpoint}: expected HTTP ${expectedStatus}, received ${response.status}: ${
        payload?.message || responseText || 'No response message'
      }`
    );
  }

  if (!payload || payload.success !== true || !Object.hasOwn(payload, 'data')) {
    throw new Error(
      `${method} ${endpoint} returned an invalid success response: ${responseText}`
    );
  }

  return payload.data;
};

const fetchProduct = (token, productId) =>
  request('GET', `/products/${productId}`, { token });

const fetchCustomer = (token, customerId) =>
  request('GET', `/customers/${customerId}`, { token });

const findDayTotal = (dailyRows, date) =>
  dailyRows.find((row) => row.date === date)?.total || 0;

const runFullFlow = async () => {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error(
      'Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env or the process environment.'
    );
  }

  const { date, month } = localDateParts();
  const uniqueSuffix = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  const categoryName = `Full Flow Category ${uniqueSuffix}`;
  const staffEmail = `full-flow-${uniqueSuffix}@example.test`;
  const customerPhone = String(randomInt(1000000000, 10000000000));
  const expectedCashSales = SELLING_PRICE * 2;
  const expectedUdhaarSales = SELLING_PRICE * 3;
  const expectedTotalSales = expectedCashSales + expectedUdhaarSales;

  const adminToken = await runStep('Login as admin', async () => {
    const data = await request('POST', '/auth/login', {
      body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
      expectedStatus: 200,
    });
    verify(typeof data.token === 'string' && data.token.length > 0, 'Admin token received');
    return data.token;
  });

  const baseline = await runStep('Snapshot existing dashboard and report totals', async () => {
    const [dashboard, daily, monthly] = await Promise.all([
      request('GET', '/reports/dashboard', { token: adminToken }),
      request('GET', `/reports/daily?date=${date}`, { token: adminToken }),
      request('GET', `/reports/monthly?month=${month}`, { token: adminToken }),
    ]);

    verify(
      Number.isFinite(dashboard.todaySales) && Number.isFinite(dashboard.todayBills),
      'Dashboard baseline contains sales and bill totals'
    );
    verify(
      Number.isFinite(daily.totalSales) && Number.isFinite(daily.billCount),
      'Daily report baseline contains sales and bill totals'
    );
    verify(Number.isFinite(monthly.monthTotal), 'Monthly report baseline contains month total');

    return {
      dashboardSales: dashboard.todaySales,
      dashboardBills: dashboard.todayBills,
      dailySales: daily.totalSales,
      dailyBills: daily.billCount,
      dailyCash: daily.byPaymentMode.cash,
      dailyUdhaar: daily.byPaymentMode.udhaar,
      monthlySales: monthly.monthTotal,
      monthlyDaySales: findDayTotal(monthly.daily, date),
    };
  });

  const category = await runStep('Create a unique category', async () => {
    const data = await request('POST', '/categories', {
      token: adminToken,
      expectedStatus: 201,
      body: { name: categoryName },
    });
    verify(typeof data._id === 'string', 'Category was created');
    return data;
  });

  const product = await runStep('Create a product with known price and stock', async () => {
    const data = await request('POST', '/products', {
      token: adminToken,
      expectedStatus: 201,
      body: {
        name: `Full Flow Product ${uniqueSuffix}`,
        category: category._id,
        unit: 'piece',
        purchasePrice: 10,
        sellingPrice: SELLING_PRICE,
        quantity: INITIAL_STOCK,
        lowStockLimit: 5,
        isActive: true,
      },
    });
    verify(data.quantity === INITIAL_STOCK, `Initial product stock is ${INITIAL_STOCK}`);
    verifyMoney(data.sellingPrice, SELLING_PRICE, 'Product selling price');
    return data;
  });

  const staff = await runStep('Create a staff account and log in', async () => {
    const createdStaff = await request('POST', '/users', {
      token: adminToken,
      expectedStatus: 201,
      body: {
        name: `Full Flow Staff ${uniqueSuffix}`,
        email: staffEmail,
        password: TEST_PASSWORD,
        role: 'staff',
      },
    });
    verify(typeof createdStaff._id === 'string', 'Staff account was created');

    const loginData = await request('POST', '/auth/login', {
      expectedStatus: 200,
      body: { email: staffEmail, password: TEST_PASSWORD },
    });
    verify(typeof loginData.token === 'string' && loginData.token.length > 0, 'Staff token received');
    return { user: createdStaff, token: loginData.token };
  });

  const customer = await runStep('Create a customer as staff', async () => {
    const data = await request('POST', '/customers', {
      token: staff.token,
      expectedStatus: 201,
      body: {
        name: `Full Flow Customer ${uniqueSuffix}`,
        phone: customerPhone,
        address: 'Automated API flow test',
      },
    });
    verify(data.phone === customerPhone, 'Customer has a unique 10-digit phone');
    verifyMoney(data.balance, 0, 'New customer balance');
    return data;
  });

  await runStep('Create a cash bill and verify stock and customer balance', async () => {
    const bill = await request('POST', '/bills', {
      token: staff.token,
      expectedStatus: 201,
      body: {
        customer: customer._id,
        items: [{ product: product._id, quantity: 2 }],
        discount: 0,
        paymentMode: 'cash',
      },
    });
    verify(bill.paymentMode === 'cash', 'Cash bill was created');
    verifyMoney(bill.grandTotal, expectedCashSales, 'Cash bill grand total');

    const [updatedProduct, updatedCustomer] = await Promise.all([
      fetchProduct(staff.token, product._id),
      fetchCustomer(staff.token, customer._id),
    ]);
    verify(updatedProduct.quantity === INITIAL_STOCK - 2, 'Stock decreased by 2 after cash bill');
    verifyMoney(updatedCustomer.balance, 0, 'Customer balance is unchanged after cash bill');
  });

  const udhaarBill = await runStep('Create an Udhaar bill and verify stock and balance', async () => {
    const bill = await request('POST', '/bills', {
      token: staff.token,
      expectedStatus: 201,
      body: {
        customer: customer._id,
        items: [{ product: product._id, quantity: 3 }],
        discount: 0,
        paymentMode: 'udhaar',
      },
    });
    verify(bill.paymentMode === 'udhaar', 'Udhaar bill was created');
    verifyMoney(bill.grandTotal, expectedUdhaarSales, 'Udhaar bill grand total');

    const [updatedProduct, updatedCustomer] = await Promise.all([
      fetchProduct(staff.token, product._id),
      fetchCustomer(staff.token, customer._id),
    ]);
    verify(updatedProduct.quantity === INITIAL_STOCK - 5, 'Stock decreased by 3 after Udhaar bill');
    verifyMoney(
      updatedCustomer.balance,
      bill.grandTotal,
      'Customer balance increased by the Udhaar grand total'
    );
    return bill;
  });

  await runStep('Record a partial cash payment and verify customer balance', async () => {
    const balanceBeforePayment = await fetchCustomer(staff.token, customer._id);
    verify(balanceBeforePayment.balance > PAYMENT_AMOUNT, 'Payment amount is less than pending balance');

    const payment = await request('POST', '/payments', {
      token: staff.token,
      expectedStatus: 201,
      body: {
        customer: customer._id,
        amount: PAYMENT_AMOUNT,
        mode: 'cash',
        note: 'Full flow automated test',
      },
    });
    verifyMoney(payment.amount, PAYMENT_AMOUNT, 'Payment amount');

    const updatedCustomer = await fetchCustomer(staff.token, customer._id);
    verifyMoney(
      updatedCustomer.balance,
      balanceBeforePayment.balance - PAYMENT_AMOUNT,
      'Customer balance decreased by the payment amount'
    );
  });

  await runStep('Verify dashboard, daily, and monthly report totals', async () => {
    const [dashboard, daily, monthly] = await Promise.all([
      request('GET', '/reports/dashboard', { token: adminToken }),
      request('GET', `/reports/daily?date=${date}`, { token: adminToken }),
      request('GET', `/reports/monthly?month=${month}`, { token: adminToken }),
    ]);

    verifyMoney(
      dashboard.todaySales,
      baseline.dashboardSales + expectedTotalSales,
      'Dashboard todaySales includes both test bills'
    );
    verify(
      dashboard.todayBills === baseline.dashboardBills + 2,
      `Dashboard todayBills increased by 2 (expected ${baseline.dashboardBills + 2}, received ${dashboard.todayBills})`
    );
    verifyMoney(
      daily.totalSales,
      baseline.dailySales + expectedTotalSales,
      'Daily report totalSales includes both test bills'
    );
    verify(
      daily.billCount === baseline.dailyBills + 2,
      `Daily report billCount increased by 2 (expected ${baseline.dailyBills + 2}, received ${daily.billCount})`
    );
    verifyMoney(
      daily.byPaymentMode.cash.total,
      baseline.dailyCash.total + expectedCashSales,
      'Daily cash total includes the cash bill'
    );
    verifyMoney(
      daily.byPaymentMode.udhaar.total,
      baseline.dailyUdhaar.total + expectedUdhaarSales,
      'Daily Udhaar total includes the Udhaar bill'
    );
    verifyMoney(
      monthly.monthTotal,
      baseline.monthlySales + expectedTotalSales,
      'Monthly report monthTotal includes both test bills'
    );
    verifyMoney(
      findDayTotal(monthly.daily, date),
      baseline.monthlyDaySales + expectedTotalSales,
      'Monthly day total includes both test bills'
    );

    const reportBillIds = new Set(daily.bills.map((bill) => String(bill._id)));
    verify(
      reportBillIds.has(String(udhaarBill._id)),
      'Daily report includes the created Udhaar bill'
    );
  });

  console.log('\nFULL FLOW PASSED');
  console.log(`Date checked: ${date}`);
  console.log(`Monthly period checked: ${month}`);
  console.log(`Expected sales from test bills: ${expectedTotalSales}`);
  console.log(`Created category: ${category._id}`);
  console.log(`Created product: ${product._id}`);
  console.log(`Created staff user: ${staff.user._id}`);
  console.log(`Created customer: ${customer._id}`);
  console.log(`Created Udhaar bill: ${udhaarBill._id}`);
  console.log('Test records remain in the database for inspection.');
};

runFullFlow().catch((error) => {
  console.error(`\nFULL FLOW FAILED at "${currentStep}"`);
  console.error(error.stack || error.message || error);
  process.exitCode = 1;
});
