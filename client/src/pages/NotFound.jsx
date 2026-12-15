import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NotFound() {
  const { user } = useAuth();
  const destination =
    user?.role === 'admin' ? '/dashboard' : user ? '/billing' : '/login';
  const destinationLabel =
    user?.role === 'admin'
      ? 'Back to dashboard'
      : user
        ? 'Back to billing'
        : 'Go to login';

  return (
    <main className="container min-vh-100 d-flex align-items-center justify-content-center py-4">
      <section className="custom-card text-center p-4 p-md-5 w-100">
        <p className="display-1 fw-bold text-success mb-2">404</p>
        <h1 className="h3 fw-bold text-dark mb-3">404 - Page Not Found</h1>
        <p className="text-secondary mb-4">
          The page you are looking for does not exist or may have moved.
        </p>
        <Link className="btn btn-success" to={destination}>
          {destinationLabel}
        </Link>
      </section>
    </main>
  );
}

export default NotFound;
