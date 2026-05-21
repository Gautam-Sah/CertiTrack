// ============================================
// CertiTrack - Protected Route Component
// ============================================
import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';

const ProtectedRoute = ({ allowedRoles }) => {
  const { isAuthenticated, user, isLoading } = useSelector((s) => s.auth);

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    // Redirect to appropriate dashboard
    const redirect = user?.role === 'admin' ? '/admin/dashboard'
      : user?.role === 'faculty' ? '/faculty/dashboard' : '/student/dashboard';
    return <Navigate to={redirect} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
