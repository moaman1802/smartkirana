import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';

const units = ['kg', 'g', 'litre', 'ml', 'piece', 'packet', 'dozen'];

const emptyForm = {
  name: '',
  category: '',
  unit: '',
  purchasePrice: '',
  sellingPrice: '',
  quantity: '0',
  lowStockLimit: '5',
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

function ProductForm() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const navigationTimer = useRef(null);
  const [formData, setFormData] = useState(emptyForm);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [pageError, setPageError] = useState('');
  const [categoriesError, setCategoriesError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(
    () => () => {
      window.clearTimeout(navigationTimer.current);
    },
    []
  );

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
      } finally {
        if (isCurrent) {
          setIsLoadingCategories(false);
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

    if (!id) {
      return () => {
        isCurrent = false;
      };
    }

    const loadProduct = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get(`/products/${id}`);
        const product = response.data?.data;

        if (!product || typeof product !== 'object') {
          throw new Error('The server returned an invalid product response.');
        }

        if (isCurrent) {
          setFormData({
            name: product.name || '',
            category:
              typeof product.category === 'object'
                ? product.category?._id || product.category?.id || ''
                : product.category || '',
            unit: product.unit || '',
            purchasePrice:
              product.purchasePrice === undefined ||
              product.purchasePrice === null
                ? ''
                : String(product.purchasePrice),
            sellingPrice:
              product.sellingPrice === undefined
                ? ''
                : String(product.sellingPrice),
            quantity:
              product.quantity === undefined
                ? '0'
                : String(product.quantity),
            lowStockLimit:
              product.lowStockLimit === undefined
                ? '5'
                : String(product.lowStockLimit),
          });
        }
      } catch (error) {
        if (isCurrent) {
          setPageError(getErrorMessage(error, 'Unable to load the product.'));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      isCurrent = false;
    };
  }, [id]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentForm) => ({ ...currentForm, [name]: value }));
    setErrors((currentErrors) => {
      const nextErrors = { ...currentErrors };
      delete nextErrors[name];
      return nextErrors;
    });
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = 'Product name is required.';
    }
    if (!formData.category) {
      nextErrors.category = 'Please select a category.';
    }
    if (!formData.unit) {
      nextErrors.unit = 'Please select a unit.';
    }

    ['sellingPrice', 'quantity', 'lowStockLimit'].forEach((field) => {
      if (formData[field] === '') {
        nextErrors[field] = 'This field is required.';
      } else if (
        !Number.isFinite(Number(formData[field])) ||
        Number(formData[field]) < 0
      ) {
        nextErrors[field] = 'Enter a number greater than or equal to 0.';
      }
    });

    if (
      formData.purchasePrice !== '' &&
      (!Number.isFinite(Number(formData.purchasePrice)) ||
        Number(formData.purchasePrice) < 0)
    ) {
      nextErrors.purchasePrice =
        'Enter a number greater than or equal to 0.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setPageError('');
    setSuccessMessage('');

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    const productData = {
      name: formData.name.trim(),
      category: formData.category,
      unit: formData.unit,
      purchasePrice:
        formData.purchasePrice === ''
          ? undefined
          : Number(formData.purchasePrice),
      sellingPrice: Number(formData.sellingPrice),
      quantity: Number(formData.quantity),
      lowStockLimit: Number(formData.lowStockLimit),
    };

    try {
      const response = isEditMode
        ? await api.put(`/products/${id}`, productData)
        : await api.post('/products', productData);

      setSuccessMessage(
        response.data?.message ||
          (isEditMode
            ? 'Product updated successfully.'
            : 'Product added successfully.')
      );
      setIsSuccess(true);
      navigationTimer.current = window.setTimeout(
        () => navigate('/products'),
        1200
      );
    } catch (error) {
      setPageError(getErrorMessage(error, 'Unable to save the product.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mt-4">
        <section className="custom-card p-4 text-center text-secondary">
          <span
            className="spinner-border spinner-border-sm me-2"
            aria-hidden="true"
          />
          Loading product...
        </section>
      </div>
    );
  }

  if (isEditMode && pageError && !formData.name) {
    return (
      <div className="container mt-4">
        <section className="custom-card p-3 p-md-4">
          <div className="alert alert-danger mb-3" role="alert">
            {pageError}
          </div>
          <button
            className="btn btn-outline-secondary"
            type="button"
            onClick={() => navigate('/products')}
          >
            Back to products
          </button>
        </section>
      </div>
    );
  }

  const renderError = (field) =>
    errors[field] ? (
      <div className="invalid-feedback d-block">{errors[field]}</div>
    ) : null;

  return (
    <div className="container mt-4">
      <div className="mb-4">
        <p className="text-success text-uppercase small fw-semibold mb-2">
          Store inventory
        </p>
        <h1 className="h3 fw-bold text-dark mb-1">
          {isEditMode ? 'Edit product' : 'Add product'}
        </h1>
        <p className="text-secondary mb-0">
          Enter the product details for your store.
        </p>
      </div>

      {pageError && (
        <div className="alert alert-danger" role="alert">
          {pageError}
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
        <form onSubmit={handleSubmit} noValidate>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label fw-semibold" htmlFor="product-name">
                Product name
              </label>
              <input
                className={`form-control${errors.name ? ' is-invalid' : ''}`}
                id="product-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                required
                aria-describedby={errors.name ? 'product-name-error' : undefined}
              />
              {errors.name && (
                <div
                  className="invalid-feedback d-block"
                  id="product-name-error"
                >
                  {errors.name}
                </div>
              )}
            </div>

            <div className="col-12 col-md-6">
              <label
                className="form-label fw-semibold"
                htmlFor="product-category"
              >
                Category
              </label>
              <select
                className={`form-select${errors.category ? ' is-invalid' : ''}`}
                id="product-category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
                disabled={isLoadingCategories || Boolean(categoriesError)}
                aria-describedby={
                  errors.category ? 'product-category-error' : undefined
                }
              >
                <option value="">
                  {isLoadingCategories
                    ? 'Loading categories...'
                    : categoriesError
                      ? 'Categories unavailable'
                      : 'Select a category'}
                </option>
                {categories.map((category) => {
                  const categoryId = category._id || category.id;
                  return (
                    <option key={categoryId} value={categoryId}>
                      {category.name}
                    </option>
                  );
                })}
              </select>
              {errors.category && (
                <div
                  className="invalid-feedback d-block"
                  id="product-category-error"
                >
                  {errors.category}
                </div>
              )}
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label fw-semibold" htmlFor="product-unit">
                Unit
              </label>
              <select
                className={`form-select${errors.unit ? ' is-invalid' : ''}`}
                id="product-unit"
                name="unit"
                value={formData.unit}
                onChange={handleChange}
                required
                aria-describedby={errors.unit ? 'product-unit-error' : undefined}
              >
                <option value="">Select a unit</option>
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
              {errors.unit && (
                <div
                  className="invalid-feedback d-block"
                  id="product-unit-error"
                >
                  {errors.unit}
                </div>
              )}
            </div>

            <div className="col-12 col-md-6">
              <label
                className="form-label fw-semibold"
                htmlFor="product-purchase-price"
              >
                Purchase price
              </label>
              <input
                className={`form-control${
                  errors.purchasePrice ? ' is-invalid' : ''
                }`}
                id="product-purchase-price"
                name="purchasePrice"
                type="number"
                min="0"
                step="any"
                value={formData.purchasePrice}
                onChange={handleChange}
                aria-describedby={
                  errors.purchasePrice
                    ? 'product-purchase-price-error'
                    : undefined
                }
              />
              {errors.purchasePrice && (
                <div
                  className="invalid-feedback d-block"
                  id="product-purchase-price-error"
                >
                  {errors.purchasePrice}
                </div>
              )}
            </div>

            <div className="col-12 col-md-6">
              <label
                className="form-label fw-semibold"
                htmlFor="product-selling-price"
              >
                Selling price
              </label>
              <input
                className={`form-control${
                  errors.sellingPrice ? ' is-invalid' : ''
                }`}
                id="product-selling-price"
                name="sellingPrice"
                type="number"
                min="0"
                step="any"
                value={formData.sellingPrice}
                onChange={handleChange}
                required
                aria-describedby={
                  errors.sellingPrice
                    ? 'product-selling-price-error'
                    : undefined
                }
              />
              {renderError('sellingPrice')}
            </div>

            <div className="col-12 col-md-6">
              <label
                className="form-label fw-semibold"
                htmlFor="product-quantity"
              >
                Quantity
              </label>
              <input
                className={`form-control${errors.quantity ? ' is-invalid' : ''}`}
                id="product-quantity"
                name="quantity"
                type="number"
                min="0"
                step="any"
                value={formData.quantity}
                onChange={handleChange}
                required
                aria-describedby={
                  errors.quantity ? 'product-quantity-error' : undefined
                }
              />
              {renderError('quantity')}
            </div>

            <div className="col-12 col-md-6">
              <label
                className="form-label fw-semibold"
                htmlFor="product-low-stock-limit"
              >
                Low stock limit
              </label>
              <input
                className={`form-control${
                  errors.lowStockLimit ? ' is-invalid' : ''
                }`}
                id="product-low-stock-limit"
                name="lowStockLimit"
                type="number"
                min="0"
                step="any"
                value={formData.lowStockLimit}
                onChange={handleChange}
                required
                aria-describedby={
                  errors.lowStockLimit
                    ? 'product-low-stock-limit-error'
                    : undefined
                }
              />
              {renderError('lowStockLimit')}
            </div>
          </div>

          <div className="d-flex flex-column flex-sm-row justify-content-end gap-2 mt-4">
            <button
              className="btn btn-outline-secondary"
              type="button"
              onClick={() => navigate('/products')}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              className="btn btn-success"
              type="submit"
              disabled={
                isLoadingCategories ||
                Boolean(categoriesError) ||
                isSubmitting ||
                isSuccess
              }
            >
              {isSubmitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />
                  Saving...
                </>
              ) : isEditMode ? (
                'Save changes'
              ) : (
                'Add product'
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ProductForm;
