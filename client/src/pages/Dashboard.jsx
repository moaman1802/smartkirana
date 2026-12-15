import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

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

const formatLongDate = (value) =>
  value.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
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

  const normalizedRole = user?.role?.toLowerCase();
  const roleLabel = normalizedRole
    ? `${normalizedRole[0].toUpperCase()}${normalizedRole.slice(1)}`
    : 'User';
  const roleClass =
    normalizedRole === 'admin' ? 'dashboard-role--admin' : 'dashboard-role--staff';
  const greetingName = user?.name?.trim() || 'there';

  const summaryCards = [
    {
      label: "Today's Sales",
      value: formatCurrency(dashboard.todaySales),
      icon: 'bi-currency-rupee',
      accent: 'sales',
      helper: 'Total revenue collected today',
    },
    {
      label: "Today's Bills",
      value: dashboard.todayBills.toLocaleString('en-IN'),
      icon: 'bi-receipt',
      accent: 'bills',
      helper: 'Bills issued today',
    },
    {
      label: 'Low Stock Items',
      value: dashboard.lowStockCount.toLocaleString('en-IN'),
      icon:
        dashboard.lowStockCount > 0
          ? 'bi-exclamation-triangle'
          : 'bi-check-circle',
      accent: 'stock',
      needsAttention: dashboard.lowStockCount > 0,
      helper:
        dashboard.lowStockCount > 0
          ? 'Restocking may be needed today'
          : 'Stock levels are looking healthy',
    },
    {
      label: 'Pending Udhaar',
      value: formatCurrency(dashboard.totalPendingUdhaar),
      icon: 'bi-wallet2',
      accent: 'udhaar',
      helper: 'Customer credit awaiting collection',
    },
  ];

  return (
    <div className="container mt-4 mb-5">
      <section className="custom-card dashboard-welcome p-4 p-md-5 mb-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-4">
          <div className="d-flex align-items-start gap-3">
            <span className="dashboard-welcome-icon" aria-hidden="true">
              <i className="bi bi-person-circle" />
            </span>
            <div>
              <p className="dashboard-eyebrow text-uppercase small fw-semibold mb-2">
                Your store at a glance
              </p>
              <h1 className="h3 fw-bold text-dark mb-2">
                Welcome back, {greetingName}{' '}
                <span className={`dashboard-role ${roleClass}`}>
                  {roleLabel}
                </span>{' '}
                <span aria-label="waving hand" role="img">
                  👋
                </span>
              </h1>
              <p className="text-secondary mb-0">
                Here&apos;s what&apos;s happening at your store today.
              </p>
            </div>
          </div>
          <div className="dashboard-date-chip">
            <i className="bi bi-calendar3" aria-hidden="true" />
            <span>{formatLongDate(new Date())}</span>
          </div>
        </div>
      </section>

      <div className="row g-3 g-lg-4 mb-4">
        {summaryCards.map((card) => {
          const isPrimary = card.accent === 'sales';

          return (
            <div className="col-12 col-sm-6 col-lg-3" key={card.label}>
              <section
                className={`custom-card dashboard-metric-card dashboard-metric-card--${card.accent}${card.needsAttention ? ' dashboard-metric-card--attention' : ''} h-100`}
              >
                {isPrimary ? (
                  <>
                    <div className="dashboard-metric-primary-content">
                      <p className="dashboard-metric-label mb-2">
                        {card.label}
                      </p>
                      <p className="dashboard-metric-value dashboard-metric-value--primary mb-2">
                        {card.value}
                      </p>
                      <p className="dashboard-metric-helper dashboard-metric-helper--primary mb-0">
                        {card.helper}
                      </p>
                    </div>
                    <i
                      className={`bi ${card.icon} dashboard-metric-watermark`}
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <>
                    <div className="dashboard-metric-content">
                      <div className="dashboard-metric-heading">
                        <p className="dashboard-metric-label mb-0">
                          {card.label}
                        </p>
                        <i
                          className={`bi ${card.icon} dashboard-metric-status`}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="dashboard-metric-value mb-3">
                        {card.value}
                      </p>
                      <div className="dashboard-metric-footer">
                        <p className="dashboard-metric-helper mb-0">
                          {card.helper}
                        </p>
                        {card.needsAttention && (
                          <span className="dashboard-metric-pill">
                            Needs attention
                          </span>
                        )}
                      </div>
                    </div>
                    <i
                      className={`bi ${card.icon} dashboard-metric-watermark`}
                      aria-hidden="true"
                    />
                  </>
                )}
              </section>
            </div>
          );
        })}
      </div>

      <div className="row g-4">
        <div className="col-12 col-xl-6">
          <section className="custom-card dashboard-section p-3 p-md-4 h-100">
            <header className="dashboard-section-heading mb-3">
              <span className="dashboard-section-icon dashboard-section-icon--stock">
                <i className="bi bi-box-seam" aria-hidden="true" />
              </span>
              <div>
                <h2 className="h5 fw-semibold text-dark mb-1">
                  Top 5 Low Stock Products
                </h2>
                <p className="small text-secondary mb-0">
                  Keep an eye on items that may need restocking.
                </p>
              </div>
            </header>
            <div className="table-responsive">
              <table className="table dashboard-table align-middle mb-0">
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
                        No low stock products. Your shelves are looking good.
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
          <section className="custom-card dashboard-section p-3 p-md-4 h-100">
            <header className="dashboard-section-heading mb-3">
              <span className="dashboard-section-icon dashboard-section-icon--bills">
                <i className="bi bi-receipt" aria-hidden="true" />
              </span>
              <div>
                <h2 className="h5 fw-semibold text-dark mb-1">
                  5 Most Recent Bills
                </h2>
                <p className="small text-secondary mb-0">
                  Your latest sales, ready to view.
                </p>
              </div>
            </header>
            <div className="table-responsive">
              <table className="table table-hover dashboard-table align-middle mb-0">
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
                        No recent bills yet. Completed sales will appear here.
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
