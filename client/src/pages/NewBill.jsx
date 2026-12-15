import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function NewBill() {
  const navigate = useNavigate();
  const [productSearch, setProductSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [cart, setCart] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);
  const [customersError, setCustomersError] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [discount, setDiscount] = useState('0');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    const timer = window.setTimeout(async () => {
      setIsLoadingProducts(true);
      setProductsError('');

      try {
        const search = productSearch.trim();
        const response = await api.get('/products', {
          params: {
            limit: 100,
            ...(search ? { search } : {}),
          },
        });
        const productList = response.data?.data?.products;

        if (!Array.isArray(productList)) {
          throw new Error('The server returned an invalid products response.');
        }

        if (isCurrent) {
          setProducts(productList);
        }
      } catch (error) {
        if (isCurrent) {
          setProductsError(getErrorMessage(error, 'Unable to load products.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoadingProducts(false);
        }
      }
    }, 250);

    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [productSearch]);

  useEffect(() => {
    const search = customerSearch.trim();

    if (!search) {
      return undefined;
    }

    let isCurrent = true;
    const timer = window.setTimeout(async () => {
      setIsLoadingCustomers(true);
      setCustomersError('');

      try {
        const response = await api.get('/customers', { params: { search } });
        const customerList = response.data?.data;

        if (!Array.isArray(customerList)) {
          throw new Error('The server returned an invalid customers response.');
        }

        if (isCurrent) {
          setCustomers(customerList);
        }
      } catch (error) {
        if (isCurrent) {
          setCustomersError(
            getErrorMessage(error, 'Unable to search customers.')
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoadingCustomers(false);
        }
      }
    }, 250);

    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [customerSearch]);

  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + item.price * item.quantity, 0),
    [cart]
  );
  const numericDiscount = Number(discount) || 0;
  const grandTotal = subtotal - numericDiscount;

  const getCartItem = (productId) =>
    cart.find((item) => item._id === productId);

  const canAddProduct = (product) => {
    const productId = product._id || product.id;
    const inCart = getCartItem(productId);
    return Number(product.quantity) > (inCart?.quantity || 0);
  };

  const addProduct = (product) => {
    const productId = product._id || product.id;
    const stock = Number(product.quantity);
    const currentItem = getCartItem(productId);

    if (stock <= 0 || (currentItem && currentItem.quantity >= stock)) {
      return;
    }

    const quantityToAdd = Math.min(1, stock - (currentItem?.quantity || 0));
    const price = Number(product.sellingPrice);

    setCart((currentCart) => {
      const existingItem = currentCart.find((item) => item._id === productId);

      if (existingItem) {
        return currentCart.map((item) =>
          item._id === productId
            ? {
                ...item,
                quantity: Math.min(stock, item.quantity + quantityToAdd),
              }
            : item
        );
      }

      return [
        ...currentCart,
        {
          _id: productId,
          name: product.name,
          price,
          unit: product.unit,
          stock,
          quantity: quantityToAdd,
        },
      ];
    });
    setSaveError('');
  };

  const changeQuantity = (productId, adjustment) => {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (item._id !== productId) {
            return item;
          }

          return {
            ...item,
            quantity: Math.min(item.stock, item.quantity + adjustment),
          };
        })
        .filter((item) => item.quantity > 0)
    );
    setSaveError('');
  };

  const removeProduct = (productId) => {
    setCart((currentCart) =>
      currentCart.filter((item) => item._id !== productId)
    );
    setSaveError('');
  };

  const handleProductSearchKeyDown = (event) => {
    if (event.key !== 'Enter') {
      return;
    }

    event.preventDefault();
    const availableProduct = products.find(canAddProduct);

    if (availableProduct) {
      addProduct(availableProduct);
    }
  };

  const handleCustomerSearchChange = (event) => {
    const value = event.target.value;
    setCustomerSearch(value);
    setCustomersError('');
    setIsLoadingCustomers(Boolean(value.trim()));

    if (!value.trim()) {
      setCustomers([]);
    }
  };

  const handleSaveBill = async () => {
    setSaveError('');

    if (cart.length === 0) {
      setSaveError('Add at least one product to the bill.');
      return;
    }

    if (paymentMode === 'udhaar' && !selectedCustomer) {
      setSaveError('Select a customer for an udhaar bill.');
      return;
    }

    if (numericDiscount < 0 || numericDiscount > subtotal) {
      setSaveError('Discount cannot be greater than the subtotal.');
      return;
    }

    setIsSaving(true);

    try {
      const response = await api.post('/bills', {
        customer: selectedCustomer?._id || undefined,
        items: cart.map((item) => ({
          product: item._id,
          quantity: item.quantity,
        })),
        discount: numericDiscount,
        paymentMode,
      });
      const bill = response.data?.data;

      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Unable to save the bill.');
      }

      if (!bill?._id) {
        throw new Error('The server did not return the saved bill ID.');
      }

      navigate(`/bills/${bill._id}`);
    } catch (error) {
      setSaveError(getErrorMessage(error, 'Unable to save the bill.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mt-4">
      <div className="mb-4">
        <p className="text-success text-uppercase small fw-semibold mb-2">
          Sales and billing
        </p>
        <h1 className="h3 fw-bold text-dark mb-1">New Bill</h1>
        <p className="text-secondary mb-0">
          Select products, review the cart, and save the bill.
        </p>
      </div>

      {saveError && (
        <div className="alert alert-danger" role="alert">
          {saveError}
        </div>
      )}

      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-6">
          <section className="custom-card p-3 p-md-4 h-100">
            <div className="mb-3">
              <h2 className="h5 fw-semibold text-dark mb-1">Products</h2>
              <p className="small text-secondary mb-0">
                Search and select items to add to the bill.
              </p>
            </div>

            <label
              className="form-label fw-semibold"
              htmlFor="bill-product-search"
            >
              Search products
            </label>
            <input
              className="form-control mb-3"
              id="bill-product-search"
              type="search"
              placeholder="Type a product name"
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              onKeyDown={handleProductSearchKeyDown}
              aria-describedby="bill-product-search-help"
            />
            <p className="form-text mt-n2 mb-3" id="bill-product-search-help">
              Press Enter to add the first available match.
            </p>

            {productsError && (
              <div className="alert alert-danger py-2" role="alert">
                {productsError}
              </div>
            )}

            <div className="d-flex flex-column gap-2">
              {isLoadingProducts ? (
                <p className="text-secondary text-center py-4 mb-0">
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />
                  Loading products...
                </p>
              ) : productsError ? (
                <p className="text-danger text-center py-4 mb-0">
                  Unable to load products.
                </p>
              ) : products.length === 0 ? (
                <p className="text-secondary text-center py-4 mb-0">
                  No products found.
                </p>
              ) : (
                products.map((product) => {
                  const productId = product._id || product.id;
                  const stock = Number(product.quantity) || 0;
                  const inCart = getCartItem(productId);
                  const addDisabled = stock <= 0 || !canAddProduct(product);

                  return (
                    <div
                      className="border rounded-3 p-3 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3"
                      key={productId}
                    >
                      <div className="min-w-0">
                        <h3 className="h6 fw-semibold text-dark mb-1">
                          {product.name}
                        </h3>
                        <div className="small text-secondary">
                          {formatCurrency(product.sellingPrice)} / {product.unit}
                        </div>
                        <div className="small mt-1">
                          Available stock:{' '}
                          <span className={stock > 0 ? 'text-success' : 'text-danger'}>
                            {stock}
                          </span>
                          {inCart && (
                            <span className="text-secondary">
                              {' '}
                              · In cart: {inCart.quantity}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        className="btn btn-outline-success btn-sm flex-shrink-0"
                        type="button"
                        onClick={() => addProduct(product)}
                        disabled={addDisabled || isSaving}
                        aria-label={`Add ${product.name} to bill`}
                      >
                        <i className="bi bi-plus-lg me-1" aria-hidden="true" />
                        {stock <= 0
                          ? 'Out of stock'
                          : addDisabled
                            ? 'Stock limit reached'
                            : 'Add'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <div className="col-12 col-lg-6">
          <section className="custom-card p-3 p-md-4">
            <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
              <div>
                <h2 className="h5 fw-semibold text-dark mb-1">Cart</h2>
                <p className="small text-secondary mb-0">
                  {cart.length} {cart.length === 1 ? 'item' : 'items'}
                </p>
              </div>
              <i className="bi bi-cart3 fs-4 text-success" aria-hidden="true" />
            </div>

            {cart.length === 0 ? (
              <div className="border rounded-3 text-center text-secondary p-4 mb-4">
                Your cart is empty. Add products to create a bill.
              </div>
            ) : (
              <div className="table-responsive mb-4">
                <table className="table align-middle">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Price</th>
                      <th scope="col">Qty</th>
                      <th scope="col" className="text-end">
                        Total
                      </th>
                      <th scope="col">
                        <span className="visually-hidden">Remove</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <div className="fw-semibold">{item.name}</div>
                          <div className="small text-secondary">{item.unit}</div>
                        </td>
                        <td className="text-nowrap">
                          {formatCurrency(item.price)}
                        </td>
                        <td>
                          <div
                            className="d-inline-flex align-items-center gap-2"
                            aria-label={`Quantity for ${item.name}`}
                          >
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              type="button"
                              aria-label={`Decrease ${item.name} quantity`}
                              onClick={() => changeQuantity(item._id, -1)}
                              disabled={isSaving}
                            >
                              <i className="bi bi-dash" aria-hidden="true" />
                            </button>
                            <span className="fw-semibold">{item.quantity}</span>
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              type="button"
                              aria-label={`Increase ${item.name} quantity`}
                              onClick={() => changeQuantity(item._id, 1)}
                              disabled={isSaving || item.quantity >= item.stock}
                            >
                              <i className="bi bi-plus" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                        <td className="text-end text-nowrap fw-semibold">
                          {formatCurrency(item.price * item.quantity)}
                        </td>
                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-danger"
                            type="button"
                            aria-label={`Remove ${item.name} from cart`}
                            onClick={() => removeProduct(item._id)}
                            disabled={isSaving}
                          >
                            <i className="bi bi-trash" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mb-4">
              <label
                className="form-label fw-semibold"
                htmlFor="bill-customer-search"
              >
                Customer <span className="text-secondary fw-normal">(optional)</span>
              </label>
              {selectedCustomer ? (
                <div className="border rounded-3 p-3 d-flex justify-content-between align-items-center gap-3">
                  <div>
                    <div className="fw-semibold">{selectedCustomer.name}</div>
                    <div className="small text-secondary">
                      {selectedCustomer.phone} · Current balance:{' '}
                      {formatCurrency(selectedCustomer.balance)}
                    </div>
                  </div>
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    type="button"
                    onClick={() => setSelectedCustomer(null)}
                    disabled={isSaving}
                  >
                    Change
                  </button>
                </div>
              ) : (
                <>
                  <input
                    className="form-control"
                    id="bill-customer-search"
                    type="search"
                    placeholder="Search by customer name or phone"
                    value={customerSearch}
                    onChange={handleCustomerSearchChange}
                    disabled={isSaving}
                  />
                  {customersError && (
                    <div className="small text-danger mt-2" role="alert">
                      {customersError}
                    </div>
                  )}
                  {isLoadingCustomers && (
                    <div className="small text-secondary mt-2">
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        aria-hidden="true"
                      />
                      Searching customers...
                    </div>
                  )}
                  {customerSearch.trim() && !isLoadingCustomers && !customersError && (
                    <div className="list-group mt-2">
                      {customers.length === 0 ? (
                        <div className="list-group-item small text-secondary">
                          No customers found.
                        </div>
                      ) : (
                        customers.map((customer) => (
                          <button
                            className="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-3"
                            type="button"
                            key={customer._id || customer.id}
                            onClick={() => {
                              setSelectedCustomer(customer);
                              setCustomerSearch('');
                            }}
                            disabled={isSaving}
                          >
                            <span>
                              <span className="d-block fw-semibold">
                                {customer.name}
                              </span>
                              <span className="small text-secondary">
                                {customer.phone}
                              </span>
                            </span>
                            <span className="small text-nowrap">
                              Balance: {formatCurrency(customer.balance)}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </>
              )}
              {paymentMode === 'udhaar' && !selectedCustomer && (
                <div className="small text-danger mt-2" role="status">
                  Select a customer to save an udhaar bill.
                </div>
              )}
            </div>

            <div className="mb-4">
              <label
                className="form-label fw-semibold"
                htmlFor="bill-discount"
              >
                Discount
              </label>
              <div className="input-group">
                <span className="input-group-text">₹</span>
                <input
                  className="form-control"
                  id="bill-discount"
                  type="number"
                  min="0"
                  max={subtotal}
                  step="0.01"
                  value={discount}
                  onChange={(event) => setDiscount(event.target.value)}
                  disabled={isSaving}
                />
              </div>
              {numericDiscount > subtotal && (
                <div className="small text-danger mt-1">
                  Discount cannot be greater than the subtotal.
                </div>
              )}
            </div>

            <fieldset className="mb-4">
              <legend className="form-label fw-semibold mb-2">
                Payment mode
              </legend>
              <div className="d-flex flex-wrap gap-3">
                {[
                  { value: 'cash', label: 'Cash' },
                  { value: 'upi', label: 'UPI' },
                  { value: 'udhaar', label: 'Udhaar' },
                ].map((mode) => (
                  <div className="form-check" key={mode.value}>
                    <input
                      className="form-check-input"
                      id={`payment-${mode.value}`}
                      type="radio"
                      name="paymentMode"
                      value={mode.value}
                      checked={paymentMode === mode.value}
                      onChange={(event) => setPaymentMode(event.target.value)}
                      disabled={isSaving}
                    />
                    <label
                      className="form-check-label"
                      htmlFor={`payment-${mode.value}`}
                    >
                      {mode.label}
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>

            <div className="border-top pt-3">
              <div className="d-flex justify-content-between text-secondary mb-2">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="d-flex justify-content-between text-secondary mb-3">
                <span>Discount</span>
                <span>− {formatCurrency(numericDiscount)}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
                <span className="fw-semibold">Grand total</span>
                <span className="h3 fw-bold text-success mb-0">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
              <button
                className="btn btn-success btn-lg w-100"
                type="button"
                onClick={handleSaveBill}
                disabled={
                  cart.length === 0 ||
                  isSaving ||
                  (paymentMode === 'udhaar' && !selectedCustomer) ||
                  numericDiscount > subtotal
                }
              >
                {isSaving ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    />
                    Saving bill...
                  </>
                ) : (
                  <>
                    <i className="bi bi-receipt me-2" aria-hidden="true" />
                    Save Bill
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default NewBill;
