// CertiTrack - User Management Page (Admin)
import { useState, useEffect } from 'react';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';
import toast from 'react-hot-toast';
import { HiOutlineSearch, HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineKey, HiOutlineX, HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi';
import { formatSectionName, sortSectionsNaturally } from '../utils/sectionDisplay';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [pagination, setPag] = useState(null);
  const [depts, setDepts] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delModal, setDelModal] = useState({ open: false, id: null });
  const [resetModal, setResetModal] = useState({ open: false, id: null });
  const [newPw, setNewPw] = useState('');
  const [form, setForm] = useState({ name:'', email:'', password:'', role:'student', department:'', usn:'', semester:'', phone:'' });

  const ic = 'w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-primary-900 focus:border-primary-500 outline-none';

  const fetch = () => {
    setLoading(true);
    const p = { page, limit: 10 };
    if (search) p.search = search;
    if (roleFilter) p.role = roleFilter;
    api.get('/users', { params: p }).then(r => { setUsers(r.data.data.users); setPag(r.data.data.pagination); }).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, [page, roleFilter]);
  useEffect(() => { const t = setTimeout(fetch, 400); return () => clearTimeout(t); }, [search]);
  useEffect(() => { api.get('/departments?active=true').then(r => setDepts(r.data.data.departments)).catch(() => {}); }, []);
  useEffect(() => {
    if (form.role !== 'student' || !form.department) {
      setSections([]);
      return;
    }
    api.get('/sections', { params: { department: form.department, active: true } })
      .then(r => setSections(sortSectionsNaturally(r.data.data.sections)))
      .catch(() => setSections([]));
  }, [form.department, form.role]);

  const openEdit = (u) => {
    setEditing(u._id);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      department: u.department?._id || '',
      section: u.section?._id || '',
      usn: u.usn || '',
      semester: u.semester || '',
      phone: u.phone || '',
    });
    setShowForm(true);
  };
  const openCreate = () => { setEditing(null); setForm({ name:'', email:'', password:'', role:'student', department:'', section:'', usn:'', semester:'', phone:'' }); setShowForm(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (payload.role === 'student') {
        if (!payload.department || !payload.section || !payload.usn || !payload.semester) {
          toast.error('Please fill department, section, USN, and semester for students');
          return;
        }
      } else if (payload.role === 'faculty') {
        if (!payload.department) {
          toast.error('Department is required for faculty');
          return;
        }
        delete payload.section;
        delete payload.usn;
        delete payload.semester;
      } else {
        delete payload.department;
        delete payload.section;
        delete payload.usn;
        delete payload.semester;
        delete payload.phone;
      }
      if (!payload.password && editing) delete payload.password;
      if (editing) { await api.put(`/users/${editing}`, payload); toast.success('User updated'); }
      else { await api.post('/users', payload); toast.success('User created'); }
      setShowForm(false); fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async () => {
    try { await api.delete(`/users/${delModal.id}`); toast.success('Deleted'); setDelModal({ open:false, id:null }); fetch(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleReset = async () => {
    try { await api.put(`/users/${resetModal.id}/reset-password`, { newPassword: newPw }); toast.success('Password reset'); setResetModal({ open:false, id:null }); setNewPw(''); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const rb = (role) => {
    const c = { admin:'bg-danger-100 text-danger-600 border border-danger-200', faculty:'bg-accent-100 text-accent-600 border border-accent-200', student:'bg-primary-100 text-primary-600 border border-primary-200' };
    return <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${c[role]} capitalize`}>{role}</span>;
  };

  const formMode = form.role === 'student' ? 'Student Details' : form.role === 'faculty' ? 'Faculty Details' : 'Admin Access';
  const formHint = form.role === 'student'
    ? 'Fill the student identity and academic fields.'
    : form.role === 'faculty'
      ? 'Faculty members need a department and optional phone number.'
      : 'Admins do not need department, section, USN, or semester fields.';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-primary-900">User Management</h1>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-md"><HiOutlinePlus className="w-5 h-5" /> Add User</button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-600" />
          <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search users..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-primary-900 focus:border-primary-500 outline-none" />
        </div>
        <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }} className={ic}><option value="">All Roles</option><option value="student">Students</option><option value="faculty">Faculty</option><option value="admin">Admins</option></select>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-200 bg-blue-50/50">
              {['Name','Email','Role','Department','Status','Actions'].map(h => <th key={h} className="text-left py-3 px-4 text-primary-600 font-bold text-xs uppercase">{h}</th>)}
            </tr></thead>
            <tbody>
              {loading ? [...Array(5)].map((_,i) => <tr key={i}>{[...Array(6)].map((_,j) => <td key={j} className="py-3 px-4"><div className="skeleton h-4 w-full" /></td>)}</tr>) :
              users.map(u => (
                <tr key={u._id} className="border-b border-gray-100 hover:bg-blue-50/30 transition-colors">
                  <td className="py-3 px-4"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-xs font-bold">{u.name?.[0]}</div><span className="font-semibold text-primary-900">{u.name}</span></div></td>
                  <td className="py-3 px-4 text-gray-600">{u.email}</td>
                  <td className="py-3 px-4">{rb(u.role)}</td>
                  <td className="py-3 px-4 text-gray-600">{u.department?.name || '—'}</td>
                  <td className="py-3 px-4"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.isActive ? 'bg-success-100 text-success-600 border border-success-200' : 'bg-gray-100 text-gray-600 border border-gray-200'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td className="py-3 px-4"><div className="flex items-center gap-1">
                    <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg text-primary-600 hover:text-primary-800 hover:bg-primary-50 transition-colors"><HiOutlinePencil className="w-4 h-4" /></button>
                    <button onClick={() => setResetModal({ open:true, id:u._id })} className="p-1.5 rounded-lg text-primary-600 hover:text-warning-600 hover:bg-warning-50 transition-colors"><HiOutlineKey className="w-4 h-4" /></button>
                    <button onClick={() => setDelModal({ open:true, id:u._id })} className="p-1.5 rounded-lg text-primary-600 hover:text-danger-600 hover:bg-danger-50 transition-colors"><HiOutlineTrash className="w-4 h-4" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-primary-600">Page {page}/{pagination.pages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1} className="p-2 rounded-lg border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors"><HiOutlineChevronLeft className="w-5 h-5 text-primary-600" /></button>
            <button onClick={() => setPage(p => Math.min(pagination.pages,p+1))} disabled={page===pagination.pages} className="p-2 rounded-lg border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors"><HiOutlineChevronRight className="w-5 h-5 text-primary-600" /></button>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl animate-fade-in border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-primary-900">{editing ? 'Edit' : 'Create'} User</h3>
              <button onClick={() => setShowForm(false)} className="text-primary-600 hover:text-primary-800"><HiOutlineX className="w-5 h-5" /></button>
            </div>
            <p className="text-sm text-primary-600 mb-5">{formMode}: {formHint}</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><label className="text-sm text-primary-600 mb-1 block">Name *</label><input value={form.name} onChange={e => setForm({...form, name:e.target.value})} className={ic} required /></div>
              <div><label className="text-sm text-primary-600 mb-1 block">Email *</label><input type="email" value={form.email} onChange={e => setForm({...form, email:e.target.value})} className={ic} required /></div>
              {!editing && <div><label className="text-sm text-primary-600 mb-1 block">Password *</label><input type="password" value={form.password} onChange={e => setForm({...form, password:e.target.value})} className={ic} required minLength={6} /></div>}
              <div><label className="text-sm text-primary-600 mb-1 block">Role *</label><select value={form.role} onChange={e => setForm({...form, role:e.target.value, department:e.target.value === 'admin' ? '' : form.department, section:''})} className={ic}><option value="student">Student</option><option value="faculty">Faculty</option><option value="admin">Admin</option></select></div>
              {form.role !== 'admin' && (
                <div>
                  <label className="text-sm text-primary-600 mb-1 block">Department *</label>
                  <select value={form.department} onChange={e => setForm({...form, department:e.target.value, section:''})} className={ic} required>
                    <option value="">Select</option>
                    {depts.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
              )}
              {form.role === 'student' && (
                <>
                  <div><label className="text-sm text-primary-600 mb-1 block">Section *</label><select value={form.section} onChange={e => setForm({...form, section:e.target.value})} className={ic} required><option value="">Select</option>{sections.map(s => <option key={s._id} value={s._id}>{formatSectionName(s)}</option>)}</select></div>
                  <div><label className="text-sm text-primary-600 mb-1 block">USN *</label><input value={form.usn} onChange={e => setForm({...form, usn:e.target.value})} className={ic} required /></div>
                  <div><label className="text-sm text-primary-600 mb-1 block">Semester *</label><select value={form.semester} onChange={e => setForm({...form, semester:e.target.value})} className={ic} required><option value="">Select</option>{[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}</select></div>
                  <div><label className="text-sm text-primary-600 mb-1 block">Phone</label><input value={form.phone} onChange={e => setForm({...form, phone:e.target.value})} className={ic} /></div>
                </>
              )}
              {form.role === 'faculty' && (
                <div><label className="text-sm text-primary-600 mb-1 block">Phone</label><input value={form.phone} onChange={e => setForm({...form, phone:e.target.value})} className={ic} /></div>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-sm">{editing ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal isOpen={delModal.open} onClose={() => setDelModal({open:false,id:null})} onConfirm={handleDelete} title="Delete User" message="This will permanently delete the user and all their certificates." confirmText="Delete" />

      {resetModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setResetModal({open:false,id:null})} />
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-fade-in border border-gray-200">
            <h3 className="text-lg font-semibold text-primary-900 mb-4">Reset Password</h3>
            <input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="New password (min 6)" className={`${ic} mb-4`} minLength={6} />
            <div className="flex justify-end gap-3">
              <button onClick={() => setResetModal({open:false,id:null})} className="px-4 py-2 text-sm border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
              <button onClick={handleReset} disabled={newPw.length < 6} className="px-4 py-2 text-sm bg-warning-500 text-white rounded-xl disabled:opacity-50">Reset</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
