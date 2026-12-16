import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

function LowStock() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pageError, setPageError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [restockProduct, setRestockProduct] = useState(null);
  const [restockQuantity, setRestockQuantity] = useState('');
  const [restockError, setRestockError] = useState('');
  const [isAddingStock, setIsAddingStock] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    const loadLowStockProducts = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/products/low-stock');
        const productList = response.data?.data;

        if (!Array.isArray(productList)) {
          throw new Error('The server returned an invalid products response.');
        }

        if (isCurrent) {
          setProducts(productList);
        }
      } catch (error) {
        if (isCurrent) {
          setPageError(
            getErrorMessage(error, 'Unable to load low stock products.')
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadLowStockProducts();

    return () => {
      isCurrent = false;
    };
  }, [refreshKey]);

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

  return (
    <div className="container mt-4">
      <div className="mb-4">
        <p className="text-success text-uppercase small fw-semibold mb-2">
          Store inventory
        </p>
        <h1 className="h3 fw-bold text-dark mb-1">Low stock</h1>
        <p className="text-secondary mb-0">
          Products that need to be restocked.
        </p>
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
        {!isLoading && !pageError && products.length === 0 ? (
          <div className="app-empty-state">
            <span className="app-empty-state-icon" aria-hidden="true">
              <i className="bi bi-check-lg" />
            </span>
            <h2 className="h6 fw-bold text-dark mb-1">
              All shelves well-stocked
            </h2>
            <p className="small text-secondary mb-3">
              Your active products are all above their low stock limits.
            </p>
            <Link className="btn btn-sm btn-outline-success" to="/products">
              View Products
            </Link>
          </div>
        ) : (
          <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Product Name</th>
                <th scope="col">Category</th>
                <th scope="col">Current Quantity</th>
                <th scope="col">Low Stock Limit</th>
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
                    Loading low stock products...
                  </td>
                </tr>
              ) : pageError ? (
                <tr>
                  <td className="text-center text-secondary py-4" colSpan="5">
                    Unable to load low stock products.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const productId = product._id || product.id;

                  return (
                    <tr key={productId}>
                      <td className="fw-semibold text-dark">{product.name}</td>
                      <td>{product.category?.name || '—'}</td>
                      <td>
                        <span className="badge bg-danger">
                          {product.quantity}
                        </span>
                      </td>
                      <td>{product.lowStockLimit}</td>
                      <td className="text-end">
                        {isAdmin ? (
                          <button
                            className="btn btn-sm btn-outline-success"
                            type="button"
                            onClick={() => openRestockModal(product)}
                            disabled={isAddingStock}
                          >
                            <i
                              className="bi bi-box-seam me-1"
                              aria-hidden="true"
                            />
                            Restock
                          </button>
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
            aria-labelledby="low-stock-restock-title"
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
                      id="low-stock-restock-title"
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
                      htmlFor="low-stock-restock-quantity"
                    >
                      Quantity to Add
                    </label>
                    <input
                      className="form-control"
                      id="low-stock-restock-quantity"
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

export default LowStock;
