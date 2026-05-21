// CertiTrack - Manage Departments, Courses, Sections (Admin)
import { useState, useEffect } from 'react';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';
import toast from 'react-hot-toast';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineX } from 'react-icons/hi';

const ManageDepartments = () => {
  const [tab, setTab] = useState('departments');
  const [depts, setDepts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delModal, setDelModal] = useState({ open: false, id: null, type: '' });
  const [form, setForm] = useState({});

  const ic = 'w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-primary-900 focus:border-primary-500 outline-none';

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [d, c] = await Promise.all([api.get('/departments'), api.get('/courses')]);
      setDepts(d.data.data.departments); setCourses(c.data.data.courses);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openCreate = () => {
    setEditing(null);
    if (tab === 'departments') setForm({ name: '', code: '', description: '', sectionMode: 'single', startSection: '1', endSection: '' });
    else if (tab === 'courses') setForm({ name: '', code: '', department: '', semester: '' });
    setShowForm(true);
  };

  const openEdit = (item) => {
    setEditing(item._id);
    if (tab === 'departments') setForm({ name: item.name, code: item.code, description: item.description || '', sectionMode: 'single', startSection: '1', endSection: '' });
    else if (tab === 'courses') setForm({ name: item.name, code: item.code, department: item.department?._id || '', semester: item.semester || '' });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (tab === 'departments') {
        const payload = { name: form.name, code: form.code, description: form.description };
        if (editing) {
          await api.put(`/departments/${editing}`, payload);
          await api.post('/sections', form.sectionMode === 'single'
            ? { department: editing, mode: 'single', replace: true }
            : { department: editing, mode: 'range', replace: true, startSection: form.startSection, endSection: form.endSection });
          toast.success('Department updated');
        } else {
          const res = await api.post('/departments', payload);
          const departmentId = res.data.data.department._id;
          await api.post('/sections', form.sectionMode === 'single'
            ? { department: departmentId, mode: 'single' }
            : { department: departmentId, mode: 'range', startSection: form.startSection, endSection: form.endSection });
          toast.success('Department created');
        }
      } else {
        const endpoint = '/courses';
        if (editing) { await api.put(`${endpoint}/${editing}`, form); toast.success('Updated'); }
        else { await api.post(endpoint, form); toast.success('Created'); }
      }
      setShowForm(false); fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async () => {
    const endpoint = delModal.type === 'departments' ? '/departments' : delModal.type === 'courses' ? '/courses' : '/sections';
    try { await api.delete(`${endpoint}/${delModal.id}`); toast.success('Deleted'); setDelModal({ open: false, id: null, type: '' }); fetchAll(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const tabs = [
    { key: 'departments', label: 'Departments', count: depts.length },
    { key: 'courses', label: 'Courses', count: courses.length },
  ];

  const currentItems = tab === 'departments' ? depts : courses;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-primary-900">Manage Structure</h1>
        <button onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-md">
          <HiOutlinePlus className="w-5 h-5" /> Add {tab.slice(0, -1)}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-blue-50 border border-blue-100 rounded-xl w-fit">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.key ? 'bg-white text-primary-900 border border-blue-100 shadow-sm' : 'text-primary-600 hover:text-primary-800'}`}>
            {t.label} <span className="ml-1 text-xs text-primary-500 font-bold">({t.count})</span>
          </button>
        ))}
      </div>

      {/* Items grid */}
      {loading ? <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}</div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentItems.map(item => (
            <div key={item._id} className="bg-white rounded-2xl border border-gray-200 p-5 hover:border-primary-400 transition-all shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-primary-900">{item.name}</h3>
                  {tab !== 'sections' && item.code && (
                    <p className="text-xs text-primary-600 font-mono mt-1">{item.code}</p>
                  )}
                  {tab === 'courses' && item.department && (
                    <p className="text-xs text-primary-500 mt-1">{item.department.name || item.department}</p>
                  )}
                  {tab === 'courses' && item.semester && (
                    <p className="text-xs text-primary-500">Semester {item.semester}</p>
                  )}
                  {item.description && (
                    <p className="text-xs text-primary-600 mt-2">{item.description}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg text-primary-600 hover:text-primary-800 hover:bg-primary-50 transition-colors"><HiOutlinePencil className="w-4 h-4" /></button>
                  <button onClick={() => setDelModal({ open: true, id: item._id, type: tab })} className="p-1.5 rounded-lg text-primary-600 hover:text-danger-600 hover:bg-danger-50 transition-colors"><HiOutlineTrash className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          ))}
          {currentItems.length === 0 && <p className="text-primary-500 col-span-full text-center py-10">No {tab} found. Add your first one!</p>}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-primary-900 capitalize">{editing ? 'Edit' : 'Add'} {tab.slice(0, -1)}</h3>
              <button onClick={() => setShowForm(false)} className="text-primary-600 hover:text-primary-800"><HiOutlineX className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><label className="text-sm text-primary-600 font-medium mb-1 block">Name *</label><input value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} className={ic} required /></div>
              {tab === 'departments' && <>
                <div><label className="text-sm text-primary-600 font-medium mb-1 block">Code *</label><input value={form.code || ''} onChange={e => setForm({...form, code: e.target.value})} className={ic} required placeholder="e.g. CSE" /></div>
                <div><label className="text-sm text-primary-600 font-medium mb-1 block">Description</label><textarea value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} className={ic} rows={2} /></div>
                <div>
                  <label className="text-sm text-primary-600 font-medium mb-1 block">Section Setup *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onClick={() => setForm({...form, sectionMode: 'single', startSection: '1', endSection: ''})} className={`px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${form.sectionMode === 'single' ? 'bg-primary-50 border-primary-400 text-primary-900' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
                      No Section
                    </button>
                    <button type="button" onClick={() => setForm({...form, sectionMode: 'range'})} className={`px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${form.sectionMode === 'range' ? 'bg-primary-50 border-primary-400 text-primary-900' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
                      Multiple Sections
                    </button>
                  </div>
                </div>
                {form.sectionMode === 'range' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="text-sm text-primary-600 font-medium mb-1 block">Start Section *</label><input type="number" min="1" value={form.startSection || '1'} onChange={e => setForm({...form, startSection: e.target.value})} className={ic} required /></div>
                      <div><label className="text-sm text-primary-600 font-medium mb-1 block">End Section *</label><input type="number" min="1" value={form.endSection || ''} onChange={e => setForm({...form, endSection: e.target.value})} className={ic} required placeholder="e.g. 12" /></div>
                    </div>
                    <p className="text-xs text-primary-500 -mt-1">Creates sections like {form.code || 'CODE'}-1 through {form.code || 'CODE'}-{form.endSection || 'N'}.</p>
                  </>
                )}
                {form.sectionMode === 'single' && (
                  <p className="text-xs text-primary-500 -mt-1">Creates one default section named {form.code || 'CODE'}.</p>
                )}
              </>}
              {tab === 'courses' && <>
                <div><label className="text-sm text-primary-600 font-medium mb-1 block">Code *</label><input value={form.code || ''} onChange={e => setForm({...form, code: e.target.value})} className={ic} required /></div>
                <div><label className="text-sm text-primary-600 font-medium mb-1 block">Department *</label>
                  <select value={form.department || ''} onChange={e => setForm({...form, department: e.target.value})} className={ic} required>
                    <option value="">Select</option>{depts.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
                </div>
                <div><label className="text-sm text-primary-600 font-medium mb-1 block">Semester</label>
                  <select value={form.semester || ''} onChange={e => setForm({...form, semester: e.target.value})} className={ic}>
                    <option value="">Select</option>{[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-sm">{editing ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal isOpen={delModal.open} onClose={() => setDelModal({open:false,id:null,type:''})} onConfirm={handleDelete}
        title={`Delete ${tab.slice(0,-1)}`} message="This action cannot be undone." confirmText="Delete" />
    </div>
  );
};

export default ManageDepartments;
