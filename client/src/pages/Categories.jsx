import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const emptyForm = { name: '' };

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const requestCategories = async () => {
  const response = await api.get('/categories');
  const categories = response.data?.data;

  if (!Array.isArray(categories)) {
    throw new Error('The server returned an invalid categories response.');
  }

  return categories;
};

function Categories() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [errorMessage, setErrorMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const refreshCategories = async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      setCategories(await requestCategories());
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Unable to load categories.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isCurrent = true;

    const loadCategories = async () => {
      try {
        const categoryList = await requestCategories();

        if (isCurrent) {
          setCategories(categoryList);
          setErrorMessage('');
        }
      } catch (error) {
        if (isCurrent) {
          setErrorMessage(getErrorMessage(error, 'Unable to load categories.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadCategories();

    return () => {
      isCurrent = false;
    };
  }, []);

  const openAddModal = () => {
    setEditingCategory(null);
    setFormData(emptyForm);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setFormData({ name: category.name });
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) {
      return;
    }

    setIsModalOpen(false);
    setEditingCategory(null);
    setFormData(emptyForm);
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setErrorMessage('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      const response = editingCategory
        ? await api.put(`/categories/${editingCategory._id || editingCategory.id}`, formData)
        : await api.post('/categories', formData);

      setIsModalOpen(false);
      setEditingCategory(null);
      setFormData(emptyForm);
      await refreshCategories();
      setSuccessMessage(
        response.data?.message ||
          (editingCategory
            ? 'Category updated successfully.'
            : 'Category created successfully.')
      );
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to save category.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (category) => {
    const categoryId = category._id || category.id;

    if (!window.confirm(`Delete the "${category.name}" category?`)) {
      return;
    }

    setDeletingCategoryId(categoryId);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await api.delete(`/categories/${categoryId}`);
      await refreshCategories();
      setSuccessMessage(response.data?.message || 'Category deleted successfully.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Unable to delete category.'));
    } finally {
      setDeletingCategoryId(null);
    }
  };

  const handleNameChange = (event) => {
    setFormData({ name: event.target.value });
  };

  return (
    <div className="container mt-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <p className="text-success text-uppercase small fw-semibold mb-2">
            Store setup
          </p>
          <h1 className="h3 fw-bold text-dark mb-1">Categories</h1>
          <p className="text-secondary mb-0">
            Organize the products available in your store.
          </p>
        </div>
        {isAdmin && (
          <button
            className="btn btn-success align-self-sm-center"
            type="button"
            onClick={openAddModal}
          >
            <i className="bi bi-plus-lg me-2" aria-hidden="true" />
            Add Category
          </button>
        )}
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
          <h2 className="h6 fw-semibold text-dark mb-0">Categories</h2>
          <span className="text-secondary small">
            {categories.length} {categories.length === 1 ? 'category' : 'categories'}
          </span>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Name</th>
                {isAdmin && (
                  <th scope="col" className="text-end">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    className="text-center text-secondary py-4"
                    colSpan={isAdmin ? 2 : 1}
                  >
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />
                    Loading categories...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td
                    className="text-center text-secondary py-4"
                    colSpan={isAdmin ? 2 : 1}
                  >
                    {errorMessage
                      ? 'Unable to load categories.'
                      : 'No categories found.'}
                  </td>
                </tr>
              ) : (
                categories.map((category) => {
                  const categoryId = category._id || category.id;
                  const isDeleting = deletingCategoryId === categoryId;

                  return (
                    <tr key={categoryId}>
                      <td className="fw-semibold text-dark">{category.name}</td>
                      {isAdmin && (
                        <td className="text-end">
                          <div className="d-inline-flex flex-nowrap justify-content-end gap-1 text-nowrap">
                            <button
                              className="btn btn-sm btn-outline-success"
                              type="button"
                              onClick={() => openEditModal(category)}
                              disabled={isDeleting}
                            >
                              <i className="bi bi-pencil me-1" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              type="button"
                              onClick={() => handleDelete(category)}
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
                          </div>
                        </td>
                      )}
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
            aria-labelledby="category-modal-title"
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
                      Store setup
                    </p>
                    <h2
                      className="modal-title h5 fw-bold"
                      id="category-modal-title"
                    >
                      {editingCategory ? 'Edit category' : 'Add category'}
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

                    <label
                      className="form-label fw-semibold"
                      htmlFor="category-name"
                    >
                      Name
                    </label>
                    <input
                      className="form-control"
                      id="category-name"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={handleNameChange}
                      required
                      autoFocus
                    />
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
                      ) : editingCategory ? (
                        'Save changes'
                      ) : (
                        'Create category'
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

export default Categories;
