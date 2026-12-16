import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDateTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const paymentBadges = {
  cash: { className: 'payment-mode-badge--cash', label: 'Cash' },
  upi: { className: 'payment-mode-badge--upi', label: 'UPI' },
  udhaar: { className: 'payment-mode-badge--udhaar', label: 'Udhaar' },
};

function Bills() {
  const navigate = useNavigate();
  const [bills, setBills] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [billNumber, setBillNumber] = useState('');
  const [customer, setCustomer] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(true);
  const [pageError, setPageError] = useState('');
  const [customersError, setCustomersError] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadBills = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/bills', {
          params: {
            page,
            limit: 10,
            ...(fromDate ? { from: fromDate } : {}),
            ...(toDate ? { to: toDate } : {}),
            ...(billNumber.trim() ? { billNumber: billNumber.trim() } : {}),
            ...(customer ? { customer } : {}),
          },
        });
        const result = response.data?.data;

        if (
          !Array.isArray(result?.bills) ||
          typeof result.total !== 'number' ||
          typeof result.page !== 'number' ||
          typeof result.pages !== 'number'
        ) {
          throw new Error('The server returned an invalid bills response.');
        }

        if (isCurrent) {
          setBills(result.bills);
          setTotal(result.total);
          setPage(result.page);
          setPages(result.pages);
        }
      } catch (error) {
        if (isCurrent) {
          setPageError(getErrorMessage(error, 'Unable to load bills.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadBills();

    return () => {
      isCurrent = false;
    };
  }, [billNumber, customer, fromDate, page, toDate]);

  useEffect(() => {
    let isCurrent = true;

    const loadCustomers = async () => {
      setIsLoadingCustomers(true);
      setCustomersError('');

      try {
        const response = await api.get('/customers');
        const customerList = response.data?.data;

        if (!Array.isArray(customerList)) {
          throw new Error('The server returned an invalid customers response.');
        }

        if (isCurrent) {
          setCustomers(customerList);
        }
      } catch (error) {
        if (isCurrent) {
          setCustomersError(
            getErrorMessage(error, 'Unable to load customers.')
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoadingCustomers(false);
        }
      }
    };

    loadCustomers();

    return () => {
      isCurrent = false;
    };
  }, []);

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const openBill = (billId) => {
    navigate(`/bills/${billId}`);
  };

  const handleRowKeyDown = (event, billId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openBill(billId);
    }
  };

  return (
    <div className="container mt-4">
      <div className="mb-4">
        <p className="text-success text-uppercase small fw-semibold mb-2">
          Sales and billing
        </p>
        <h1 className="h3 fw-bold text-dark mb-1">Bills</h1>
        <p className="text-secondary mb-0">
          Review and find previously created bills.
        </p>
      </div>

      {pageError && (
        <div className="alert alert-danger" role="alert">
          {pageError}
        </div>
      )}

      <section className="custom-card p-3 p-md-4">
        <div className="row g-3 mb-4">
          <div className="col-12 col-sm-6 col-lg-3">
            <label className="form-label fw-semibold" htmlFor="bills-from-date">
              From date
            </label>
            <input
              className="form-control"
              id="bills-from-date"
              type="date"
              value={fromDate}
              onChange={updateFilter(setFromDate)}
            />
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <label className="form-label fw-semibold" htmlFor="bills-to-date">
              To date
            </label>
            <input
              className="form-control"
              id="bills-to-date"
              type="date"
              value={toDate}
              onChange={updateFilter(setToDate)}
            />
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <label
              className="form-label fw-semibold"
              htmlFor="bills-number-search"
            >
              Bill number
            </label>
            <input
              className="form-control"
              id="bills-number-search"
              type="search"
              placeholder="Search bill number"
              value={billNumber}
              onChange={updateFilter(setBillNumber)}
            />
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <label className="form-label fw-semibold" htmlFor="bills-customer">
              Customer
            </label>
            <select
              className="form-select"
              id="bills-customer"
              value={customer}
              onChange={updateFilter(setCustomer)}
              disabled={isLoadingCustomers}
            >
              <option value="">All customers</option>
              {customers.map((item) => (
                <option key={item._id || item.id} value={item._id || item.id}>
                  {item.name} ({item.phone})
                </option>
              ))}
            </select>
            {customersError && (
              <div className="form-text text-danger" role="alert">
                {customersError}
              </div>
            )}
          </div>
        </div>

        <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
          <h2 className="h5 fw-semibold text-dark mb-0">Bill history</h2>
          <span className="small text-secondary">
            {total} {total === 1 ? 'bill' : 'bills'}
          </span>
        </div>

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
              {isLoading ? (
                <tr>
                  <td className="text-center text-secondary py-5" colSpan="5">
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />
                    Loading bills...
                  </td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td className="text-center text-secondary py-5" colSpan="5">
                    {pageError ? 'Unable to load bills.' : 'No bills found.'}
                  </td>
                </tr>
              ) : (
                bills.map((bill) => {
                  const billId = bill._id || bill.id;
                  const payment = paymentBadges[bill.paymentMode] || {
                    className: 'payment-mode-badge--other',
                    label: bill.paymentMode || 'Unknown',
                  };

                  return (
                    <tr
                      key={billId}
                      role="button"
                      tabIndex={0}
                      onClick={() => openBill(billId)}
                      onKeyDown={(event) => handleRowKeyDown(event, billId)}
                    >
                      <td className="fw-semibold text-success">
                        {bill.billNumber}
                      </td>
                      <td className="text-nowrap">
                        {formatDateTime(bill.createdAt)}
                      </td>
                      <td
                        className="bill-customer-name"
                        title={bill.customer?.name || 'Walk-in'}
                      >
                        {bill.customer?.name || 'Walk-in'}
                      </td>
                      <td className="text-end text-nowrap fw-semibold">
                        {formatCurrency(bill.grandTotal)}
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill bill-payment-badge ${payment.className}`}
                        >
                          {payment.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mt-4">
          <span className="small text-secondary">
            Page {page} of {Math.max(pages, 1)}
          </span>
          {pages > 1 && (
            <nav aria-label="Bill pages">
              <ul className="pagination pagination-sm flex-wrap mb-0">
                <li className={`page-item${page <= 1 ? ' disabled' : ''}`}>
                  <button
                    className="page-link"
                    type="button"
                    onClick={() => setPage((currentPage) => currentPage - 1)}
                    disabled={page <= 1 || isLoading}
                  >
                    Previous
                  </button>
                </li>
                {Array.from({ length: pages }, (_, index) => index + 1).map(
                  (pageNumber) => (
                    <li
                      className={`page-item${
                        pageNumber === page ? ' active' : ''
                      }`}
                      key={pageNumber}
                    >
                      <button
                        className="page-link"
                        type="button"
                        aria-current={
                          pageNumber === page ? 'page' : undefined
                        }
                        onClick={() => setPage(pageNumber)}
                        disabled={isLoading}
                      >
                        {pageNumber}
                      </button>
                    </li>
                  )
                )}
                <li className={`page-item${page >= pages ? ' disabled' : ''}`}>
                  <button
                    className="page-link"
                    type="button"
                    onClick={() => setPage((currentPage) => currentPage + 1)}
                    disabled={page >= pages || isLoading}
                  >
                    Next
                  </button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}

export default Bills;
