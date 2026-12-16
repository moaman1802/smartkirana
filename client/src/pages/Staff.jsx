import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  name: '',
  email: '',
  password: '',
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const requestUsers = async () => {
  const response = await api.get('/users');
  const userList = response.data?.data;

  if (!Array.isArray(userList)) {
    throw new Error('The server returned an invalid users response.');
  }

  return userList;
};

function Staff() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [errorMessage, setErrorMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      setUsers(await requestUsers());
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Unable to load users.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCurrent = true;

    const loadUsers = async () => {
      try {
        const userList = await requestUsers();

        if (isCurrent) {
          setUsers(userList);
          setErrorMessage('');
        }
      } catch (error) {
        if (isCurrent) {
          setErrorMessage(getErrorMessage(error, 'Unable to load users.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadUsers();

    return () => {
      isCurrent = false;
    };
  }, []);

  const closeModal = () => {
    if (isSubmitting) {
      return;
    }

    setIsModalOpen(false);
    setFormData(emptyForm);
    setFormError('');
  };

  const handleCreateStaff = async (event) => {
    event.preventDefault();
    setFormError('');
    setErrorMessage('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      const response = await api.post('/users', {
        ...formData,
        role: 'staff',
      });

      setIsModalOpen(false);
      setFormData(emptyForm);
      await fetchUsers();
      setSuccessMessage(
        response.data?.message || 'Staff member created successfully.'
      );
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to create staff member.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (user) => {
    const userId = user._id || user.id;
    setUpdatingUserId(userId);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await api.put(`/users/${userId}`, {
        isActive: !user.isActive,
      });

      await fetchUsers();
      setSuccessMessage(response.data?.message || 'User status updated.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Unable to update user status.'));
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentForm) => ({ ...currentForm, [name]: value }));
  };

  return (
    <div className="container mt-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <p className="text-success text-uppercase small fw-semibold mb-2">
            Administration
          </p>
          <h1 className="h3 fw-bold text-dark mb-1">Staff management</h1>
          <p className="text-secondary mb-0">
            Manage store accounts and access.
          </p>
        </div>
        <button
          className="btn btn-success align-self-sm-center"
          type="button"
          onClick={() => {
            setFormData(emptyForm);
            setFormError('');
            setIsModalOpen(true);
          }}
        >
          <i className="bi bi-person-plus me-2" aria-hidden="true" />
          Add Staff
        </button>
      </div>

      {errorMessage && (
        <div className="alert alert-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}

      <section className="custom-card p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 fw-semibold text-dark mb-0">Store users</h2>
          <span className="text-secondary small">
            {users.length} {users.length === 1 ? 'user' : 'users'}
          </span>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-end">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="5">
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />
                    Loading users...
                  </td>
                </tr>
              ) : errorMessage && users.length === 0 ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="5">
                    Unable to load users.
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="5">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const userId = user._id || user.id;
                  const isActive = user.isActive !== false;
                  const isUpdating = updatingUserId === userId;
                  const currentUserId = currentUser?._id || currentUser?.id;
                  const isCurrentUser =
                    Boolean(
                      currentUserId &&
                        String(currentUserId) === String(userId)
                    ) ||
                    Boolean(
                      currentUser?.email &&
                        user.email &&
                        currentUser.email.toLowerCase() ===
                          user.email.toLowerCase()
                    );

                  return (
                    <tr key={userId}>
                      <td className="fw-semibold text-dark">{user.name}</td>
                      <td className="text-break">{user.email}</td>
                      <td className="text-capitalize">{user.role}</td>
                      <td>
                        <span
                          className={`badge ${
                            isActive ? 'bg-success' : 'bg-danger'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end">
                        {isCurrentUser && isActive ? (
                          <span className="badge rounded-pill bg-light text-secondary border">
                            Current account
                          </span>
                        ) : (
                          <button
                            className={`btn btn-sm ${
                              isActive
                                ? 'btn-outline-danger'
                                : 'btn-outline-success'
                            }`}
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleToggleActive(user)}
                          >
                            {isUpdating ? (
                              <span
                                className="spinner-border spinner-border-sm"
                                aria-label="Updating"
                              />
                            ) : (
                              <>
                                <i
                                  className={`bi ${
                                    isActive
                                      ? 'bi-person-dash'
                                      : 'bi-person-check'
                                  } me-1`}
                                  aria-hidden="true"
                                />
                                {isActive ? 'Deactivate' : 'Activate'}
                              </>
                            )}
                          </button>
                        )}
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
            aria-labelledby="add-staff-title"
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
                      New account
                    </p>
                    <h2 className="modal-title h5 fw-bold" id="add-staff-title">
                      Add staff member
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

                <form onSubmit={handleCreateStaff}>
                  <div className="modal-body px-4">
                    {formError && (
                      <div className="alert alert-danger" role="alert">
                        {formError}
                      </div>
                    )}

                    <div className="mb-3">
                      <label className="form-label fw-semibold" htmlFor="staff-name">
                        Name
                      </label>
                      <input
                        className="form-control"
                        id="staff-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={formData.name}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label fw-semibold" htmlFor="staff-email">
                        Email
                      </label>
                      <input
                        className="form-control"
                        id="staff-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={formData.email}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div>
                      <label
                        className="form-label fw-semibold"
                        htmlFor="staff-password"
                      >
                        Password
                      </label>
                      <input
                        className="form-control"
                        id="staff-password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        minLength="6"
                        value={formData.password}
                        onChange={handleFormChange}
                        required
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
                      ) : (
                        'Create staff'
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

export default Staff;
