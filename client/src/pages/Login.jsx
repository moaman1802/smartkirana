import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      const response = await api.post('/auth/login', { email, password });
      const loginData = response.data?.data;

      if (!loginData?.token || !loginData?.user) {
        throw new Error('The server returned an invalid login response.');
      }

      login(loginData.user, loginData.token);
      navigate(loginData.user.role === 'admin' ? '/dashboard' : '/billing', {
        replace: true,
      });
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          'Unable to log in. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="login-page container-fluid min-vh-100 d-flex align-items-center py-4 py-lg-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-md-10 col-lg-9 col-xl-8">
            <div className="row g-0 login-card overflow-hidden rounded-4 shadow-lg">
              <section className="col-lg-5 d-none d-lg-flex login-brand-panel p-5 flex-column justify-content-between">
                <div>
                  <div className="d-flex align-items-center gap-3 mb-5">
                    <span className="login-brand-mark">SK</span>
                    <span className="fs-4 fw-bold text-white">SmartKirana</span>
                  </div>
                  <p className="text-uppercase small fw-semibold login-eyebrow mb-3">
                    Your store, in control
                  </p>
                  <h1 className="display-6 fw-bold text-white login-title">
                    A simpler way to run your kirana store.
                  </h1>
                  <p className="text-white-50 mt-3 mb-0">
                    Sign in to manage your daily store operations.
                  </p>
                </div>
                <p className="small text-white-50 mb-0">
                  SmartKirana Store Management
                </p>
              </section>

              <section className="col-12 col-lg-7 bg-white p-4 p-sm-5">
                <div className="d-lg-none d-flex align-items-center gap-3 mb-4">
                  <span className="login-brand-mark login-brand-mark-small">
                    SK
                  </span>
                  <span className="fs-5 fw-bold text-dark">SmartKirana</span>
                </div>

                <div className="mb-4">
                  <p className="text-success text-uppercase small fw-semibold mb-2">
                    Welcome back
                  </p>
                  <h2 className="h3 fw-bold text-dark mb-2">Sign in to your account</h2>
                  <p className="text-secondary mb-0">
                    Enter your store account details to continue.
                  </p>
                </div>

                {errorMessage && (
                  <div className="alert alert-danger" role="alert">
                    {errorMessage}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold" htmlFor="email">
                      Email address
                    </label>
                    <input
                      className="form-control form-control-lg"
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      placeholder="you@yourstore.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold" htmlFor="password">
                      Password
                    </label>
                    <input
                      className="form-control form-control-lg"
                      id="password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />
                  </div>

                  <button
                    className="btn btn-success btn-lg w-100 login-submit"
                    type="submit"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          aria-hidden="true"
                        />
                        Signing in...
                      </>
                    ) : (
                      'Sign in'
                    )}
                  </button>
                </form>

                <p className="small text-secondary text-center mt-4 mb-0">
                  Access is provided by your store administrator.
                </p>
              </section>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Login;
