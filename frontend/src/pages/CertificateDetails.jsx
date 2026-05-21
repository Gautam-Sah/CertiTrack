// ============================================
// CertiTrack - Certificate Details Page
// ============================================
import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useSelector } from "react-redux"
import api from "../services/api"
import StatusBadge from "../components/StatusBadge"
import { CardSkeleton } from "../components/Skeletons"
import toast from "react-hot-toast"
import { format } from "date-fns"
import {
  HiOutlineArrowLeft,
  HiOutlineDownload,
  HiOutlineDocumentText,
  HiOutlineCalendar,
  HiOutlineAcademicCap,
  HiOutlineUser,
} from "react-icons/hi"

const CertificateDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useSelector((s) => s.auth)
  const [cert, setCert] = useState(null)
  const [loading, setLoading] = useState(true)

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
    { label: "Course", value: cert.courseName },
    { label: "Certificate Type", value: cert.certificateType },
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
                {cert.certificateType} • {cert.courseName}
              </p>
              <div className="mt-3">
                <StatusBadge status={cert.status} />
              </div>
            </div>
          </div>
          <a
            href={cert.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-md"
          >
            <HiOutlineDownload className="w-5 h-5" /> Download
          </a>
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
    </div>
  )
}

export default CertificateDetails
