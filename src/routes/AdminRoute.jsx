import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Restringe las páginas administrativas.
 * La autorización definitiva se valida en el backend.
 */
function AdminRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <p className="auth-loading" role="status">
        Validando permisos...
      </p>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.rol !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default AdminRoute;