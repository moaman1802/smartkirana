import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const paymentBadges = {
  cash: { className: 'bg-success', label: 'Cash' },
  upi: { className: 'bg-info text-dark', label: 'UPI' },
  udhaar: { className: 'bg-warning text-dark', label: 'Udhaar' },
};

function BillView() {
  const { id } = useParams();
  const [bill, setBill] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadBill = async () => {
      setIsLoading(true);
      setIsNotFound(false);
      setPageError('');

      try {
        const response = await api.get(`/bills/${id}`);
        const billData = response.data?.data;

        if (!billData || typeof billData !== 'object') {
          throw new Error('The server returned an invalid bill response.');
        }

        if (isCurrent) {
          setBill(billData);
        }
      } catch (error) {
        if (isCurrent) {
          if (error.response?.status === 404) {
            setIsNotFound(true);
          } else {
            setPageError(getErrorMessage(error, 'Unable to load bill.'));
          }
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadBill();

    return () => {
      isCurrent = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="container mt-4">
        <div
          className="d-flex justify-content-center align-items-center gap-2 py-5 text-secondary"
          role="status"
        >
          <span className="spinner-border" aria-hidden="true" />
          <span>Loading bill...</span>
        </div>
      </div>
    );
  }

  if (isNotFound) {
    return (
      <div className="container mt-4">
        <div className="alert alert-warning" role="alert">
          Bill not found.
        </div>
        <Link className="btn btn-outline-success" to="/bills">
          Back to Bills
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
        <Link className="btn btn-outline-success" to="/bills">
          Back to Bills
        </Link>
      </div>
    );
  }

  const payment = paymentBadges[bill.paymentMode] || {
    className: 'bg-secondary',
    label: bill.paymentMode || 'Unknown',
  };

  return (
    <div className="container mt-4 bill-view-page">
      <style>
        {`
          @media print {
            @page {
              margin: 12mm;
            }

            body * {
              visibility: hidden !important;
            }

            .bill-print-content,
            .bill-print-content * {
              visibility: visible !important;
            }

            .bill-print-content {
              position: absolute !important;
              inset: 0 auto auto 0 !important;
              width: 100% !important;
              margin: 0 !important;
              border: 0 !important;
              box-shadow: none !important;
            }

            .bill-print-actions {
              display: none !important;
            }
          }
        `}
      </style>

      <div className="bill-print-actions d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <Link className="btn btn-outline-secondary" to="/bills">
          <i className="bi bi-arrow-left me-2" aria-hidden="true" />
          Back to Bills
        </Link>
        <button
          className="btn btn-success"
          type="button"
          onClick={() => window.print()}
        >
          <i className="bi bi-printer me-2" aria-hidden="true" />
          Print
        </button>
      </div>

      <section className="custom-card bill-print-content p-4 p-md-5">
        <header className="text-center border-bottom pb-4 mb-4">
          <h1 className="h2 fw-bold text-success mb-1">SmartKirana</h1>
          <p className="text-secondary mb-0">Grocery Store</p>
        </header>

        <div className="row g-3 mb-4">
          <div className="col-12 col-sm-6">
            <p className="small text-secondary mb-1">Bill Number</p>
            <p className="fw-semibold mb-0">{bill.billNumber}</p>
          </div>
          <div className="col-12 col-sm-6 text-sm-end">
            <p className="small text-secondary mb-1">Date &amp; Time</p>
            <p className="fw-semibold mb-0">
              {new Date(bill.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        <section className="border rounded-3 p-3 mb-4" aria-label="Customer">
          <h2 className="h6 fw-semibold mb-2">Customer</h2>
          {bill.customer ? (
            <>
              <p className="mb-1">{bill.customer.name}</p>
              <p className="small text-secondary mb-0">
                {bill.customer.phone}
              </p>
            </>
          ) : (
            <p className="mb-0">Walk-in Customer</p>
          )}
        </section>

        <div className="table-responsive mb-4">
          <table className="table align-middle">
            <thead>
              <tr>
                <th scope="col">Item Name</th>
                <th scope="col" className="text-end">
                  Price
                </th>
                <th scope="col" className="text-end">
                  Qty
                </th>
                <th scope="col" className="text-end">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {bill.items.map((item, index) => (
                <tr key={item._id || `${item.product}-${index}`}>
                  <td>{item.name}</td>
                  <td className="text-end text-nowrap">
                    {formatCurrency(item.price)}
                  </td>
                  <td className="text-end">{item.quantity}</td>
                  <td className="text-end text-nowrap">
                    {formatCurrency(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="row justify-content-end">
          <div className="col-12 col-sm-8 col-md-6 col-lg-5">
            <div className="d-flex justify-content-between text-secondary mb-2">
              <span>Subtotal</span>
              <span>{formatCurrency(bill.subtotal)}</span>
            </div>
            <div className="d-flex justify-content-between text-secondary mb-2">
              <span>Discount</span>
              <span>{formatCurrency(bill.discount)}</span>
            </div>
            <div className="d-flex justify-content-between align-items-center border-top pt-3 mb-3">
              <span className="fw-bold">Grand Total</span>
              <span className="h4 text-success fw-bold mb-0">
                {formatCurrency(bill.grandTotal)}
              </span>
            </div>
            <div className="d-flex justify-content-between align-items-center">
              <span className="fw-semibold">Payment Mode</span>
              <span className={`badge ${payment.className}`}>
                {payment.label}
              </span>
            </div>
          </div>
        </div>

        <footer className="border-top mt-5 pt-3">
          <p className="small text-secondary mb-0">
            Billed by: {bill.createdBy?.name || '—'}
          </p>
        </footer>
      </section>
    </div>
  );
}

export default BillView;
