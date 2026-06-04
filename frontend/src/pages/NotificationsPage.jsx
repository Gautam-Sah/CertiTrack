// ============================================
// CertiTrack - Notifications Page
// ============================================
import { useEffect, useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { HiOutlineBell, HiOutlineCheckCircle, HiOutlineDocumentText } from 'react-icons/hi';
import { Link } from 'react-router-dom';

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/notifications');
      setNotifications(data.data.notifications || []);
      setUnreadCount(data.data.unreadCount || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const syncUnreadCount = (count) => {
    setUnreadCount(count);
    window.dispatchEvent(new CustomEvent('notifications:unread-count', { detail: count }));
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((items) =>
        items.map((item) =>
          item._id === id ? { ...item, read: true, readAt: new Date().toISOString() } : item
        )
      );
      syncUnreadCount(Math.max(0, unreadCount - 1));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update notification');
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((items) => items.map((item) => ({ ...item, read: true, readAt: new Date().toISOString() })));
      syncUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update notifications');
    }
  };

  const unreadBadge = unreadCount > 99 ? '99+' : unreadCount;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-primary-900">Notifications</h1>
            <span className="min-w-7 h-7 px-2 rounded-full bg-danger-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">
              {unreadBadge}
            </span>
          </div>
          <p className="text-sm text-primary-500">Updates about your certificate reviews.</p>
        </div>
        <button
          onClick={markAllRead}
          disabled={!unreadCount}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-primary-600 text-white hover:bg-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Mark all read
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary-700 font-medium">
            <HiOutlineBell className="w-5 h-5" />
            <span>{unreadCount} unread</span>
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-primary-500">Loading notifications...</div>
        ) : notifications.length ? (
          <div className="divide-y divide-gray-100">
            {notifications.map((n) => (
              <div key={n._id} className={`p-5 flex gap-4 ${n.read ? 'bg-white' : 'bg-primary-50/50'}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${n.type === 'certificate_approved' ? 'bg-success-100 text-success-600' : 'bg-danger-100 text-danger-600'}`}>
                  {n.type === 'certificate_approved' ? <HiOutlineCheckCircle className="w-5 h-5" /> : <HiOutlineDocumentText className="w-5 h-5" />}
                </div>
                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-primary-900">{n.title}</h3>
                      <p className="text-sm text-primary-600 mt-1">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button onClick={() => markRead(n._id)} className="text-sm font-medium text-primary-600 hover:text-primary-800">
                        Mark read
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-primary-400">
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                    {n.certificate?._id && (
                      <Link to={`/certificates/${n.certificate._id}`} className="text-primary-600 hover:text-primary-800 font-medium">
                        View certificate
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-10 text-center text-primary-500">No notifications yet.</div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
