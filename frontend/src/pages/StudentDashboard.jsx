// ============================================
// CertiTrack - Student Dashboard
// ============================================
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../services/api';
import StatsCard from '../components/StatsCard';
import StatusBadge from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeletons';
import { HiOutlineDocumentText, HiOutlineClock, HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineUpload, HiOutlineArrowRight } from 'react-icons/hi';
import { format } from 'date-fns';

const StudentDashboard = () => {
  const { user } = useSelector((s) => s.auth);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/student-stats')
      .then((r) => setStats(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-900">Student Dashboard</h1>
          <p className="text-primary-600 mt-1">Welcome back, {user?.name}</p>
        </div>
        <Link to="/student/upload" className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-md">
          <HiOutlineUpload className="w-5 h-5" /> Upload Certificate
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard icon={HiOutlineDocumentText} label="Total Certificates" value={stats?.total || 0} color="primary" />
        <StatsCard icon={HiOutlineClock} label="Pending" value={stats?.pending || 0} color="warning" />
        <StatsCard icon={HiOutlineCheckCircle} label="Approved" value={stats?.approved || 0} color="success" />
        <StatsCard icon={HiOutlineXCircle} label="Rejected" value={stats?.rejected || 0} color="danger" />
      </div>

      {/* Type breakdown */}
      {stats?.typeBreakdown?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">By Certificate Type</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {stats.typeBreakdown.map((t) => (
              <div key={t._id} className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-center">
                <p className="text-2xl font-bold text-primary-600">{t.count}</p>
                <p className="text-xs text-primary-500 mt-1">{t._id}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent uploads */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-primary-900">Recent Uploads</h3>
          <Link to="/student/certificates" className="text-sm text-primary-600 hover:text-primary-800 flex items-center gap-1">
            View All <HiOutlineArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {stats?.recent?.length > 0 ? (
          <div className="space-y-3">
            {stats.recent.map((cert) => (
              <Link key={cert._id} to={`/certificates/${cert._id}`}
                className="flex items-center justify-between p-4 rounded-xl bg-blue-50 border border-blue-100 hover:border-primary-400 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                    <HiOutlineDocumentText className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-primary-900">{cert.certificateName}</p>
                    <p className="text-xs text-primary-500">{cert.certificateType} • {format(new Date(cert.createdAt), 'MMM dd, yyyy')}</p>
                  </div>
                </div>
                <StatusBadge status={cert.status} />
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-primary-400 text-sm py-8 text-center">No certificates uploaded yet. Start by uploading your first one!</p>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
