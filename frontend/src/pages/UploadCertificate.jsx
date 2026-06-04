// ============================================
// CertiTrack - Upload Certificate Page
// ============================================
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useDropzone } from 'react-dropzone';
import { uploadCertificate } from '../store/slices/certificateSlice';
import api from '../services/api';
import toast from 'react-hot-toast';
import { HiOutlineUpload, HiOutlineDocumentText, HiOutlineX, HiOutlinePhotograph } from 'react-icons/hi';
import { formatSectionName } from '../utils/sectionDisplay';

const CERT_TYPES = ['Academic', 'Sports', 'Cultural', 'Technical', 'Workshop', 'Seminar', 'Internship', 'Online Course', 'Competition', 'Other'];
const PROOF_TYPES = [
  { value: 'qr_attached', label: 'QR attached in the certificate' },
  { value: 'link', label: 'Link' },
  { value: 'no_online_proof', label: 'No online proof' },
];

const UploadCertificate = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const [departments, setDepartments] = useState([]);
  const [sections, setSections] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [ackFile, setAckFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    studentName: user?.name || '', usn: user?.usn || '',
    department: user?.department?._id || '', section: user?.section?._id || '',
    semester: user?.semester || '', certificateName: '',
    certificateType: '', issueDate: '', proofOfCertificateType: '', proofOfCertificateLink: '', issuedBy: '', description: '',
  });

  useEffect(() => {
    api.get('/departments?active=true').then(r => setDepartments(r.data.data.departments)).catch(() => {});
  }, []);

  useEffect(() => {
    if (form.department) {
      api.get(`/sections?department=${form.department}&active=true`).then(r => setSections(r.data.data.sections)).catch(() => {});
    }
  }, [form.department]);

  const onDrop = useCallback((accepted) => {
    if (accepted[0]) {
      setFile(accepted[0]);
      if (accepted[0].type.startsWith('image/')) {
        setPreview(URL.createObjectURL(accepted[0]));
      } else {
        setPreview(null);
      }
    }
  }, []);

  const onAckDrop = useCallback((accepted) => {
    if (accepted[0]) {
      setAckFile(accepted[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] },
    maxSize: 10 * 1024 * 1024, maxFiles: 1,
    onDropRejected: () => toast.error('Invalid file. Max 10MB, PDF/JPG/PNG only'),
  });

  const { getRootProps: getAckRootProps, getInputProps: getAckInputProps, isDragActive: isAckDragActive } = useDropzone({
    onDrop: onAckDrop,
    accept: { 'application/pdf': ['.pdf'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] },
    maxSize: 10 * 1024 * 1024,
    maxFiles: 1,
    onDropRejected: () => toast.error('Invalid acknowledgement file. Max 10MB, PDF/JPG/PNG only'),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please upload a certificate file');
    if (!form.proofOfCertificateType) return toast.error('Please select proof of certificate');
    if (form.proofOfCertificateType === 'link' && !form.proofOfCertificateLink.trim()) {
      return toast.error('Please paste the proof link');
    }
    setSubmitting(true);
    const formData = new FormData();
    Object.entries(form).forEach(([k, v]) => { if (v) formData.append(k, v); });
    formData.append('certificateFile', file);
    if (ackFile) formData.append('acknowledgementFile', ackFile);

    const result = await dispatch(uploadCertificate(formData));
    setSubmitting(false);
    if (uploadCertificate.fulfilled.match(result)) {
      toast.success('Certificate uploaded successfully!');
      navigate('/student/certificates');
    } else {
      toast.error(result.payload || 'Upload failed');
    }
  };

  const inputClass = 'w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-primary-900 placeholder-primary-400 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-all text-sm';
  const labelClass = 'block text-sm font-medium text-primary-600 mb-1.5';

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold text-primary-900 mb-2">Upload Certificate</h1>
      <p className="text-primary-600 mb-8 font-medium">Fill in the details and upload your certificate file</p>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* File Upload */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">Certificate File</h3>
          {!file ? (
            <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all ${isDragActive ? 'border-primary-500 bg-blue-50' : 'border-gray-300 hover:border-primary-500/50'}`}>
              <input {...getInputProps()} />
              <HiOutlineUpload className="w-12 h-12 mx-auto text-primary-400 mb-4" />
              <p className="text-primary-900 font-semibold">Drag & drop your certificate here</p>
              <p className="text-primary-600 text-sm mt-2">or click to browse • PDF, JPG, PNG (Max 10MB)</p>
            </div>
          ) : (
            <div className="flex items-center gap-4 p-4 rounded-xl bg-blue-50 border border-blue-100 shadow-sm">
              {preview ? (
                <img src={preview} alt="Preview" className="w-16 h-16 object-cover rounded-lg" />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-primary-100 flex items-center justify-center">
                  <HiOutlineDocumentText className="w-8 h-8 text-primary-600" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-primary-900 truncate">{file.name}</p>
                <p className="text-xs text-primary-600">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button type="button" onClick={() => { setFile(null); setPreview(null); }} className="p-2 rounded-lg text-primary-600 hover:text-danger-600 hover:bg-danger-50 transition-colors">
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">Acknowledgement of Fee Paid</h3>
          <p className="text-sm text-primary-500 mb-4">Optional file upload for fee payment acknowledgement.</p>
          {!ackFile ? (
            <div {...getAckRootProps()} className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${isAckDragActive ? 'border-primary-500 bg-blue-50' : 'border-gray-300 hover:border-primary-500/50'}`}>
              <input {...getAckInputProps()} />
              <HiOutlinePhotograph className="w-10 h-10 mx-auto text-primary-400 mb-3" />
              <p className="text-primary-900 font-semibold">Drag & drop acknowledgement file here</p>
              <p className="text-primary-600 text-sm mt-2">or click to browse • PDF, JPG, PNG (Max 10MB)</p>
            </div>
          ) : (
            <div className="flex items-center gap-4 p-4 rounded-xl bg-blue-50 border border-blue-100 shadow-sm">
              <div className="w-16 h-16 rounded-lg bg-primary-100 flex items-center justify-center">
                <HiOutlineDocumentText className="w-8 h-8 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-primary-900 truncate">{ackFile.name}</p>
                <p className="text-xs text-primary-600">{(ackFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button type="button" onClick={() => setAckFile(null)} className="p-2 rounded-lg text-primary-600 hover:text-danger-600 hover:bg-danger-50 transition-colors">
                <HiOutlineX className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Certificate Details */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-6">Certificate Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div><label className={labelClass}>Student Name *</label><input type="text" value={form.studentName} onChange={e => setForm({...form, studentName: e.target.value})} className={inputClass} required /></div>
            <div><label className={labelClass}>USN *</label><input type="text" value={form.usn} onChange={e => setForm({...form, usn: e.target.value})} className={inputClass} required /></div>
            <div><label className={labelClass}>Department *</label>
              <select value={form.department} onChange={e => setForm({...form, department: e.target.value})} className={inputClass} required>
                <option value="">Select Department</option>
                {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
            <div><label className={labelClass}>Section</label>
              <select value={form.section} onChange={e => setForm({...form, section: e.target.value})} className={inputClass}>
                <option value="">Select Section</option>
                {sections.map(s => <option key={s._id} value={s._id}>{formatSectionName(s)}</option>)}
              </select>
            </div>
            <div><label className={labelClass}>Semester *</label>
              <select value={form.semester} onChange={e => setForm({...form, semester: e.target.value})} className={inputClass} required>
                <option value="">Select</option>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div><label className={labelClass}>Certificate Name *</label><input type="text" value={form.certificateName} onChange={e => setForm({...form, certificateName: e.target.value})} className={inputClass} required /></div>
            <div><label className={labelClass}>Certificate Type *</label>
              <select value={form.certificateType} onChange={e => setForm({...form, certificateType: e.target.value})} className={inputClass} required>
                <option value="">Select Type</option>
                {CERT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div><label className={labelClass}>Proof of Certificate *</label>
              <select value={form.proofOfCertificateType} onChange={e => setForm({...form, proofOfCertificateType: e.target.value, proofOfCertificateLink: e.target.value === 'link' ? form.proofOfCertificateLink : ''})} className={inputClass} required>
                <option value="">Select Proof Type</option>
                {PROOF_TYPES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            {form.proofOfCertificateType === 'link' && (
              <div className="md:col-span-2">
                <label className={labelClass}>Proof Link *</label>
                <input
                  type="url"
                  value={form.proofOfCertificateLink}
                  onChange={e => setForm({...form, proofOfCertificateLink: e.target.value})}
                  className={inputClass}
                  placeholder="Paste the verification link"
                  required
                />
              </div>
            )}
            <div><label className={labelClass}>Issue Date *</label><input type="date" value={form.issueDate} onChange={e => setForm({...form, issueDate: e.target.value})} className={inputClass} required /></div>
            <div><label className={labelClass}>Issued By *</label><input type="text" value={form.issuedBy} onChange={e => setForm({...form, issuedBy: e.target.value})} className={inputClass} placeholder="Organization name" required /></div>
          </div>
          <div className="mt-5">
            <label className={labelClass}>Description</label>
            <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} className={inputClass} placeholder="Brief description of the certificate..." maxLength={1000} />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
          <button type="submit" disabled={submitting} className="px-8 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-semibold transition-all disabled:opacity-50 shadow-md">
            {submitting ? 'Uploading...' : 'Upload Certificate'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UploadCertificate;
