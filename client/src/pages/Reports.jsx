import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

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
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const formatDate = (value) => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
};

const paymentBadges = {
  cash: { className: 'bg-success', label: 'Cash' },
  upi: { className: 'bg-info text-dark', label: 'UPI' },
  udhaar: { className: 'bg-warning text-dark', label: 'Udhaar' },
};

const getPaymentBadge = (mode) =>
  paymentBadges[mode] || {
    className: 'bg-secondary',
    label: mode || 'Unknown',
  };

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

function Reports() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('daily');
  const [date, setDate] = useState(getLocalDate);
  const [month, setMonth] = useState(getLocalMonth);
  const [dailyReport, setDailyReport] = useState(null);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [udhaarReport, setUdhaarReport] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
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

  const renderEmpty = (columns, message) => (
    <tr>
      <td className="text-center text-secondary py-5" colSpan={columns}>
        {message}
      </td>
    </tr>
  );

  return (
    <div className="container mt-4">
      <div className="mb-4">
        <p className="text-success text-uppercase small fw-semibold mb-2">
          Store insights
        </p>
        <h1 className="h3 fw-bold text-dark mb-1">Reports</h1>
        <p className="text-secondary mb-0">
          Review sales and outstanding customer balances.
        </p>
      </div>

      <section className="custom-card p-3 p-md-4">
        <ul className="nav nav-tabs mb-4" role="tablist">
          {[
            { id: 'daily', label: 'Daily' },
            { id: 'monthly', label: 'Monthly' },
            { id: 'udhaar', label: 'Udhaar' },
          ].map((tab) => (
            <li className="nav-item" role="presentation" key={tab.id}>
              <button
                className={`nav-link${activeTab === tab.id ? ' active' : ''}`}
                id={`reports-${tab.id}-tab`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
              >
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
          <div role="tabpanel" aria-labelledby="reports-daily-tab">
            <div className="row g-3 align-items-end mb-4">
              <div className="col-12 col-sm-6 col-md-4">
                <label className="form-label fw-semibold" htmlFor="daily-date">
                  Report date
                </label>
                <input
                  className="form-control"
                  id="daily-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </div>
            </div>

            {dailyReport && !isLoading && !pageError && (
              <>
                <div className="row g-3 mb-4">
                  <div className="col-12 col-md-4">
                    <div className="custom-card p-3 h-100">
                      <p className="small text-secondary mb-1">Total Sales</p>
                      <p className="h4 text-success fw-bold mb-0">
                        {formatCurrency(dailyReport.totalSales)}
                      </p>
                    </div>
                  </div>
                  <div className="col-12 col-md-4">
                    <div className="custom-card p-3 h-100">
                      <p className="small text-secondary mb-1">Bill Count</p>
                      <p className="h4 fw-bold mb-0">{dailyReport.billCount}</p>
                    </div>
                  </div>
                  <div className="col-12 col-md-4">
                    <div className="custom-card p-3 h-100">
                      <p className="small text-secondary mb-2">
                        Sales by Payment Mode
                      </p>
                      <div className="d-flex flex-wrap gap-2">
                        {['cash', 'upi', 'udhaar'].map((mode) => {
                          const stats = dailyReport.byPaymentMode[mode] || {
                            count: 0,
                            total: 0,
                          };
                          const badge = getPaymentBadge(mode);

                          return (
                            <span
                              className={`badge ${badge.className}`}
                              key={mode}
                            >
                              {badge.label}: {formatCurrency(stats.total)} (
                              {stats.count})
                            </span>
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

            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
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
                      ? renderEmpty(5, 'Unable to load the daily report.')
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
                                <td className="fw-semibold text-success">
                                  {bill.billNumber}
                                </td>
                                <td className="text-nowrap">
                                  {formatDateTime(bill.createdAt)}
                                </td>
                                <td>{bill.customer?.name || 'Walk-in'}</td>
                                <td className="text-end text-nowrap fw-semibold">
                                  {formatCurrency(bill.grandTotal)}
                                </td>
                                <td>
                                  <span className={`badge ${badge.className}`}>
                                    {badge.label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        : renderEmpty(5, 'No bills found for this date.')}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'monthly' && (
          <div role="tabpanel" aria-labelledby="reports-monthly-tab">
            <div className="row g-3 align-items-end mb-4">
              <div className="col-12 col-sm-6 col-md-4">
                <label
                  className="form-label fw-semibold"
                  htmlFor="monthly-month"
                >
                  Report month
                </label>
                <input
                  className="form-control"
                  id="monthly-month"
                  type="month"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                />
              </div>
            </div>

            {monthlyReport && !isLoading && !pageError && (
              <div className="custom-card p-3 p-md-4 mb-4">
                <p className="small text-secondary mb-1">Month Total</p>
                <p className="h3 text-success fw-bold mb-0">
                  {formatCurrency(monthlyReport.monthTotal)}
                </p>
              </div>
            )}

            <div className="table-responsive">
              <table className="table align-middle mb-0">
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
                      ? renderEmpty(3, 'Unable to load the monthly report.')
                      : monthlyReport?.daily.length
                        ? monthlyReport.daily.map((day) => (
                            <tr key={day.date}>
                              <td>{formatDate(day.date)}</td>
                              <td className="text-end">{day.bills}</td>
                              <td className="text-end fw-semibold">
                                {formatCurrency(day.total)}
                              </td>
                            </tr>
                          ))
                        : renderEmpty(3, 'No bills found for this month.')}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'udhaar' && (
          <div role="tabpanel" aria-labelledby="reports-udhaar-tab">
            {udhaarReport && !isLoading && !pageError && (
              <div className="custom-card p-3 p-md-4 mb-4">
                <p className="small text-secondary mb-1">Total Pending</p>
                <p className="h3 text-danger fw-bold mb-0">
                  {formatCurrency(udhaarReport.totalPending)}
                </p>
              </div>
            )}

            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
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
                      ? renderEmpty(3, 'Unable to load the Udhaar report.')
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
                                onKeyDown={(event) =>
                                  handleRowKeyDown(event, openCustomer)
                                }
                              >
                                <td className="fw-semibold text-success">
                                  {customer.name}
                                </td>
                                <td>{customer.phone || '—'}</td>
                                <td className="text-end">
                                  <span className="badge bg-danger">
                                    {formatCurrency(customer.balance)}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        : renderEmpty(3, 'No pending Udhaar found.')}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default Reports;
