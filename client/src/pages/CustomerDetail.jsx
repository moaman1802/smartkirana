import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const paymentBadges = {
  cash: { className: 'bg-success', label: 'Cash' },
  upi: { className: 'bg-info text-dark', label: 'UPI' },
  udhaar: { className: 'bg-warning text-dark', label: 'Udhaar' },
};

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
};

const formatDateTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [bills, setBills] = useState([]);
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingBills, setIsLoadingBills] = useState(true);
  const [isLoadingPayments, setIsLoadingPayments] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [pageError, setPageError] = useState('');
  const [billsError, setBillsError] = useState('');
  const [paymentsError, setPaymentsError] = useState('');
  const [customerRefreshKey, setCustomerRefreshKey] = useState(0);
  const [paymentRefreshKey, setPaymentRefreshKey] = useState(0);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [paymentNote, setPaymentNote] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [paymentFormError, setPaymentFormError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadCustomer = async () => {
      setIsLoading(true);
      setIsNotFound(false);
      setPageError('');

      try {
        const response = await api.get(`/customers/${id}`);
        const customerData = response.data?.data;

        if (!customerData || typeof customerData !== 'object') {
          throw new Error('The server returned an invalid customer response.');
        }

        if (isCurrent) {
          setCustomer(customerData);
        }
      } catch (error) {
        if (isCurrent) {
          if (error.response?.status === 404) {
            setIsNotFound(true);
          } else {
            setPageError(
              getErrorMessage(error, 'Unable to load customer details.')
            );
          }
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadCustomer();

    return () => {
      isCurrent = false;
    };
  }, [customerRefreshKey, id]);

  useEffect(() => {
    let isCurrent = true;

    const loadBills = async () => {
      setIsLoadingBills(true);
      setBillsError('');

      try {
        const response = await api.get(`/customers/${id}/bills`);
        const billList = response.data?.data;

        if (!Array.isArray(billList)) {
          throw new Error('The server returned an invalid bills response.');
        }

        if (isCurrent) {
          setBills(billList);
        }
      } catch (error) {
        if (isCurrent) {
          setBillsError(getErrorMessage(error, 'Unable to load bill history.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoadingBills(false);
        }
      }
    };

    loadBills();

    return () => {
      isCurrent = false;
    };
  }, [id]);

  useEffect(() => {
    let isCurrent = true;

    const loadPayments = async () => {
      setIsLoadingPayments(true);
      setPaymentsError('');

      try {
        const response = await api.get('/payments', {
          params: { customer: id },
        });
        const paymentList = response.data?.data;

        if (!Array.isArray(paymentList)) {
          throw new Error('The server returned an invalid payments response.');
        }

        if (isCurrent) {
          setPayments(paymentList);
        }
      } catch (error) {
        if (isCurrent) {
          setPaymentsError(
            getErrorMessage(error, 'Unable to load payment history.')
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoadingPayments(false);
        }
      }
    };

    loadPayments();

    return () => {
      isCurrent = false;
    };
  }, [id, paymentRefreshKey]);

  const openPaymentModal = () => {
    setPaymentAmount('');
    setPaymentMode('cash');
    setPaymentNote('');
    setPaymentFormError('');
    setIsPaymentModalOpen(true);
  };

  const closePaymentModal = () => {
    if (isSubmittingPayment) {
      return;
    }

    setIsPaymentModalOpen(false);
    setPaymentFormError('');
  };

  const handleRecordPayment = async (event) => {
    event.preventDefault();
    setPaymentFormError('');

    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount < 0.01 || amount > balance) {
      setPaymentFormError(
        amount > balance
          ? 'Payment amount cannot exceed pending balance'
          : 'Enter a payment amount greater than 0'
      );
      return;
    }

    setIsSubmittingPayment(true);

    try {
      const response = await api.post('/payments', {
        customer: id,
        amount,
        mode: paymentMode,
        note: paymentNote,
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Unable to record payment.');
      }

      setIsPaymentModalOpen(false);
      setPaymentAmount('');
      setPaymentNote('');
      setPaymentSuccess(
        response.data?.message || 'Payment recorded successfully.'
      );
      setCustomerRefreshKey((currentKey) => currentKey + 1);
      setPaymentRefreshKey((currentKey) => currentKey + 1);
    } catch (error) {
      setPaymentFormError(
        getErrorMessage(error, 'Unable to record payment.')
      );
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mt-4">
        <div
          className="d-flex justify-content-center align-items-center gap-2 py-5 text-secondary"
          role="status"
        >
          <span className="spinner-border" aria-hidden="true" />
          <span>Loading customer details...</span>
        </div>
      </div>
    );
  }

  if (isNotFound) {
    return (
      <div className="container mt-4">
        <div className="alert alert-warning" role="alert">
          Customer not found.
        </div>
        <Link className="btn btn-outline-success" to="/customers">
          Back to customers
        </Link>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger" role="alert">
          {pageError}
        </div>
        <Link className="btn btn-outline-success" to="/customers">
          Back to customers
        </Link>
      </div>
    );
  }

  const balance = Number(customer.balance || 0);

  return (
    <div className="container mt-4">
      {paymentSuccess && (
        <div className="alert alert-success" role="status">
          {paymentSuccess}
        </div>
      )}

      <div className="mb-4">
        <Link
          className="text-decoration-none text-secondary"
          to="/customers"
        >
          <i className="bi bi-arrow-left me-2" aria-hidden="true" />
          Back to customers
        </Link>
      </div>

      <section className="custom-card p-4 p-md-5 mb-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-start gap-4">
          <div>
            <p className="text-success text-uppercase small fw-semibold mb-2">
              Customer details
            </p>
            <h1 className="h3 fw-bold text-dark mb-4">{customer.name}</h1>
            <div className="row g-3">
              <div className="col-12 col-sm-6">
                <p className="small text-secondary mb-1">Phone</p>
                <p className="fw-semibold mb-0">{customer.phone || '—'}</p>
              </div>
              <div className="col-12 col-sm-6">
                <p className="small text-secondary mb-1">Address</p>
                <p className="fw-semibold mb-0">{customer.address || '—'}</p>
              </div>
            </div>
          </div>
          <div className="d-flex flex-column align-items-md-end gap-3">
            <div className="text-md-end">
              <p className="small text-secondary mb-1">Pending Balance</p>
              <p
                className={`h4 fw-bold mb-0 ${
                  balance > 0 ? 'text-danger' : 'text-success'
                }`}
              >
                {formatCurrency(balance)}
              </p>
            </div>
            <button
              className="btn btn-success"
              type="button"
              onClick={openPaymentModal}
              disabled={balance <= 0}
            >
              <i className="bi bi-cash-coin me-2" aria-hidden="true" />
              Record Payment
            </button>
            {balance <= 0 && (
              <span className="small text-secondary">
                No pending balance to collect.
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="row g-4">
        <div className="col-12 col-xl-6">
          <section className="custom-card p-3 p-md-4 h-100">
            <h2 className="h5 fw-semibold text-dark mb-3">Bill History</h2>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Bill No</th>
                    <th scope="col">Date</th>
                    <th scope="col" className="text-end">
                      Grand Total
                    </th>
                    <th scope="col">Payment Mode</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingBills ? (
                    <tr>
                      <td
                        className="text-center text-secondary py-4"
                        colSpan="4"
                      >
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          aria-hidden="true"
                        />
                        Loading bills...
                      </td>
                    </tr>
                  ) : billsError ? (
                    <tr>
                      <td className="text-center text-danger py-4" colSpan="4">
                        {billsError}
                      </td>
                    </tr>
                  ) : bills.length === 0 ? (
                    <tr>
                      <td
                        className="text-center text-secondary py-4"
                        colSpan="4"
                      >
                        No bills found
                      </td>
                    </tr>
                  ) : (
                    bills.map((bill) => {
                      const payment = paymentBadges[bill.paymentMode] || {
                        className: 'bg-secondary',
                        label: bill.paymentMode || 'Unknown',
                      };

                      return (
                        <tr key={bill._id}>
                          <td>
                            <Link
                              className="fw-semibold text-success text-decoration-none"
                              to={`/bills/${bill._id}`}
                            >
                              {bill.billNumber}
                            </Link>
                          </td>
                          <td className="text-nowrap">
                            {formatDate(bill.createdAt)}
                          </td>
                          <td className="text-end text-nowrap fw-semibold">
                            {formatCurrency(bill.grandTotal)}
                          </td>
                          <td>
                            <span className={`badge ${payment.className}`}>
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
          </section>
        </div>

        <div className="col-12 col-xl-6">
          <section className="custom-card p-3 p-md-4 h-100">
            <h2 className="h5 fw-semibold text-dark mb-3">Payment History</h2>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Date &amp; Time</th>
                    <th scope="col" className="text-end">
                      Amount
                    </th>
                    <th scope="col">Mode</th>
                    <th scope="col">Note</th>
                    <th scope="col">Recorded By</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingPayments ? (
                    <tr>
                      <td
                        className="text-center text-secondary py-4"
                        colSpan="5"
                      >
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          aria-hidden="true"
                        />
                        Loading payments...
                      </td>
                    </tr>
                  ) : paymentsError ? (
                    <tr>
                      <td className="text-center text-danger py-4" colSpan="5">
                        {paymentsError}
                      </td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td
                        className="text-center text-secondary py-4"
                        colSpan="5"
                      >
                        No payments recorded
                      </td>
                    </tr>
                  ) : (
                    payments.map((payment) => {
                      const badge = paymentBadges[payment.mode] || {
                        className: 'bg-secondary',
                        label: payment.mode || 'Unknown',
                      };

                      return (
                        <tr key={payment._id}>
                          <td className="text-nowrap">
                            {formatDateTime(payment.createdAt)}
                          </td>
                          <td className="text-end text-nowrap fw-semibold">
                            {formatCurrency(payment.amount)}
                          </td>
                          <td>
                            <span className={`badge ${badge.className}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td>{payment.note || '—'}</td>
                          <td>{payment.createdBy?.name || '—'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {isPaymentModalOpen && (
        <>
          <div className="modal-backdrop fade show" />
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-payment-title"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closePaymentModal();
              }
            }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow rounded-4">
                <div className="modal-header px-4 pt-4 border-0">
                  <div>
                    <p className="text-success text-uppercase small fw-semibold mb-1">
                      Customer payment
                    </p>
                    <h2
                      className="modal-title h5 fw-bold"
                      id="record-payment-title"
                    >
                      Record Payment
                    </h2>
                  </div>
                  <button
                    className="btn-close"
                    type="button"
                    aria-label="Close"
                    onClick={closePaymentModal}
                    disabled={isSubmittingPayment}
                  />
                </div>

                <form onSubmit={handleRecordPayment}>
                  <div className="modal-body px-4">
                    <div className="rounded-3 bg-light p-3 mb-4">
                      <div className="fw-semibold">{customer.name}</div>
                      <div className="small text-secondary">
                        Current pending balance: {formatCurrency(balance)}
                      </div>
                    </div>

                    {paymentFormError && (
                      <div className="alert alert-danger" role="alert">
                        {paymentFormError}
                      </div>
                    )}

                    <div className="mb-3">
                      <label
                        className="form-label fw-semibold"
                        htmlFor="payment-amount"
                      >
                        Amount
                      </label>
                      <div className="input-group">
                        <span className="input-group-text">₹</span>
                        <input
                          className="form-control"
                          id="payment-amount"
                          type="number"
                          min="0.01"
                          max={balance}
                          step="0.01"
                          value={paymentAmount}
                          onChange={(event) => {
                            setPaymentAmount(event.target.value);
                            setPaymentFormError('');
                          }}
                          required
                          disabled={isSubmittingPayment}
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label
                        className="form-label fw-semibold"
                        htmlFor="payment-mode"
                      >
                        Mode
                      </label>
                      <select
                        className="form-select"
                        id="payment-mode"
                        value={paymentMode}
                        onChange={(event) => setPaymentMode(event.target.value)}
                        disabled={isSubmittingPayment}
                      >
                        <option value="cash">Cash</option>
                        <option value="upi">UPI</option>
                      </select>
                    </div>

                    <div>
                      <label
                        className="form-label fw-semibold"
                        htmlFor="payment-note"
                      >
                        Note <span className="text-secondary">(optional)</span>
                      </label>
                      <input
                        className="form-control"
                        id="payment-note"
                        type="text"
                        value={paymentNote}
                        onChange={(event) => setPaymentNote(event.target.value)}
                        disabled={isSubmittingPayment}
                      />
                    </div>
                  </div>

                  <div className="modal-footer px-4 pb-4 border-0">
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={closePaymentModal}
                      disabled={isSubmittingPayment}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-success"
                      type="submit"
                      disabled={isSubmittingPayment}
                    >
                      {isSubmittingPayment ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            aria-hidden="true"
                          />
                          Recording...
                        </>
                      ) : (
                        'Record payment'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default CustomerDetail;
