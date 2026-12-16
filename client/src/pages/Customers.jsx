import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  name: '',
  phone: '',
  address: '',
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

function Customers() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingCustomerId, setDeletingCustomerId] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [pageError, setPageError] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadCustomers = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/customers', {
          params: search.trim() ? { search: search.trim() } : {},
        });
        const customerList = response.data?.data;

        if (!Array.isArray(customerList)) {
          throw new Error('The server returned an invalid customers response.');
        }

        if (isCurrent) {
          setCustomers(customerList);
        }
      } catch (error) {
        if (isCurrent) {
          setPageError(getErrorMessage(error, 'Unable to load customers.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadCustomers();

    return () => {
      isCurrent = false;
    };
  }, [refreshKey, search]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormData(emptyForm);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name || '',
      phone: customer.phone || '',
      address: customer.address || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) {
      return;
    }

    setIsModalOpen(false);
    setEditingCustomer(null);
    setFormData(emptyForm);
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setPageError('');
    setSuccessMessage('');
    setIsSubmitting(true);

    const customerData = {
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
    };
    const isEditing = Boolean(editingCustomer);

    try {
      const response = isEditing
        ? await api.put(
            `/customers/${editingCustomer._id || editingCustomer.id}`,
            customerData
          )
        : await api.post('/customers', customerData);

      setIsModalOpen(false);
      setEditingCustomer(null);
      setFormData(emptyForm);
      setSuccessMessage(
        response.data?.message ||
          (isEditing
            ? 'Customer updated successfully.'
            : 'Customer created successfully.')
      );
      setRefreshKey((currentKey) => currentKey + 1);
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to save customer.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentForm) => ({ ...currentForm, [name]: value }));
  };

  const handleDelete = async (customer) => {
    const customerId = customer._id || customer.id;

    if (!window.confirm(`Delete the customer "${customer.name}"?`)) {
      return;
    }

    setDeletingCustomerId(customerId);
    setPageError('');
    setSuccessMessage('');

    try {
      const response = await api.delete(`/customers/${customerId}`);
      setSuccessMessage(response.data?.message || 'Customer deleted successfully.');
      setRefreshKey((currentKey) => currentKey + 1);
    } catch (error) {
      setPageError(getErrorMessage(error, 'Unable to delete customer.'));
    } finally {
      setDeletingCustomerId(null);
    }
  };

  return (
    <div className="container mt-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <p className="text-success text-uppercase small fw-semibold mb-2">
            Customer management
          </p>
          <h1 className="h3 fw-bold text-dark mb-1">Customers</h1>
          <p className="text-secondary mb-0">
            Manage customer details and pending balances.
          </p>
        </div>
        <button
          className="btn btn-success align-self-sm-center"
          type="button"
          onClick={openAddModal}
        >
          <i className="bi bi-person-plus me-2" aria-hidden="true" />
          Add Customer
        </button>
      </div>

      {pageError && (
        <div className="alert alert-danger" role="alert">
          {pageError}
        </div>
      )}

      {successMessage && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}

      <section className="custom-card p-3 p-md-4">
        <div className="mb-3">
          <label
            className="form-label fw-semibold"
            htmlFor="customer-search"
          >
            Search customers
          </label>
          <input
            className="form-control"
            id="customer-search"
            type="search"
            placeholder="Search by name or phone"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Phone</th>
                <th scope="col">Pending Balance</th>
                <th scope="col" className="text-end">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="4">
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />
                    Loading customers...
                  </td>
                </tr>
              ) : pageError ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="4">
                    Unable to load customers.
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="4">
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((customer) => {
                  const customerId = customer._id || customer.id;
                  const balance = Number(
                    Number(customer.balance ?? 0).toFixed(2)
                  );
                  const hasPendingBalance = balance > 0;
                  const isDeleting = deletingCustomerId === customerId;

                  return (
                    <tr key={customerId}>
                      <td className="fw-semibold">
                        <Link
                          className="text-decoration-none"
                          to={`/customers/${customerId}`}
                        >
                          {customer.name}
                        </Link>
                      </td>
                      <td>{customer.phone}</td>
                      <td>
                        <span
                          className={`badge rounded-pill ${
                            hasPendingBalance ? 'bg-danger' : 'bg-success'
                          }`}
                        >
                          ₹
                          {balance.toLocaleString(
                            'en-IN',
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }
                          )}
                        </span>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex flex-nowrap justify-content-end gap-1 text-nowrap">
                          <button
                            className="btn btn-sm btn-outline-success"
                            type="button"
                            onClick={() => openEditModal(customer)}
                            disabled={isDeleting}
                          >
                            <i
                              className="bi bi-pencil me-1"
                              aria-hidden="true"
                            />
                            Edit
                          </button>
                          {isAdmin && (
                            <button
                              className="btn btn-sm btn-outline-danger"
                              type="button"
                              onClick={() => handleDelete(customer)}
                              disabled={isDeleting}
                            >
                              {isDeleting ? (
                                <span
                                  className="spinner-border spinner-border-sm"
                                  aria-label="Deleting"
                                />
                              ) : (
                                <>
                                  <i
                                    className="bi bi-trash me-1"
                                    aria-hidden="true"
                                  />
                                  Delete
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isModalOpen && (
        <>
          <div className="modal-backdrop fade show" />
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-modal-title"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeModal();
              }
            }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow rounded-4">
                <div className="modal-header px-4 pt-4 border-0">
                  <div>
                    <p className="text-success text-uppercase small fw-semibold mb-1">
                      Customer details
                    </p>
                    <h2
                      className="modal-title h5 fw-bold"
                      id="customer-modal-title"
                    >
                      {editingCustomer ? 'Edit customer' : 'Add customer'}
                    </h2>
                  </div>
                  <button
                    className="btn-close"
                    type="button"
                    aria-label="Close"
                    onClick={closeModal}
                    disabled={isSubmitting}
                  />
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="modal-body px-4">
                    {formError && (
                      <div className="alert alert-danger" role="alert">
                        {formError}
                      </div>
                    )}

                    <div className="mb-3">
                      <label
                        className="form-label fw-semibold"
                        htmlFor="customer-name"
                      >
                        Name
                      </label>
                      <input
                        className="form-control"
                        id="customer-name"
                        name="name"
                        type="text"
                        value={formData.name}
                        onChange={handleFormChange}
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className="mb-3">
                      <label
                        className="form-label fw-semibold"
                        htmlFor="customer-phone"
                      >
                        Phone
                      </label>
                      <input
                        className="form-control"
                        id="customer-phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        pattern="[0-9]{10}"
                        maxLength="10"
                        title="Enter exactly 10 digits."
                        value={formData.phone}
                        onChange={handleFormChange}
                        required
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label
                        className="form-label fw-semibold"
                        htmlFor="customer-address"
                      >
                        Address <span className="text-secondary">(optional)</span>
                      </label>
                      <textarea
                        className="form-control"
                        id="customer-address"
                        name="address"
                        rows="3"
                        value={formData.address}
                        onChange={handleFormChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="modal-footer px-4 pb-4 border-0">
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={closeModal}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-success"
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            aria-hidden="true"
                          />
                          Saving...
                        </>
                      ) : editingCustomer ? (
                        'Save changes'
                      ) : (
                        'Create customer'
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

export default Customers;
