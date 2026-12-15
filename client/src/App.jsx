import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import './App.css';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Categories from './pages/Categories';
import Products from './pages/Products';
import ProductForm from './pages/ProductForm';
import LowStock from './pages/LowStock';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Staff from './pages/Staff';
import NewBill from './pages/NewBill';
import Bills from './pages/Bills';
import BillView from './pages/BillView';

function AppLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-content container-fluid px-3 px-lg-4 py-4">
        <div className="container-xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function PlaceholderPage({ title, description }) {
  return (
    <div className="container mt-4">
      <section className="custom-card p-4 p-md-5">
        <p className="text-success text-uppercase small fw-semibold mb-2">
          SmartKirana
        </p>
        <h1 className="h3 fw-bold text-dark">{title}</h1>
        <p className="text-secondary mb-0">{description}</p>
      </section>
    </div>
  );
}

function Dashboard() {
  return (
    <PlaceholderPage
      title="Dashboard"
      description="Your store overview will appear here."
    />
  );
}

function RoleLanding() {
  const { user } = useAuth();

  return (
    <Navigate
      to={user?.role === 'admin' ? '/dashboard' : '/billing'}
      replace
    />
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute allowedRoles={['admin', 'staff']} />}>
        <Route element={<AppLayout />}>
          <Route index element={<RoleLanding />} />
          <Route path="billing" element={<NewBill />} />
          <Route path="bills" element={<Bills />} />
          <Route path="bills/:id" element={<BillView />} />
          <Route path="products" element={<Products />} />
          <Route path="low-stock" element={<LowStock />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="categories" element={<Categories />} />

          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="products/add" element={<ProductForm />} />
            <Route path="products/edit/:id" element={<ProductForm />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route
              path="reports"
              element={
                <PlaceholderPage
                  title="Reports"
                  description="Store reports will be available here."
                />
              }
            />
            <Route path="staff" element={<Staff />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;