// ============================================
// CertiTrack - Certificates Listing Page
// ============================================
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { fetchCertificates, deleteCertificate, updateCertificateStatus } from '../store/slices/certificateSlice';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import ModalShell from '../components/ModalShell';
import { ListSkeleton } from '../components/Skeletons';
import api from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { HiOutlineSearch, HiOutlineFilter, HiOutlineTrash, HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineEye, HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlineX } from 'react-icons/hi';

const CertificatesPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const { items, pagination, isLoading } = useSelector((s) => s.certificates);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState({ department: '', certificateType: '', status: '', semester: '' });
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null });
  const [reviewModal, setReviewModal] = useState({ open: false, id: null, action: null });
  const [reviewNote, setReviewNote] = useState('');

  useEffect(() => {
    api.get('/departments?active=true').then(r => setDepartments(r.data.data.departments)).catch(() => {});
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch certificates
  useEffect(() => {
    const params = { page, limit: 10 };
    if (debouncedSearch) params.search = debouncedSearch;
    Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
    dispatch(fetchCertificates(params));
  }, [dispatch, page, debouncedSearch, filters]);

  const handleDelete = async () => {
    const result = await dispatch(deleteCertificate(deleteModal.id));
    setDeleteModal({ open: false, id: null });
    if (deleteCertificate.fulfilled.match(result)) toast.success('Deleted');
    else toast.error('Delete failed');
  };

  const handleReview = async () => {
    const result = await dispatch(updateCertificateStatus({ id: reviewModal.id, status: reviewModal.action, reviewNote }));
    setReviewModal({ open: false, id: null, action: null });
    setReviewNote('');
    if (updateCertificateStatus.fulfilled.match(result)) toast.success(`Certificate ${reviewModal.action}`);
    else toast.error('Update failed');
  };

  const clearFilters = () => { setFilters({ department: '', certificateType: '', status: '', semester: '' }); setSearch(''); setPage(1); };
  const hasActiveFilters = Object.values(filters).some(Boolean) || search;
  const canReview = ['faculty', 'admin'].includes(user?.role);
  const canDelete = ['student', 'admin'].includes(user?.role);

  const selectClass = 'px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-primary-900 focus:border-primary-500 outline-none';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-primary-900">Certificates</h1>
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-600" />
            <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search certificates..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-primary-900 focus:border-primary-500 outline-none" />
          </div>
          <button onClick={() => setShowFilters(!showFilters)} className={`p-2.5 rounded-xl border transition-colors ${showFilters ? 'border-primary-500 bg-primary-100 text-primary-600' : 'border-gray-200 text-primary-600 hover:bg-gray-50'}`}>
            <HiOutlineFilter className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="bg-white rounded-2xl border border-gray-200 p-4 animate-fade-in shadow-sm">
          <div className="flex flex-wrap gap-3 items-end">
            <select value={filters.department} onChange={e => { setFilters({...filters, department: e.target.value}); setPage(1); }} className={selectClass}>
              <option value="">All Departments</option>
              {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
            <select value={filters.certificateType} onChange={e => { setFilters({...filters, certificateType: e.target.value}); setPage(1); }} className={selectClass}>
              <option value="">All Types</option>
              {['Academic','Sports','Cultural','Technical','Workshop','Seminar','Internship','Online Course','Competition','Other'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={filters.status} onChange={e => { setFilters({...filters, status: e.target.value}); setPage(1); }} className={selectClass}>
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select value={filters.semester} onChange={e => { setFilters({...filters, semester: e.target.value}); setPage(1); }} className={selectClass}>
              <option value="">All Semesters</option>
              {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
            </select>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="flex items-center gap-1 px-3 py-2 text-sm text-danger-500 hover:bg-danger-50 rounded-xl transition-colors">
                <HiOutlineX className="w-4 h-4" /> Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* Certificate list */}
      {isLoading ? <ListSkeleton count={5} /> : items.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-200 shadow-sm">
          <p className="text-primary-600 text-lg">No certificates found</p>
          <p className="text-primary-500 text-sm mt-2">Try adjusting your filters or search query</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((cert) => (
            <div key={cert._id} className="bg-white rounded-2xl border border-gray-200 p-5 hover:border-primary-400 transition-all shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <Link to={`/certificates/${cert._id}`} className="flex items-start gap-4 flex-1 min-w-0 group">
                  <div className="w-14 h-14 rounded-2xl bg-primary-100 flex items-center justify-center flex-shrink-0 group-hover:bg-primary-200 transition-colors">
                    <span className="text-xl font-bold text-primary-600">{cert.certificateName?.[0]}</span>
                  </div>
                  <div className="min-w-0 space-y-3">
                    <div>
                      <h3 className="text-lg sm:text-xl font-semibold text-primary-900 truncate group-hover:text-primary-700 transition-colors">{cert.certificateName}</h3>
                      <p className="text-sm text-primary-600 mt-1">{cert.studentName} • {cert.usn}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-primary-600 border border-blue-100 font-medium">{cert.certificateType}</span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-primary-50 text-primary-600 border border-primary-100 font-medium">{cert.department?.name || 'No department'}</span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-primary-50 text-primary-600 border border-primary-100 font-medium">Sem {cert.semester || '-'}</span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-primary-50 text-primary-600 border border-primary-100 font-medium">{cert.section?.name || cert.sectionName || cert.section || '-'}</span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-primary-50 text-primary-600 border border-primary-100 font-medium">{format(new Date(cert.createdAt), 'MMM dd, yyyy')}</span>
                      {cert.acknowledgementFileUrl && (
                        <a
                          href={cert.acknowledgementFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border border-amber-200 bg-amber-50 text-amber-700 font-medium hover:bg-amber-100 hover:border-amber-300 transition-colors"
                          title="Open fee acknowledgement"
                        >
                          Fee acknowledgement
                        </a>
                      )}
                    </div>
                  </div>
                </Link>
                <div className="flex items-center gap-2 flex-shrink-0 lg:pt-1">
                  <StatusBadge status={cert.status} />
                  {cert.verificationStatus && cert.verificationStatus !== 'pending' && (
                    <StatusBadge status={cert.verificationStatus} />
                  )}
                  <Link to={`/certificates/${cert._id}`} className="p-2 rounded-lg text-primary-600 hover:text-primary-800 hover:bg-primary-50 transition-colors" title="View">
                    <HiOutlineEye className="w-5 h-5" />
                  </Link>
                  {canReview && cert.status === 'pending' && (
                    <>
                      <button onClick={() => setReviewModal({ open: true, id: cert._id, action: 'approved' })} className="p-2 rounded-lg text-primary-600 hover:text-success-600 hover:bg-success-50 transition-colors" title="Approve">
                        <HiOutlineCheckCircle className="w-5 h-5" />
                      </button>
                      <button onClick={() => setReviewModal({ open: true, id: cert._id, action: 'rejected' })} className="p-2 rounded-lg text-primary-600 hover:text-danger-600 hover:bg-danger-50 transition-colors" title="Reject">
                        <HiOutlineXCircle className="w-5 h-5" />
                      </button>
                    </>
                  )}
                  {canDelete && (user?.role === 'admin' || cert.uploadedBy?._id === user?._id) && (
                    <button onClick={() => setDeleteModal({ open: true, id: cert._id })} className="p-2 rounded-lg text-primary-600 hover:text-danger-600 hover:bg-danger-50 transition-colors" title="Delete">
                      <HiOutlineTrash className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-4">
          <p className="text-sm text-primary-600">Showing {items.length} of {pagination.total}</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-lg border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors">
              <HiOutlineChevronLeft className="w-5 h-5 text-primary-600" />
            </button>
            <span className="text-sm text-primary-600 px-3">{page} / {pagination.pages}</span>
            <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="p-2 rounded-lg border border-gray-200 disabled:opacity-30 hover:bg-gray-50 transition-colors">
              <HiOutlineChevronRight className="w-5 h-5 text-primary-600" />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <ConfirmModal isOpen={deleteModal.open} onClose={() => setDeleteModal({ open: false, id: null })} onConfirm={handleDelete}
        title="Delete Certificate" message="Are you sure? This will permanently remove the certificate and its file." confirmText="Delete" type="danger" />

      {reviewModal.open && (
        <ModalShell onClose={() => setReviewModal({ open: false, id: null, action: null })}>
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-md max-h-[calc(100vh-2rem)] overflow-y-auto shadow-2xl animate-fade-in border border-gray-200">
            <h3 className="text-lg font-semibold text-primary-900 mb-4 capitalize">{reviewModal.action === 'approved' ? 'Approve' : 'Reject'} Certificate</h3>
            <textarea value={reviewNote} onChange={e => setReviewNote(e.target.value)} rows={3} placeholder="Add a note (optional)..."
              className="w-full px-4 py-3 bg-blue-50/50 border border-gray-200 rounded-xl text-sm text-primary-900 outline-none focus:border-primary-500 mb-4" />
            <div className="flex justify-end gap-3">
              <button onClick={() => setReviewModal({ open: false, id: null, action: null })} className="px-4 py-2 text-sm rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
              <button onClick={handleReview} className={`px-4 py-2 text-sm rounded-xl text-white ${reviewModal.action === 'approved' ? 'bg-success-600 hover:bg-success-500' : 'bg-danger-600 hover:bg-danger-500'}`}>
                {reviewModal.action === 'approved' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  );
};

export default CertificatesPage;
