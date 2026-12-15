import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const sharedLinks = [
  { label: 'Billing', path: '/billing', icon: 'bi-receipt' },
  { label: 'Bills', path: '/bills', icon: 'bi-clock-history' },
  { label: 'Products', path: '/products', icon: 'bi-box-seam' },
  { label: 'Low Stock', path: '/low-stock', icon: 'bi-exclamation-triangle' },
  { label: 'Categories', path: '/categories', icon: 'bi-tags' },
  { label: 'Customers', path: '/customers', icon: 'bi-people' },
];

const adminLinks = [
  { label: 'Dashboard', path: '/dashboard', icon: 'bi-speedometer2' },
  ...sharedLinks,
  { label: 'Reports', path: '/reports', icon: 'bi-bar-chart' },
  { label: 'Staff', path: '/staff', icon: 'bi-person-badge' },
];

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);
  const links = user?.role === 'admin' ? adminLinks : sharedLinks;

  const handleLogout = () => {
    logout();
    setIsExpanded(false);
    navigate('/login', { replace: true });
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light app-navbar sticky-top">
      <div className="container-fluid px-3 px-lg-4">
        <NavLink
          className="navbar-brand d-flex align-items-center fw-bold"
          to={user?.role === 'admin' ? '/dashboard' : '/billing'}
          onClick={() => setIsExpanded(false)}
        >
          <span className="brand-mark me-2">SK</span>
          <span>SmartKirana</span>
        </NavLink>

        <button
          className="navbar-toggler"
          type="button"
          aria-controls="main-navigation"
          aria-expanded={isExpanded}
          aria-label="Toggle navigation"
          onClick={() => setIsExpanded((expanded) => !expanded)}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div
          className={`collapse navbar-collapse${isExpanded ? ' show' : ''}`}
          id="main-navigation"
        >
          <ul className="navbar-nav ms-lg-auto align-items-lg-center">
            {links.map((link) => (
              <li className="nav-item" key={link.path}>
                <NavLink
                  className={({ isActive }) =>
                    `nav-link px-lg-3${isActive ? ' active fw-semibold' : ''}`
                  }
                  to={link.path}
                  onClick={() => setIsExpanded(false)}
                >
                  <i className={`bi ${link.icon} me-2`} aria-hidden="true" />
                  {link.label}
                </NavLink>
              </li>
            ))}
            <li className="nav-item ms-lg-2 my-2 my-lg-0">
              <button
                className="btn btn-success btn-sm px-3"
                type="button"
                onClick={handleLogout}
              >
                <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                Log out
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
