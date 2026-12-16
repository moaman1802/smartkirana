import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import './Reports.css';

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getLocalMonth = () => getLocalDate().slice(0, 7);

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDateTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
};

const formatDate = (value) => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
};

const paymentBadges = {
  cash: { className: 'reports-payment-badge--cash', label: 'Cash' },
  upi: { className: 'reports-payment-badge--upi', label: 'UPI' },
  udhaar: { className: 'reports-payment-badge--udhaar', label: 'Udhaar' },
};

const getPaymentBadge = (mode) =>
  paymentBadges[mode] || {
    className: 'reports-payment-badge--other',
    label: mode || 'Unknown',
  };

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const paymentModes = ['cash', 'upi', 'udhaar'];

function Reports() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('daily');
  const [date, setDate] = useState(getLocalDate);
  const [month, setMonth] = useState(getLocalMonth);
  const [dailyReport, setDailyReport] = useState(null);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [udhaarReport, setUdhaarReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadReport = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        let response;

        if (activeTab === 'daily') {
          response = await api.get('/reports/daily', { params: { date } });
          const result = response.data?.data;

          if (
            !result ||
            typeof result.totalSales !== 'number' ||
            typeof result.billCount !== 'number' ||
            !Array.isArray(result.bills) ||
            !result.byPaymentMode
          ) {
            throw new Error('The server returned an invalid daily report.');
          }

          if (isCurrent) {
            setDailyReport(result);
          }
        } else if (activeTab === 'monthly') {
          response = await api.get('/reports/monthly', { params: { month } });
          const result = response.data?.data;

          if (
            !result ||
            typeof result.monthTotal !== 'number' ||
            !Array.isArray(result.daily)
          ) {
            throw new Error('The server returned an invalid monthly report.');
          }

          if (isCurrent) {
            setMonthlyReport(result);
          }
        } else {
          response = await api.get('/reports/udhaar');
          const result = response.data?.data;

          if (
            !result ||
            typeof result.totalPending !== 'number' ||
            !Array.isArray(result.customers)
          ) {
            throw new Error('The server returned an invalid Udhaar report.');
          }

          if (isCurrent) {
            setUdhaarReport(result);
          }
        }
      } catch (error) {
        if (isCurrent) {
          setPageError(getErrorMessage(error, 'Unable to load this report.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadReport();

    return () => {
      isCurrent = false;
    };
  }, [activeTab, date, month]);

  const openBill = (billId) => {
    navigate(`/bills/${billId}`);
  };

  const handleRowKeyDown = (event, callback) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      callback();
    }
  };

  const renderLoading = (columns) => (
    <tr>
      <td className="text-center text-secondary py-5" colSpan={columns}>
        <span
          className="spinner-border spinner-border-sm me-2"
          aria-hidden="true"
        />
        Loading report...
      </td>
    </tr>
  );

  const renderErrorRow = (columns, message) => (
    <tr>
      <td className="text-center text-secondary py-5" colSpan={columns}>
        {message}
      </td>
    </tr>
  );

  const renderEmptyState = (
    columns,
    { icon, title, subtitle, action, positive = false }
  ) => (
    <tr>
      <td className="p-0" colSpan={columns}>
        <div
          className={`reports-empty-state${positive ? ' reports-empty-state--positive' : ''}`}
        >
          <span className="reports-empty-icon" aria-hidden="true">
            <i className={`bi ${icon}`} />
          </span>
          <h3 className="h6 fw-bold text-dark mb-1">{title}</h3>
          {subtitle && (
            <p className="small text-secondary mb-3">{subtitle}</p>
          )}
          {action}
        </div>
      </td>
    </tr>
  );

  return (
    <div className="container reports-page mt-4 mb-5">
      <div className="mb-4">
        <p className="reports-eyebrow text-uppercase small fw-semibold mb-2">
          Store insights
        </p>
        <h1 className="h3 fw-bold text-dark mb-1">Reports</h1>
        <p className="text-secondary mb-0">
          Review sales and outstanding customer balances.
        </p>
      </div>

      <section className="custom-card reports-shell p-3 p-md-4">
        <ul
          className="reports-tabs mb-4"
          role="tablist"
          aria-label="Report type"
        >
          {[
            { id: 'daily', label: 'Daily', icon: 'bi-calendar-day' },
            { id: 'monthly', label: 'Monthly', icon: 'bi-calendar-month' },
            { id: 'udhaar', label: 'Udhaar', icon: 'bi-wallet2' },
          ].map((tab) => (
            <li className="nav-item" role="presentation" key={tab.id}>
              <button
                className={`reports-tab${activeTab === tab.id ? ' active' : ''}`}
                id={`reports-${tab.id}-tab`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`reports-${tab.id}-panel`}
                onClick={() => setActiveTab(tab.id)}
              >
                <i className={`bi ${tab.icon}`} aria-hidden="true" />
                {tab.label}
              </button>
            </li>
          ))}
        </ul>

        {pageError && (
          <div className="alert alert-danger" role="alert">
            {pageError}
          </div>
        )}

        {activeTab === 'daily' && (
          <div
            role="tabpanel"
            id="reports-daily-panel"
            aria-labelledby="reports-daily-tab"
          >
            <div className="reports-filter-bar mb-4">
              <div className="reports-filter-field">
                <label className="reports-filter-label" htmlFor="daily-date">
                  <i className="bi bi-calendar-day" aria-hidden="true" />
                  Report date
                </label>
                <input
                  className="form-control reports-date-input"
                  id="daily-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </div>
              <button
                className="btn reports-filter-reset"
                type="button"
                onClick={() => setDate(getLocalDate())}
              >
                <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />
                Today
              </button>
            </div>

            {dailyReport && !isLoading && !pageError && (
              <>
                <div className="row g-3 mb-4 reports-summary-row">
                  <div className="col-12 col-md-4">
                    <div className="reports-summary-card reports-summary-card--primary h-100">
                      <div className="reports-summary-heading">
                        <span className="reports-summary-icon">
                          <i className="bi bi-currency-rupee" aria-hidden="true" />
                        </span>
                        <p className="reports-summary-label mb-0">Total Sales</p>
                      </div>
                      <p className="reports-summary-value reports-summary-value--large mb-1">
                        {formatCurrency(dailyReport.totalSales)}
                      </p>
                      <p className="reports-summary-helper mb-0">
                        Revenue for selected date
                      </p>
                    </div>
                  </div>
                  <div className="col-12 col-md-4">
                    <div className="reports-summary-card reports-summary-card--secondary h-100">
                      <div className="reports-summary-heading">
                        <span className="reports-summary-icon reports-summary-icon--slate">
                          <i className="bi bi-receipt" aria-hidden="true" />
                        </span>
                        <p className="reports-summary-label mb-0">Bill Count</p>
                      </div>
                      <p className="reports-summary-value mb-1">
                        {dailyReport.billCount.toLocaleString('en-IN')}
                      </p>
                      <p className="reports-summary-helper reports-summary-helper--muted mb-0">
                        Bills issued on this date
                      </p>
                    </div>
                  </div>
                  <div className="col-12 col-md-4">
                    <div className="reports-summary-card reports-summary-card--payment h-100">
                      <div className="reports-summary-heading mb-2">
                        <span className="reports-summary-icon reports-summary-icon--bronze">
                          <i className="bi bi-wallet2" aria-hidden="true" />
                        </span>
                        <p className="reports-summary-label mb-0">
                          Sales by Payment Mode
                        </p>
                      </div>
                      <div className="reports-payment-list">
                        {paymentModes.map((mode) => {
                          const stats = dailyReport.byPaymentMode[mode] || {
                            count: 0,
                            total: 0,
                          };
                          const badge = getPaymentBadge(mode);

                          return (
                            <div
                              className={`reports-payment-row ${badge.className}`}
                              key={mode}
                            >
                              <span className="reports-payment-name">
                                {badge.label}
                              </span>
                              <span className="reports-payment-count">
                                {stats.count.toLocaleString('en-IN')} bills
                              </span>
                              <strong className="reports-payment-total">
                                {formatCurrency(stats.total)}
                              </strong>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <h2 className="h5 fw-semibold text-dark mb-3">
                  Bills for {formatDate(dailyReport.date || date)}
                </h2>
              </>
            )}

            <div className="reports-table-shell">
              <div className="table-responsive">
              <table className="table table-hover reports-table align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Bill Number</th>
                    <th scope="col">Date &amp; Time</th>
                    <th scope="col">Customer</th>
                    <th scope="col" className="text-end">
                      Grand Total
                    </th>
                    <th scope="col">Payment Mode</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading
                    ? renderLoading(5)
                    : pageError
                    ? renderErrorRow(5, 'Unable to load the daily report.')
                      : dailyReport?.bills.length
                        ? dailyReport.bills.map((bill) => {
                            const billId = bill._id || bill.id;
                            const badge = getPaymentBadge(bill.paymentMode);

                            return (
                              <tr
                                key={billId}
                                role="button"
                                tabIndex={0}
                                onClick={() => openBill(billId)}
                                onKeyDown={(event) =>
                                  handleRowKeyDown(event, () =>
                                    openBill(billId)
                                  )
                                }
                              >
                                <td>
                                  <span className="reports-bill-number">
                                    {bill.billNumber}
                                  </span>
                                  <i
                                    className="bi bi-chevron-right reports-row-chevron"
                                    aria-hidden="true"
                                  />
                                </td>
                                <td className="text-nowrap">
                                  {formatDateTime(bill.createdAt)}
                                </td>
                                <td
                                  className="reports-customer-name"
                                  title={bill.customer?.name || 'Walk-in'}
                                >
                                  {bill.customer?.name || 'Walk-in'}
                                </td>
                                <td className="text-end text-nowrap fw-semibold reports-number">
                                  {formatCurrency(bill.grandTotal)}
                                </td>
                                <td>
                                  <span className={`reports-payment-badge ${badge.className}`}>
                                    {badge.label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        : renderEmptyState(5, {
                            icon: 'bi-receipt',
                            title: 'No bills found for this date',
                            subtitle: 'Try another date or create a new bill.',
                            action: (
                              <Link
                                className="btn btn-sm btn-success"
                                to="/billing"
                              >
                                <i className="bi bi-plus-lg me-2" aria-hidden="true" />
                                New Bill
                              </Link>
                            ),
                          })}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'monthly' && (
          <div
            role="tabpanel"
            id="reports-monthly-panel"
            aria-labelledby="reports-monthly-tab"
          >
            <div className="reports-filter-bar mb-4">
              <div className="reports-filter-field">
                <label className="reports-filter-label" htmlFor="monthly-month">
                  <i className="bi bi-calendar-month" aria-hidden="true" />
                  Report month
                </label>
                <input
                  className="form-control reports-date-input"
                  id="monthly-month"
                  type="month"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                />
              </div>
              <button
                className="btn reports-filter-reset"
                type="button"
                onClick={() => setMonth(getLocalMonth())}
              >
                <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />
                This Month
              </button>
            </div>

            {monthlyReport && !isLoading && !pageError && (
              <div className="row g-3 mb-4 reports-summary-row">
                <div className="col-12 col-md-6">
                  <div className="reports-summary-card reports-summary-card--monthly h-100">
                    <div className="reports-summary-heading">
                      <span className="reports-summary-icon">
                        <i className="bi bi-calendar-month" aria-hidden="true" />
                      </span>
                      <p className="reports-summary-label mb-0">Month Total</p>
                    </div>
                    <p className="reports-summary-value reports-summary-value--large mb-1">
                      {formatCurrency(monthlyReport.monthTotal)}
                    </p>
                    <p className="reports-summary-helper mb-0">
                      Revenue for selected month
                    </p>
                  </div>
                </div>
                <div className="col-12 col-md-6">
                  <div className="reports-summary-card reports-summary-card--secondary h-100">
                    <div className="reports-summary-heading">
                      <span className="reports-summary-icon reports-summary-icon--slate">
                        <i className="bi bi-receipt" aria-hidden="true" />
                      </span>
                      <p className="reports-summary-label mb-0">
                        Bills this month
                      </p>
                    </div>
                    <p className="reports-summary-value mb-1">
                      {monthlyReport.daily
                        .reduce((total, day) => total + day.bills, 0)
                        .toLocaleString('en-IN')}
                    </p>
                    <p className="reports-summary-helper reports-summary-helper--muted mb-0">
                      {monthlyReport.daily.length.toLocaleString('en-IN')}{' '}
                      {monthlyReport.daily.length === 1
                        ? 'day with sales'
                        : 'days with sales'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="reports-table-shell">
              <div className="table-responsive">
              <table className="table reports-table align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col" className="text-end">
                      Bills Count
                    </th>
                    <th scope="col" className="text-end">
                      Total Sales
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading
                    ? renderLoading(3)
                    : pageError
                      ? renderErrorRow(3, 'Unable to load the monthly report.')
                      : monthlyReport?.daily.length
                        ? monthlyReport.daily.map((day) => (
                            <tr key={day.date}>
                              <td>{formatDate(day.date)}</td>
                              <td className="text-end reports-number">
                                {day.bills.toLocaleString('en-IN')}
                              </td>
                              <td className="text-end fw-semibold reports-number">
                                {formatCurrency(day.total)}
                              </td>
                            </tr>
                          ))
                        : renderEmptyState(3, {
                            icon: 'bi-calendar2-x',
                            title: 'No sales recorded this month',
                            subtitle: 'Try another month to review recorded sales.',
                          })}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'udhaar' && (
          <div
            role="tabpanel"
            id="reports-udhaar-panel"
            aria-labelledby="reports-udhaar-tab"
          >
            {udhaarReport && !isLoading && !pageError && (
              <div className="row g-3 mb-4 reports-summary-row">
                <div className="col-12 col-md-6">
                  <div className="reports-summary-card reports-summary-card--udhaar h-100">
                    <div className="reports-summary-heading">
                      <span className="reports-summary-icon reports-summary-icon--wine">
                        <i className="bi bi-wallet2" aria-hidden="true" />
                      </span>
                      <p className="reports-summary-label mb-0">
                        Total Pending Udhaar
                      </p>
                    </div>
                    <p className="reports-summary-value reports-summary-value--large mb-1">
                      {formatCurrency(udhaarReport.totalPending)}
                    </p>
                    <p className="reports-summary-helper mb-0">
                      Outstanding customer balances
                    </p>
                  </div>
                </div>
                <div className="col-12 col-md-6">
                  <div className="reports-summary-card reports-summary-card--secondary h-100">
                    <div className="reports-summary-heading">
                      <span className="reports-summary-icon reports-summary-icon--slate">
                        <i className="bi bi-people" aria-hidden="true" />
                      </span>
                      <p className="reports-summary-label mb-0">
                        Customers with balance
                      </p>
                    </div>
                    <p className="reports-summary-value mb-1">
                      {udhaarReport.customers.length.toLocaleString('en-IN')}
                    </p>
                    <p className="reports-summary-helper reports-summary-helper--muted mb-0">
                      Customers with pending Udhaar
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="reports-table-shell">
              <div className="table-responsive">
              <table className="table table-hover reports-table align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Phone</th>
                    <th scope="col" className="text-end">
                      Pending Balance
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading
                    ? renderLoading(3)
                    : pageError
                      ? renderErrorRow(3, 'Unable to load the Udhaar report.')
                      : udhaarReport?.customers.length
                        ? udhaarReport.customers.map((customer) => {
                            const customerId = customer._id || customer.id;
                            const openCustomer = () =>
                              navigate(`/customers/${customerId}`);

                            return (
                              <tr
                                key={customerId}
                                role="button"
                                tabIndex={0}
                                onClick={openCustomer}
                                onKeyDown={(event) => {
                                  if (event.target === event.currentTarget) {
                                    handleRowKeyDown(event, openCustomer);
                                  }
                                }}
                              >
                                <td>
                                  <Link
                                    className="reports-customer-link"
                                    to={`/customers/${customerId}`}
                                    onClick={(event) => event.stopPropagation()}
                                  >
                                    {customer.name}
                                  </Link>
                                </td>
                                <td className="text-nowrap">
                                  {customer.phone || '—'}
                                </td>
                                <td className="text-end">
                                  <span className="reports-balance-badge">
                                    {formatCurrency(customer.balance)}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        : renderEmptyState(3, {
                            icon: 'bi-check-lg',
                            title: 'No pending udhaar — all customers are settled',
                            subtitle: 'There are no outstanding customer balances.',
                            positive: true,
                            action: (
                              <Link
                                className="btn btn-sm btn-outline-success"
                                to="/customers"
                              >
                                View Customers
                              </Link>
                            ),
                          })}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default Reports;
