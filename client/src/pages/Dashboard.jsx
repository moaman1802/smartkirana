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

function Dashboard() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadDashboard = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/reports/dashboard');
        const data = response.data?.data;

        if (
          !data ||
          typeof data.todaySales !== 'number' ||
          typeof data.todayBills !== 'number' ||
          typeof data.lowStockCount !== 'number' ||
          typeof data.totalPendingUdhaar !== 'number' ||
          !Array.isArray(data.recentBills) ||
          !Array.isArray(data.lowStockProducts)
        ) {
          throw new Error('The server returned an invalid dashboard response.');
        }

        if (isCurrent) {
          setDashboard(data);
        }
      } catch (error) {
        if (isCurrent) {
          setPageError(
            getErrorMessage(error, 'Unable to load dashboard data.')
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isCurrent = false;
    };
  }, []);

  const openBill = (billId) => {
    navigate(`/bills/${billId}`);
  };

  const handleBillKeyDown = (event, billId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openBill(billId);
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
          <span>Loading dashboard...</span>
        </div>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger" role="alert">
          {pageError}
        </div>
      </div>
    );
  }

  const summaryCards = [
    {
      label: "Today's Sales",
      value: formatCurrency(dashboard.todaySales),
      icon: 'bi-currency-rupee',
      color: 'success',
    },
    {
      label: "Today's Bills",
      value: dashboard.todayBills,
      icon: 'bi-receipt',
      color: 'primary',
    },
    {
      label: 'Low Stock Items',
      value: dashboard.lowStockCount,
      icon: 'bi-exclamation-triangle',
      color: dashboard.lowStockCount > 0 ? 'danger' : 'success',
    },
    {
      label: 'Pending Udhaar',
      value: formatCurrency(dashboard.totalPendingUdhaar),
      icon: 'bi-wallet2',
      color: 'warning',
    },
  ];

  return (
    <div className="container mt-4">
      <div className="mb-4">
        <p className="text-success text-uppercase small fw-semibold mb-2">
          Store overview
        </p>
        <h1 className="h3 fw-bold text-dark mb-1">Dashboard</h1>
        <p className="text-secondary mb-0">
          Today's sales and a quick look at your store.
        </p>
      </div>

      <div className="row g-3 g-lg-4 mb-4">
        {summaryCards.map((card) => (
          <div className="col-12 col-sm-6 col-xl-3" key={card.label}>
            <section className="custom-card p-3 p-md-4 h-100">
              <div className="d-flex justify-content-between align-items-start gap-3">
                <div>
                  <p className="small text-secondary mb-2">{card.label}</p>
                  <p className={`h4 fw-bold text-${card.color} mb-0`}>
                    {card.value}
                  </p>
                </div>
                <span
                  className={`d-inline-flex align-items-center justify-content-center rounded-circle bg-${card.color}-subtle text-${card.color} p-3`}
                >
                  <i className={`bi ${card.icon} fs-5`} aria-hidden="true" />
                </span>
              </div>
            </section>
          </div>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-12 col-xl-6">
          <section className="custom-card p-3 p-md-4 h-100">
            <h2 className="h5 fw-semibold text-dark mb-3">
              Top 5 Low Stock Products
            </h2>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col" className="text-end">
                      Current Quantity
                    </th>
                    <th scope="col" className="text-end">
                      Low Stock Limit
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.lowStockProducts.length === 0 ? (
                    <tr>
                      <td
                        className="text-center text-secondary py-4"
                        colSpan="3"
                      >
                        No low stock products.
                      </td>
                    </tr>
                  ) : (
                    dashboard.lowStockProducts.map((product) => (
                      <tr key={product._id}>
                        <td className="fw-semibold">{product.name}</td>
                        <td className="text-end">
                          <span className="badge bg-danger">
                            {product.quantity}
                          </span>
                        </td>
                        <td className="text-end">{product.lowStockLimit}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="col-12 col-xl-6">
          <section className="custom-card p-3 p-md-4 h-100">
            <h2 className="h5 fw-semibold text-dark mb-3">
              5 Most Recent Bills
            </h2>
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
                  </tr>
                </thead>
                <tbody>
                  {dashboard.recentBills.length === 0 ? (
                    <tr>
                      <td
                        className="text-center text-secondary py-4"
                        colSpan="4"
                      >
                        No recent bills.
                      </td>
                    </tr>
                  ) : (
                    dashboard.recentBills.map((bill) => {
                      const billId = bill._id || bill.id;

                      return (
                        <tr
                          key={billId}
                          role="button"
                          tabIndex={0}
                          onClick={() => openBill(billId)}
                          onKeyDown={(event) =>
                            handleBillKeyDown(event, billId)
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
    </div>
  );
}

export default Dashboard;
