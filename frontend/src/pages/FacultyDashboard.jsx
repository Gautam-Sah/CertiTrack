// ============================================
// CertiTrack - Faculty Dashboard
// ============================================
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import StatsCard from '../components/StatsCard';
import StatusBadge from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeletons';
import { HiOutlineDocumentText, HiOutlineUsers, HiOutlineCheckCircle, HiOutlineClock, HiOutlineArrowRight, HiOutlineXCircle } from 'react-icons/hi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format } from 'date-fns';
import { formatSectionName } from '../utils/sectionDisplay';

const COLORS = ['#0284c7', '#38bdf8', '#0ea5e9', '#7dd3fc', '#0369a1', '#bae6fd'];

const FacultyDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats').then((r) => setStats(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}</div>;

  const o = stats?.overview || {};

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-primary-900">Faculty Dashboard</h1>
        <p className="text-primary-600 mt-1">Certificate review and analytics overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard icon={HiOutlineDocumentText} label="Total Certificates" value={o.totalCertificates} color="primary" />
        <StatsCard icon={HiOutlineClock} label="Pending Review" value={o.pendingCerts} color="warning" />
        <StatsCard icon={HiOutlineCheckCircle} label="Approved" value={o.approvedCerts} color="success" />
        <StatsCard icon={HiOutlineUsers} label="Total Students" value={o.totalStudents} color="accent" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department chart */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">Certificates by Department</h3>
          {stats?.deptStats?.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={stats.deptStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#0f172a' }} />
                <Bar dataKey="count" fill="#0284c7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-primary-400 text-center py-10">No data yet</p>}
        </div>

        {/* Type distribution */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">Certificate Types</h3>
          {stats?.typeStats?.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={stats.typeStats} dataKey="count" nameKey="_id" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4}>
                  {stats.typeStats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#0f172a' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-primary-400 text-center py-10">No data yet</p>}
          <div className="flex flex-wrap gap-3 mt-2 justify-center">
            {stats?.typeStats?.map((t, i) => (
              <div key={t._id} className="flex items-center gap-1.5 text-xs text-primary-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                {t._id} ({t.count})
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top students & recent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">Top Active Students</h3>
          <div className="space-y-3">
            {stats?.topStudents?.map((s, i) => (
              <div key={s._id} className="flex items-center gap-3 p-3 rounded-xl bg-blue-50">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-bold">{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-primary-900 truncate">{formatSectionName(s)}</p>
                  <p className="text-xs text-primary-500">{s.email}</p>
                </div>
                <span className="text-sm font-bold text-primary-600">{s.count}</span>
              </div>
            ))}
            {!stats?.topStudents?.length && <p className="text-primary-400 text-sm text-center py-4">No data yet</p>}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-primary-900">Recent Uploads</h3>
            <Link to="/faculty/certificates" className="text-sm text-primary-600 hover:text-primary-800 flex items-center gap-1">View All <HiOutlineArrowRight className="w-4 h-4" /></Link>
          </div>
          <div className="space-y-3">
            {stats?.recentUploads?.slice(0, 5).map((c) => (
              <div key={c._id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-blue-50 hover:border-primary-400 border border-transparent transition-all">
                <Link to={`/certificates/${c._id}`} className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-primary-900 truncate">{c.certificateName}</p>
                  <p className="text-xs text-primary-500">{c.uploadedBy?.name} • {format(new Date(c.createdAt), 'MMM dd')}</p>
                </Link>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <StatusBadge status={c.status} />
                  {c.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => window.location.href = `/faculty/certificates?review=${c._id}&action=approved`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-success-600 text-white text-xs font-semibold hover:bg-success-500 transition-colors shadow-sm"
                        title="Approve"
                      >
                        <HiOutlineCheckCircle className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => window.location.href = `/faculty/certificates?review=${c._id}&action=rejected`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-danger-600 text-white text-xs font-semibold hover:bg-danger-500 transition-colors shadow-sm"
                        title="Reject"
                      >
                        <HiOutlineXCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {!stats?.recentUploads?.length && <p className="text-primary-400 text-sm text-center py-4">No uploads yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacultyDashboard;
