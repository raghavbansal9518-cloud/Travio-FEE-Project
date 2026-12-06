import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { getCurrentUser, isAuthenticatedSession } from '../../services/userProfileService';

/**
 * Validates that a user has an active session before rendering protected routes.
 * Unauthenticated requests redirect cleanly to /auth while preserving the attempted path.
 */
export default function ProtectedRoute({ children, requiredRole }) {
  const location = useLocation();
  const authenticated = isAuthenticatedSession() && Boolean(getCurrentUser());

  if (!authenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (requiredRole) {
    const role = localStorage.getItem('auth_role') || 'user';
    if (role !== requiredRole) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children || <Outlet />;
}
