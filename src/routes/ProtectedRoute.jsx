import { Navigate, Outlet } from 'react-router-dom';
import { normalizeRole, useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = normalizeRole(user.role);

  if (allowedRoles && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map(normalizeRole);
    if (!normalizedAllowed.includes(userRole)) {
      const redirectPath = userRole === 'ADMIN' ? '/admin' : '/student';
      return <Navigate to={redirectPath} replace />;
    }
  }

  return <Outlet />;
}
