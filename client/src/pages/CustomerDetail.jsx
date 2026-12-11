import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [pageError, setPageError] = useState('');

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
  }, [id]);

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
                ₹
                {balance.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <button className="btn btn-success" type="button">
              <i className="bi bi-cash-coin me-2" aria-hidden="true" />
              Record Payment
            </button>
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
                    <th scope="col">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="text-center text-secondary py-4" colSpan="3">
                      No bills found
                    </td>
                  </tr>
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
                    <th scope="col">Date</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Mode</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="text-center text-secondary py-4" colSpan="3">
                      No payments recorded
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default CustomerDetail;
