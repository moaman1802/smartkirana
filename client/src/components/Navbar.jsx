import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const salesLinks = [
  { label: 'New Bill', path: '/billing', icon: 'bi-receipt' },
  { label: 'Bills / Bill History', path: '/bills', icon: 'bi-clock-history' },
];

const inventoryLinks = [
  { label: 'Products', path: '/products', icon: 'bi-box-seam' },
  { label: 'Categories', path: '/categories', icon: 'bi-tags' },
  { label: 'Low Stock', path: '/low-stock', icon: 'bi-exclamation-triangle' },
];

const sharedLinks = [
  { label: 'Customers', path: '/customers', icon: 'bi-people' },
];

const adminLinks = [
  { label: 'Dashboard', path: '/dashboard', icon: 'bi-speedometer2' },
  { label: 'Reports', path: '/reports', icon: 'bi-bar-chart' },
  { label: 'Staff', path: '/staff', icon: 'bi-person-badge' },
];

const getInitials = (name) => {
  const words = name?.trim().split(/\s+/).filter(Boolean) || [];

  if (words.length > 1) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }

  return words[0]?.[0]?.toUpperCase() || '?';
};

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSalesOpen, setIsSalesOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const salesMenuRef = useRef(null);
  const inventoryMenuRef = useRef(null);
  const isAdmin = user?.role === 'admin';
  const isAnyDropdownOpen = isProfileOpen || isSalesOpen || isInventoryOpen;
  const roleLabel = user?.role
    ? `${user.role[0].toUpperCase()}${user.role.slice(1)}`
    : 'User';
  const roleClass =
    user?.role === 'admin'
      ? 'navbar-profile-role--admin'
      : 'navbar-profile-role--staff';
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Account';

  const closeDropdowns = () => {
    setIsProfileOpen(false);
    setIsSalesOpen(false);
    setIsInventoryOpen(false);
  };

  const handleLogout = () => {
    logout();
    closeDropdowns();
    setIsExpanded(false);
    navigate('/login', { replace: true });
  };

  const closeMenus = () => {
    closeDropdowns();
    setIsExpanded(false);
  };

  const isPathActive = (path) =>
    pathname === path || pathname.startsWith(`${path}/`);
  const isSalesActive =
    isPathActive('/billing') || isPathActive('/bills');
  const isInventoryActive = ['/products', '/categories', '/low-stock'].some(
    isPathActive
  );

  const toggleSalesMenu = () => {
    setIsProfileOpen(false);
    setIsInventoryOpen(false);
    setIsSalesOpen((isOpen) => !isOpen);
  };

  const toggleInventoryMenu = () => {
    setIsProfileOpen(false);
    setIsSalesOpen(false);
    setIsInventoryOpen((isOpen) => !isOpen);
  };

  const toggleProfileMenu = () => {
    setIsSalesOpen(false);
    setIsInventoryOpen(false);
    setIsProfileOpen((isOpen) => !isOpen);
  };

  useEffect(() => {
    if (!isAnyDropdownOpen) {
      return undefined;
    }

    const handleOutsideClick = (event) => {
      const menuRefs = [profileMenuRef, salesMenuRef, inventoryMenuRef];
      if (!menuRefs.some((menuRef) => menuRef.current?.contains(event.target))) {
        setIsProfileOpen(false);
        setIsSalesOpen(false);
        setIsInventoryOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
        setIsSalesOpen(false);
        setIsInventoryOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAnyDropdownOpen]);

  const renderDropdownItems = (items) =>
    items.map((link) => (
      <li key={link.path}>
        <NavLink
          className={({ isActive }) =>
            `dropdown-item navbar-group-item${isActive ? ' active' : ''}`
          }
          to={link.path}
          onClick={closeMenus}
        >
          <i className={`bi ${link.icon}`} aria-hidden="true" />
          {link.label}
        </NavLink>
      </li>
    ));

  return (
    <nav className="navbar navbar-expand-lg navbar-light app-navbar sticky-top">
      <div className="container-fluid px-3 px-lg-4">
        <NavLink
          className="navbar-brand d-flex align-items-center fw-bold"
          to={user?.role === 'admin' ? '/dashboard' : '/billing'}
          onClick={closeMenus}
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
          onClick={() => {
            closeDropdowns();
            setIsExpanded((expanded) => !expanded);
          }}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div
          className={`collapse navbar-collapse${isExpanded ? ' show' : ''}`}
          id="main-navigation"
        >
          <ul className="navbar-nav ms-lg-auto align-items-lg-center">
            {isAdmin &&
              adminLinks.slice(0, 1).map((link) => (
                <li className="nav-item" key={link.path}>
                  <NavLink
                    className={({ isActive }) =>
                      `nav-link px-lg-3${isActive ? ' active fw-semibold' : ''}`
                    }
                    to={link.path}
                    onClick={closeMenus}
                  >
                    <i className={`bi ${link.icon} me-2`} aria-hidden="true" />
                    {link.label}
                  </NavLink>
                </li>
              ))}

            <li
              className={`nav-item dropdown navbar-nav-dropdown${isSalesOpen ? ' show' : ''}`}
              ref={salesMenuRef}
            >
              <button
                className={`nav-link dropdown-toggle px-lg-3${isSalesActive ? ' active fw-semibold' : ''}`}
                type="button"
                aria-expanded={isSalesOpen}
                aria-haspopup="true"
                onClick={toggleSalesMenu}
              >
                <i className="bi bi-receipt me-2" aria-hidden="true" />
                Sales
              </button>
              <ul
                className={`dropdown-menu navbar-group-menu${isSalesOpen ? ' show' : ''}`}
              >
                {renderDropdownItems(salesLinks)}
              </ul>
            </li>

            <li
              className={`nav-item dropdown navbar-nav-dropdown${isInventoryOpen ? ' show' : ''}`}
              ref={inventoryMenuRef}
            >
              <button
                className={`nav-link dropdown-toggle px-lg-3${isInventoryActive ? ' active fw-semibold' : ''}`}
                type="button"
                aria-expanded={isInventoryOpen}
                aria-haspopup="true"
                onClick={toggleInventoryMenu}
              >
                <i className="bi bi-box-seam me-2" aria-hidden="true" />
                Inventory
              </button>
              <ul
                className={`dropdown-menu navbar-group-menu${isInventoryOpen ? ' show' : ''}`}
              >
                {renderDropdownItems(inventoryLinks)}
              </ul>
            </li>

            {sharedLinks.map((link) => (
              <li className="nav-item" key={link.path}>
                <NavLink
                  className={({ isActive }) =>
                    `nav-link px-lg-3${isActive ? ' active fw-semibold' : ''}`
                  }
                  to={link.path}
                  onClick={closeMenus}
                >
                  <i className={`bi ${link.icon} me-2`} aria-hidden="true" />
                  {link.label}
                </NavLink>
              </li>
            ))}

            {isAdmin &&
              adminLinks.slice(1).map((link) => (
                <li className="nav-item" key={link.path}>
                  <NavLink
                    className={({ isActive }) =>
                      `nav-link px-lg-3${isActive ? ' active fw-semibold' : ''}`
                    }
                    to={link.path}
                    onClick={closeMenus}
                  >
                    <i className={`bi ${link.icon} me-2`} aria-hidden="true" />
                    {link.label}
                  </NavLink>
                </li>
              ))}

            <li
              className="nav-item navbar-profile-item ms-lg-2 my-2 my-lg-0"
              ref={profileMenuRef}
            >
              <button
                className="navbar-profile-trigger"
                type="button"
                aria-expanded={isProfileOpen}
                aria-haspopup="true"
                aria-controls="navbar-profile-dropdown"
                onClick={toggleProfileMenu}
              >
                <span className="navbar-profile-avatar" aria-hidden="true">
                  {getInitials(user?.name)}
                </span>
                <span className="navbar-profile-first-name">{firstName}</span>
                <i className="bi bi-chevron-down navbar-profile-caret" aria-hidden="true" />
              </button>
              {isProfileOpen && (
                <div
                  className="navbar-profile-dropdown"
                  id="navbar-profile-dropdown"
                >
                  <div className="navbar-profile-header">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <strong className="navbar-profile-name">
                        {user?.name || 'User'}
                      </strong>
                      <span className={`navbar-profile-role ${roleClass}`}>
                        {roleLabel}
                      </span>
                    </div>
                    <span className="navbar-profile-email">
                      {user?.email || 'Email unavailable'}
                    </span>
                  </div>
                  <div className="navbar-profile-divider" />
                  <NavLink
                    className={({ isActive }) =>
                      `navbar-profile-menu-item${isActive ? ' active' : ''}`
                    }
                    to="/profile"
                    onClick={closeMenus}
                  >
                    <i className="bi bi-person-circle" aria-hidden="true" />
                    My Profile
                  </NavLink>
                  <div className="navbar-profile-divider" />
                  <button
                    className="navbar-profile-menu-item navbar-profile-logout"
                    type="button"
                    onClick={handleLogout}
                  >
                    <i className="bi bi-box-arrow-right" aria-hidden="true" />
                    Log out
                  </button>
                </div>
              )}
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
