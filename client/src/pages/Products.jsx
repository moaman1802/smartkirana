import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

function Products() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingProductId, setDeletingProductId] = useState(null);
  const [restockProduct, setRestockProduct] = useState(null);
  const [restockQuantity, setRestockQuantity] = useState('');
  const [isAddingStock, setIsAddingStock] = useState(false);
  const [restockError, setRestockError] = useState('');
  const [productsError, setProductsError] = useState('');
  const [categoriesError, setCategoriesError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let isCurrent = true;

    const loadCategories = async () => {
      try {
        const response = await api.get('/categories');
        const categoryList = response.data?.data;

        if (!Array.isArray(categoryList)) {
          throw new Error('The server returned an invalid categories response.');
        }

        if (isCurrent) {
          setCategories(categoryList);
          setCategoriesError('');
        }
      } catch (error) {
        if (isCurrent) {
          setCategoriesError(
            getErrorMessage(error, 'Unable to load categories.')
          );
        }
      }
    };

    loadCategories();

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;

    const loadProducts = async () => {
      setIsLoading(true);
      setProductsError('');

      try {
        const response = await api.get('/products', {
          params: {
            page,
            limit: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(category ? { category } : {}),
          },
        });
        const result = response.data?.data;

        if (
          !Array.isArray(result?.products) ||
          typeof result.total !== 'number' ||
          typeof result.page !== 'number' ||
          typeof result.pages !== 'number'
        ) {
          throw new Error('The server returned an invalid products response.');
        }

        if (isCurrent) {
          setProducts(result.products);
          setTotal(result.total);
          setPage(result.page);
          setPages(result.pages);

          if (result.pages === 0 && page !== 1) {
            setPage(1);
          } else if (result.pages > 0 && page > result.pages) {
            setPage(result.pages);
          }
        }
      } catch (error) {
        if (isCurrent) {
          setProductsError(getErrorMessage(error, 'Unable to load products.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      isCurrent = false;
    };
  }, [category, page, refreshKey, search]);

  const handleDelete = async (product) => {
    const productId = product._id || product.id;

    if (!window.confirm(`Delete the "${product.name}" product?`)) {
      return;
    }

    setDeletingProductId(productId);
    setProductsError('');
    setSuccessMessage('');

    try {
      const response = await api.delete(`/products/${productId}`);
      setSuccessMessage(response.data?.message || 'Product deleted successfully.');
      setRefreshKey((currentKey) => currentKey + 1);
    } catch (error) {
      setProductsError(getErrorMessage(error, 'Unable to delete product.'));
    } finally {
      setDeletingProductId(null);
    }
  };

  const openRestockModal = (product) => {
    setRestockProduct(product);
    setRestockQuantity('');
    setRestockError('');
  };

  const closeRestockModal = () => {
    if (isAddingStock) {
      return;
    }

    setRestockProduct(null);
    setRestockQuantity('');
    setRestockError('');
  };

  const handleAddStock = async (event) => {
    event.preventDefault();

    if (!restockProduct) {
      return;
    }

    setIsAddingStock(true);
    setRestockError('');

    try {
      const productId = restockProduct._id || restockProduct.id;
      const response = await api.put(`/products/${productId}/stock`, {
        type: 'add',
        quantity: Number(restockQuantity),
      });

      setRestockProduct(null);
      setRestockQuantity('');
      setSuccessMessage(response.data?.message || 'Stock added successfully.');
      setRefreshKey((currentKey) => currentKey + 1);
    } catch (error) {
      setRestockError(getErrorMessage(error, 'Unable to add stock.'));
    } finally {
      setIsAddingStock(false);
    }
  };

  const changeSearch = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const changeCategory = (event) => {
    setCategory(event.target.value);
    setPage(1);
  };

  return (
    <div className="container mt-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <p className="text-success text-uppercase small fw-semibold mb-2">
            Store inventory
          </p>
          <h1 className="h3 fw-bold text-dark mb-1">Products</h1>
          <p className="text-secondary mb-0">
            Browse and manage products in your store.
          </p>
        </div>
        {isAdmin && (
          <button
            className="btn btn-success align-self-sm-center"
            type="button"
            onClick={() => navigate('/products/add')}
          >
            <i className="bi bi-plus-lg me-2" aria-hidden="true" />
            Add Product
          </button>
        )}
      </div>

      {productsError && (
        <div className="alert alert-danger" role="alert">
          {productsError}
        </div>
      )}

      {categoriesError && (
        <div className="alert alert-danger" role="alert">
          {categoriesError}
        </div>
      )}

      {successMessage && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}

      <section className="custom-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
          <h2 className="h6 fw-semibold text-dark mb-0">Products</h2>
          <span className="text-secondary small products-list-count">
            {total} {total === 1 ? 'product' : 'products'}
          </span>
        </div>

        <div className="row g-3 mb-4">
          <div className="col-12 col-md-7">
            <label className="form-label fw-semibold" htmlFor="product-search">
              Search products
            </label>
            <input
              className="form-control"
              id="product-search"
              type="search"
              placeholder="Search by name"
              value={search}
              onChange={changeSearch}
            />
          </div>
          <div className="col-12 col-md-5">
            <label className="form-label fw-semibold" htmlFor="product-category">
              Category
            </label>
            <select
              className="form-select"
              id="product-category"
              value={category}
              onChange={changeCategory}
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item._id || item.id} value={item._id || item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Category</th>
                <th scope="col">Unit</th>
                <th scope="col">Selling Price</th>
                <th scope="col">Quantity</th>
                <th scope="col" className="text-end">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="6">
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />
                    Loading products...
                  </td>
                </tr>
              ) : productsError ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="6">
                    Unable to load products.
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="6">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const productId = product._id || product.id;
                  const isDeleting = deletingProductId === productId;
                  const isLowStock =
                    product.quantity <= (product.lowStockLimit ?? 5);

                  return (
                    <tr key={productId}>
                      <td className="fw-semibold text-dark">{product.name}</td>
                      <td>{product.category?.name || '—'}</td>
                      <td className="text-capitalize">{product.unit}</td>
                      <td>
                        ₹
                        {Number(product.sellingPrice).toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill ${
                            isLowStock ? 'bg-danger' : 'bg-success'
                          }`}
                        >
                          {product.quantity}
                        </span>
                      </td>
                      <td className="text-end">
                        {isAdmin ? (
                          <div className="d-inline-flex flex-nowrap justify-content-end gap-1 text-nowrap">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              type="button"
                              onClick={() => openRestockModal(product)}
                              disabled={isDeleting || isAddingStock}
                            >
                              <i
                                className="bi bi-box-seam me-1"
                                aria-hidden="true"
                              />
                              Add Stock
                            </button>
                            <button
                              className="btn btn-sm btn-outline-success"
                              type="button"
                              onClick={() =>
                                navigate(`/products/edit/${productId}`)
                              }
                              disabled={isDeleting}
                            >
                              <i className="bi bi-pencil me-1" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              type="button"
                              onClick={() => handleDelete(product)}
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
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pages > 0 && (
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mt-4">
            <span className="text-secondary small">
              Page {page} of {pages}
            </span>
            {pages > 1 && (
              <nav aria-label="Product pages">
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item${page <= 1 ? ' disabled' : ''}`}>
                    <button
                      className="page-link"
                      type="button"
                      onClick={() => setPage((currentPage) => currentPage - 1)}
                      disabled={page <= 1}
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
                          aria-current={pageNumber === page ? 'page' : undefined}
                          onClick={() => setPage(pageNumber)}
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
                      disabled={page >= pages}
                    >
                      Next
                    </button>
                  </li>
                </ul>
              </nav>
            )}
          </div>
        )}
      </section>

      {restockProduct && (
        <>
          <div className="modal-backdrop fade show" />
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="restock-modal-title"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeRestockModal();
              }
            }}
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow rounded-4">
                <div className="modal-header px-4 pt-4 border-0">
                  <div>
                    <h2
                      className="modal-title h5 fw-bold"
                      id="restock-modal-title"
                    >
                      Add stock
                    </h2>
                    <p className="text-secondary mb-0">
                      {restockProduct.name}
                    </p>
                  </div>
                  <button
                    className="btn-close"
                    type="button"
                    aria-label="Close"
                    onClick={closeRestockModal}
                    disabled={isAddingStock}
                  />
                </div>

                <form onSubmit={handleAddStock}>
                  <div className="modal-body px-4">
                    {restockError && (
                      <div className="alert alert-danger" role="alert">
                        {restockError}
                      </div>
                    )}

                    <label
                      className="form-label fw-semibold"
                      htmlFor="restock-quantity"
                    >
                      Quantity to Add
                    </label>
                    <input
                      className="form-control"
                      id="restock-quantity"
                      name="quantity"
                      type="number"
                      min="1"
                      step="any"
                      value={restockQuantity}
                      onChange={(event) => {
                        setRestockQuantity(event.target.value);
                        setRestockError('');
                      }}
                      required
                      disabled={isAddingStock}
                    />
                  </div>

                  <div className="modal-footer px-4 pb-4 border-0">
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={closeRestockModal}
                      disabled={isAddingStock}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-success"
                      type="submit"
                      disabled={isAddingStock}
                    >
                      {isAddingStock ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            aria-hidden="true"
                          />
                          Adding stock...
                        </>
                      ) : (
                        'Add stock'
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

export default Products;
