// ============================================
// CertiTrack - Certificate Details Page
// ============================================
import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useSelector } from "react-redux"
import api from "../services/api"
import StatusBadge from "../components/StatusBadge"
import { CardSkeleton } from "../components/Skeletons"
import ModalShell from "../components/ModalShell"
import toast from "react-hot-toast"
import { format } from "date-fns"
import {
  HiOutlineArrowLeft,
  HiOutlineDownload,
  HiOutlineDocumentText,
  HiOutlineCalendar,
  HiOutlineAcademicCap,
  HiOutlineUser,
  HiOutlinePhotograph,
  HiOutlineCheckCircle,
  HiOutlineXCircle,
} from "react-icons/hi"

const CertificateDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useSelector((s) => s.auth)
  const [cert, setCert] = useState(null)
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [reviewModal, setReviewModal] = useState({ open: false, action: null })
  const [reviewNote, setReviewNote] = useState('')
  const [reviewing, setReviewing] = useState(false)
  const canReview = ['faculty', 'admin'].includes(user?.role)
  const canVerify = canReview

  useEffect(() => {
    api
      .get(`/certificates/${id}`)
      .then((r) => setCert(r.data.data.certificate))
      .catch(() => toast.error("Certificate not found"))
      .finally(() => setLoading(false))
  }, [id])

  if (loading)
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    )
  if (!cert)
    return (
      <div className="text-center py-20 text-primary-400">
        Certificate not found
      </div>
    )

  const details = [
    { label: "Student Name", value: cert.studentName, icon: HiOutlineUser },
    { label: "USN", value: cert.usn, icon: HiOutlineAcademicCap },
    { label: "Department", value: cert.department?.name },
    { label: "Section", value: cert.section?.name || "-" },
    { label: "Semester", value: cert.semester },
    { label: "Certificate Name", value: cert.certificateName },
    { label: "Certificate Type", value: cert.certificateType },
    {
      label: "Proof of Certificate",
      value:
        cert.proofOfCertificateType === "qr_attached"
          ? "QR attached in the certificate"
          : cert.proofOfCertificateType === "link"
            ? "Link"
            : "No online proof",
    },
    { label: "Issued By", value: cert.issuedBy },
    {
      label: "Issue Date",
      value: format(new Date(cert.issueDate), "MMMM dd, yyyy"),
      icon: HiOutlineCalendar,
    },
    {
      label: "Uploaded",
      value: format(new Date(cert.createdAt), "MMMM dd, yyyy HH:mm"),
    },
    { label: "File Type", value: cert.fileType?.toUpperCase() },
    {
      label: "File Size",
      value: cert.fileSize
        ? `${(cert.fileSize / 1024 / 1024).toFixed(2)} MB`
        : "N/A",
    },
  ]

  const hasAcknowledgement = Boolean(cert.acknowledgementFileUrl)

  const handleVerify = async () => {
    try {
      setVerifying(true)
      const { data } = await api.post(`/certificates/${id}/verify`)
      setCert(data.data.certificate)
      toast.success('Verification completed')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Verification failed')
    } finally {
      setVerifying(false)
    }
  }

  const closeReviewModal = (force = false) => {
    if (reviewing && !force) return
    setReviewModal({ open: false, action: null })
    setReviewNote('')
  }

  const handleReview = async () => {
    if (!reviewModal.action) return

    try {
      setReviewing(true)
      const { data } = await api.patch(`/certificates/${id}/status`, {
        status: reviewModal.action,
        reviewNote: reviewNote.trim(),
      })
      setCert(data.data.certificate)
      toast.success(`Certificate ${reviewModal.action}`)
      closeReviewModal(true)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Review update failed')
    } finally {
      setReviewing(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-primary-600 hover:text-primary-800 mb-6 text-sm transition-colors"
      >
        <HiOutlineArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center flex-shrink-0">
              <HiOutlineDocumentText className="w-7 h-7 text-primary-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-primary-900">
                {cert.certificateName}
              </h1>
              <p className="text-sm text-primary-600 mt-1">
                {cert.certificateType}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={cert.status} />
                {cert.verificationStatus && cert.verificationStatus !== 'pending' && (
                  <StatusBadge status={cert.verificationStatus} />
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:items-end">
            <a
              href={cert.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-md"
            >
              <HiOutlineDownload className="w-5 h-5" /> Download
            </a>
            {canReview && cert.status === 'pending' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setReviewModal({ open: true, action: 'approved' })}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-success-600 text-white hover:bg-success-500 transition-colors"
                >
                  <HiOutlineCheckCircle className="w-5 h-5" />
                  Approve
                </button>
                <button
                  onClick={() => setReviewModal({ open: true, action: 'rejected' })}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-danger-600 text-white hover:bg-danger-500 transition-colors"
                >
                  <HiOutlineXCircle className="w-5 h-5" />
                  Reject
                </button>
              </div>
            )}
            {canVerify && (
              <button
                onClick={handleVerify}
                disabled={verifying}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium border border-success-200 bg-success-50 text-success-700 hover:bg-success-100 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                <HiOutlineCheckCircle className="w-5 h-5" />
                {verifying ? 'Verifying...' : 'Verify'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Details grid */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6 shadow-sm">
        <h3 className="text-lg font-semibold text-primary-900 mb-6">
          Certificate Details
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-5 gap-x-8">
          {details.map((d) => (
            <div key={d.label} className="flex flex-col">
              <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
                {d.label}
              </span>
              <span className="text-sm text-primary-900 font-medium mt-1">
                {d.value}
              </span>
            </div>
          ))}
        </div>
        {cert.description && (
          <div className="mt-6 pt-6 border-t border-gray-100">
            <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
              Description
            </span>
            <p className="text-sm text-gray-700 mt-2 leading-relaxed">
              {cert.description}
            </p>
          </div>
        )}
        {cert.proofOfCertificateType === "link" && cert.proofOfCertificateLink && (
          <div className="mt-6 pt-6 border-t border-gray-100">
            <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
              Proof Link
            </span>
            <div className="mt-2">
              <a
                href={cert.proofOfCertificateLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary-600 hover:text-primary-800 font-medium break-all"
              >
                {cert.proofOfCertificateLink}
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Review info */}
      {cert.reviewedBy && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">
            Review Information
          </h3>
          <div className="space-y-3">
            <div>
              <span className="text-xs text-primary-600">Reviewed By:</span>
              <p className="text-sm text-primary-900 font-medium">
                {cert.reviewedBy.name}
              </p>
            </div>
            {cert.reviewedAt && (
              <div>
                <span className="text-xs text-primary-600">Reviewed At:</span>
                <p className="text-sm text-primary-900">
                  {format(new Date(cert.reviewedAt), "MMMM dd, yyyy HH:mm")}
                </p>
              </div>
            )}
            {cert.reviewNote && (
              <div>
                <span className="text-xs text-primary-600">Note:</span>
                <p className="text-sm text-gray-700 mt-1">{cert.reviewNote}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {canVerify && cert.verificationStatus && cert.verificationStatus !== 'pending' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6 shadow-sm">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">
            Verification Result
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
                Status
              </span>
              <div className="mt-1">
                <StatusBadge status={cert.verificationStatus} />
              </div>
            </div>
            <div>
              <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
                Matching Score
              </span>
              <p className="text-sm text-primary-900 font-medium mt-1">
                {typeof cert.verificationScore === 'number' ? `${cert.verificationScore}%` : 'N/A'}
              </p>
            </div>
            <div>
              <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
                Matched Fields
              </span>
              <p className="text-sm text-primary-900 font-medium mt-1">
                {cert.matchedFields?.length ? cert.matchedFields.join(', ') : 'None'}
              </p>
            </div>
            <div>
              <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
                Mismatched Fields
              </span>
              <p className="text-sm text-primary-900 font-medium mt-1">
                {cert.mismatchedFields?.length ? cert.mismatchedFields.join(', ') : 'None'}
              </p>
            </div>
          </div>
          {cert.verificationSummary && (
            <div className="mt-5 pt-5 border-t border-gray-100">
              <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
                Summary
              </span>
              <p className="text-sm text-gray-700 mt-2">{cert.verificationSummary}</p>
            </div>
          )}
          {cert.verificationNotes && (
            <div className="mt-5 pt-5 border-t border-gray-100">
              <span className="text-xs text-primary-600 font-medium uppercase tracking-wider">
                Notes
              </span>
              <p className="text-sm text-gray-700 mt-2">{cert.verificationNotes}</p>
            </div>
          )}
        </div>
      )}

      {/* File preview */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-primary-900 mb-4">
          File Preview
        </h3>
        {cert.fileType === "pdf" ? (
          <iframe
            src={cert.fileUrl}
            className="w-full h-[600px] rounded-xl border border-gray-200"
            title="Certificate PDF"
          />
        ) : ["jpg", "jpeg", "png"].includes(cert.fileType) ? (
          <img
            src={cert.fileUrl}
            alt={cert.certificateName}
            className="max-w-full rounded-xl border border-gray-200"
          />
        ) : (
          <p className="text-primary-600 text-center py-10">
            Preview not available. Please download the file.
          </p>
        )}
      </div>

      {hasAcknowledgement && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm mt-6">
          <h3 className="text-lg font-semibold text-primary-900 mb-4">
            Acknowledgement of Fee Paid
          </h3>
          <a
            href={cert.acknowledgementFileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-amber-800 hover:bg-amber-100 hover:border-amber-300 transition-colors"
            title="Open fee acknowledgement"
          >
            <div className="w-12 h-12 rounded-xl bg-white/70 flex items-center justify-center border border-amber-200">
              <HiOutlinePhotograph className="w-6 h-6 text-amber-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-amber-900">
                Fee acknowledgement
              </p>
              <p className="text-xs text-amber-700">
                Click to view the uploaded fee payment document
              </p>
            </div>
            <HiOutlineDownload className="w-5 h-5 text-amber-700 flex-shrink-0" />
          </a>
        </div>
      )}

      {reviewModal.open && (
        <ModalShell onClose={closeReviewModal}>
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-md max-h-[calc(100vh-2rem)] overflow-y-auto shadow-2xl animate-fade-in border border-gray-200">
            <h3 className="text-lg font-semibold text-primary-900 mb-4">
              {reviewModal.action === 'approved' ? 'Approve' : 'Reject'} Certificate
            </h3>
            <textarea
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              rows={3}
              placeholder="Add a note (optional)..."
              className="w-full px-4 py-3 bg-blue-50/50 border border-gray-200 rounded-xl text-sm text-primary-900 outline-none focus:border-primary-500 mb-4"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={closeReviewModal}
                disabled={reviewing}
                className="px-4 py-2 text-sm rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleReview}
                disabled={reviewing}
                className={`px-4 py-2 text-sm rounded-xl text-white disabled:opacity-60 disabled:cursor-not-allowed ${reviewModal.action === 'approved' ? 'bg-success-600 hover:bg-success-500' : 'bg-danger-600 hover:bg-danger-500'}`}
              >
                {reviewing ? 'Saving...' : reviewModal.action === 'approved' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  )
}

export default CertificateDetails
