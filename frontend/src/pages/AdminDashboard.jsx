// ============================================
// CertiTrack - Admin Dashboard
// ============================================
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import StatsCard from '../components/StatsCard';
import StatusBadge from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeletons';
import { HiOutlineUsers, HiOutlineDocumentText, HiOutlineAcademicCap, HiOutlineUserGroup, HiOutlineArrowRight, HiOutlineDownload } from 'react-icons/hi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { format } from 'date-fns';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats').then((r) => setStats(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const exportCSV = () => {
    if (!stats?.recentUploads) return;
    const headers = 'Name,Student,Type,Status,Date\n';
    const rows = stats.recentUploads.map(c => `"${c.certificateName}","${c.uploadedBy?.name}","${c.certificateType}","${c.status}","${format(new Date(c.createdAt), 'yyyy-MM-dd')}"`).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'certificates_export.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}</div>;
  const o = stats?.overview || {};

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const trendData = stats?.monthlyTrends?.map(t => ({ month: monthNames[t._id.month - 1], count: t.count })) || [];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-900">Admin Dashboard</h1>
          <p className="text-primary-600 mt-1">System overview and management</p>
        </div>
        <button onClick={exportCSV} className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
          <HiOutlineDownload className="w-5 h-5" /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard icon={HiOutlineUsers} label="Total Users" value={o.totalUsers} color="primary" />
        <StatsCard icon={HiOutlineAcademicCap} label="Students" value={o.totalStudents} color="accent" />
        <StatsCard icon={HiOutlineUserGroup} label="Faculty" value={o.totalFaculty} color="success" />
        <StatsCard icon={HiOutlineDocumentText} label="Certificates" value={o.totalCertificates} color="warning" />
      </div>

      {/* Status breakdown */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Pending', value: o.pendingCerts, color: 'bg-warning-500' },
          { label: 'Approved', value: o.approvedCerts, color: 'bg-success-500' },
          { label: 'Rejected', value: o.rejectedCerts, color: 'bg-danger-500' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-200 p-5 text-center shadow-sm">
            <div className={`w-3 h-3 rounded-full ${s.color} mx-auto mb-2`} />
            <p className="text-2xl font-bold text-primary-900">{s.value || 0}</p>
            <p className="text-xs text-primary-600 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department stats */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">Certificates by Department</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats?.deptStats || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="code" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#0f172a' }} />
              <Bar dataKey="count" fill="#0284c7" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly trends */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">Upload Trends</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#0f172a' }} />
              <Line type="monotone" dataKey="count" stroke="#0284c7" strokeWidth={2} dot={{ fill: '#0284c7' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-primary-900">Recent Uploads</h3>
          <Link to="/admin/certificates" className="text-sm text-primary-600 hover:text-primary-800 flex items-center gap-1">View All <HiOutlineArrowRight className="w-4 h-4" /></Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-200">
              {['Certificate','Student','Type','Department','Status','Date'].map(h => <th key={h} className="text-left py-3 px-4 text-primary-600 font-medium">{h}</th>)}
            </tr></thead>
            <tbody>
              {stats?.recentUploads?.slice(0, 8).map((c) => (
                <tr key={c._id} className="border-b border-gray-100 hover:bg-blue-50 transition-colors">
                  <td className="py-3 px-4 font-medium text-primary-900">{c.certificateName}</td>
                  <td className="py-3 px-4 text-gray-600">{c.uploadedBy?.name}</td>
                  <td className="py-3 px-4 text-gray-600">{c.certificateType}</td>
                  <td className="py-3 px-4 text-gray-600">{c.department?.name}</td>
                  <td className="py-3 px-4"><StatusBadge status={c.status} /></td>
                  <td className="py-3 px-4 text-gray-500">{format(new Date(c.createdAt), 'MMM dd')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
