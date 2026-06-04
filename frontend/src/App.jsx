// ============================================
// CertiTrack - App Entry Point
// ============================================
import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import store from './store';
import { fetchCurrentUser } from './store/slices/authSlice';
import { setTheme } from './store/slices/uiSlice';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import AuthLayout from './layouts/AuthLayout';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import LoginOtpPage from './pages/LoginOtpPage';
import RegisterPage from './pages/RegisterPage';
import StudentDashboard from './pages/StudentDashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import AdminDashboard from './pages/AdminDashboard';
import UploadCertificate from './pages/UploadCertificate';
import CertificateDetails from './pages/CertificateDetails';
import CertificatesPage from './pages/CertificatesPage';
import NotificationsPage from './pages/NotificationsPage';
import UserManagement from './pages/UserManagement';
import ProfilePage from './pages/ProfilePage';
import ManageDepartments from './pages/ManageDepartments';

// Components
import ProtectedRoute from './components/ProtectedRoute';
import LoadingScreen from './components/LoadingScreen';

function AppContent() {
  const dispatch = useDispatch();
  const { isAuthenticated, isLoading, user } = useSelector((s) => s.auth);
  const { theme } = useSelector((s) => s.ui);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      dispatch(fetchCurrentUser());
    } else {
      dispatch({ type: 'auth/fetchMe/rejected' });
    }
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    dispatch(setTheme(theme));
  }, [theme, dispatch]);

  if (isLoading && localStorage.getItem('accessToken')) {
    return <LoadingScreen />;
  }

  const getDashboardRedirect = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'admin': return '/admin/dashboard';
      case 'faculty': return '/faculty/dashboard';
      default: return '/student/dashboard';
    }
  };

  return (
    <>
      <Toaster position="top-right" toastOptions={{
        duration: 3000,
        style: {
          background: theme === 'dark' ? '#1e293b' : '#fff',
          color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
          border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`,
        },
      }} />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route element={<AuthLayout />}>
          <Route path="/login" element={!isAuthenticated ? <LoginPage /> : <Navigate to={getDashboardRedirect()} />} />
          <Route path="/login/otp" element={!isAuthenticated ? <LoginOtpPage /> : <Navigate to={getDashboardRedirect()} />} />
          <Route path="/register" element={!isAuthenticated ? <RegisterPage /> : <Navigate to={getDashboardRedirect()} />} />
        </Route>

        {/* Student Routes */}
        <Route element={<ProtectedRoute allowedRoles={['student']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/student/dashboard" element={<StudentDashboard />} />
            <Route path="/student/upload" element={<UploadCertificate />} />
            <Route path="/student/certificates" element={<CertificatesPage />} />
            <Route path="/student/notifications" element={<NotificationsPage />} />
            <Route path="/student/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Faculty Routes */}
        <Route element={<ProtectedRoute allowedRoles={['faculty']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
            <Route path="/faculty/certificates" element={<CertificatesPage />} />
            <Route path="/faculty/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/certificates" element={<CertificatesPage />} />
            <Route path="/admin/users" element={<UserManagement />} />
            <Route path="/admin/departments" element={<ManageDepartments />} />
            <Route path="/admin/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Shared route */}
        <Route element={<ProtectedRoute allowedRoles={['student', 'faculty', 'admin']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/certificates/:id" element={<CertificateDetails />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <Router>
        <AppContent />
      </Router>
    </Provider>
  );
}
