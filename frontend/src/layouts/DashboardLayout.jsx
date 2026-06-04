// ============================================
// CertiTrack - Dashboard Layout with Sidebar
// ============================================
import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logoutUser } from '../store/slices/authSlice';
import { toggleTheme, toggleSidebar } from '../store/slices/uiSlice';
import toast from 'react-hot-toast';
import api from '../services/api';
import {
  HiOutlineHome, HiOutlineUpload, HiOutlineDocumentText,
  HiOutlineUsers, HiOutlineUser, HiOutlineLogout,
  HiOutlineSun, HiOutlineMoon, HiOutlineMenu, HiOutlineX,
  HiOutlineAcademicCap, HiOutlineOfficeBuilding, HiOutlineChartBar, HiOutlineBell,
} from 'react-icons/hi';

const DashboardLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const { theme, sidebarOpen } = useSelector((s) => s.ui);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const role = user?.role || 'student';
  const prefix = `/${role}`;

  useEffect(() => {
    if (role !== 'student') return;

    let active = true;

    const loadUnreadCount = async () => {
      try {
        const { data } = await api.get('/notifications');
        if (active) setUnreadCount(data?.data?.unreadCount || 0);
      } catch {
        if (active) setUnreadCount(0);
      }
    };

    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, 60000);
    const handleUnreadUpdate = (event) => {
      setUnreadCount(Number(event.detail) || 0);
    };
    window.addEventListener('notifications:unread-count', handleUnreadUpdate);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('notifications:unread-count', handleUnreadUpdate);
    };
  }, [role]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const navItems = {
    student: [
      { to: `${prefix}/dashboard`, icon: HiOutlineHome, label: 'Dashboard' },
      { to: `${prefix}/upload`, icon: HiOutlineUpload, label: 'Upload Certificate' },
      { to: `${prefix}/certificates`, icon: HiOutlineDocumentText, label: 'My Certificates' },
      { to: `${prefix}/notifications`, icon: HiOutlineBell, label: 'Notifications' },
      { to: `${prefix}/profile`, icon: HiOutlineUser, label: 'Profile' },
    ],
    faculty: [
      { to: `${prefix}/dashboard`, icon: HiOutlineChartBar, label: 'Dashboard' },
      { to: `${prefix}/certificates`, icon: HiOutlineDocumentText, label: 'Certificates' },
      { to: `${prefix}/profile`, icon: HiOutlineUser, label: 'Profile' },
    ],
    admin: [
      { to: `${prefix}/dashboard`, icon: HiOutlineChartBar, label: 'Dashboard' },
      { to: `${prefix}/certificates`, icon: HiOutlineDocumentText, label: 'Certificates' },
      { to: `${prefix}/users`, icon: HiOutlineUsers, label: 'User Management' },
      { to: `${prefix}/departments`, icon: HiOutlineOfficeBuilding, label: 'Departments' },
      { to: `${prefix}/profile`, icon: HiOutlineUser, label: 'Profile' },
    ],
  };

  const items = navItems[role] || navItems.student;

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-primary-600 text-white shadow-md shadow-primary-600/10'
        : 'text-primary-600 hover:text-primary-800 hover:bg-blue-50/80'
    }`;

  const Sidebar = ({ mobile = false }) => (
    <aside className={`
      ${mobile ? 'fixed inset-0 z-50 lg:hidden' : 'hidden lg:flex'}
      flex flex-col
    `}>
      {mobile && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
      )}
      <div className={`
        ${mobile ? 'fixed left-0 top-0 h-full w-72 z-50' : 'w-72 h-screen sticky top-0'}
        flex flex-col bg-white border-r border-gray-200
        ${mobile ? 'animate-slide-left' : ''}
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-sm">
            <HiOutlineAcademicCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-primary-900 tracking-tight">CertiTrack</h1>
            <p className="text-xs text-primary-500 font-semibold capitalize">{role} Panel</p>
          </div>
          {mobile && (
            <button onClick={() => setMobileOpen(false)} className="ml-auto text-primary-600 hover:text-primary-800">
              <HiOutlineX className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass} onClick={() => mobile && setMobileOpen(false)}>
              <span className="relative flex items-center gap-3">
                <item.icon className="w-5 h-5 flex-shrink-0" />
                <span>{item.label}</span>
                {item.label === 'Notifications' && unreadCount > 0 && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-danger-600 text-white text-[11px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </span>
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-gray-100 space-y-2">
          <button onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-2.5 w-full rounded-xl text-sm text-danger-600 hover:bg-danger-50 transition-all font-medium">
            <HiOutlineLogout className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-blue-50/20">
      <Sidebar />
      {mobileOpen && <Sidebar mobile />}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 flex items-center justify-between px-6 bg-white/95 backdrop-blur-lg border-b border-gray-200 shadow-sm">
          <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg text-primary-600 hover:bg-blue-50">
            <HiOutlineMenu className="w-5 h-5" />
          </button>
          <div className="hidden lg:block">
            <h2 className="text-base font-bold text-primary-900 leading-tight">Welcome back, {user?.name || 'User'}</h2>
            <p className="text-sm text-primary-500 font-medium leading-tight">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {role === 'student' && (
              <NavLink
                to="/student/notifications"
                className="relative w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-primary-700 flex items-center justify-center hover:bg-blue-100 transition-colors"
                title="Notifications"
              >
                <HiOutlineBell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1.5 rounded-full bg-danger-600 text-white text-[11px] font-bold flex items-center justify-center shadow-sm">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            )}
            <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-100">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-bold text-primary-900">{user?.name}</p>
                <p className="text-xs text-primary-500 font-semibold capitalize">{role}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
