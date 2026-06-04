// ============================================
// CertiTrack - Register Page
// ============================================
import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { useDispatch, useSelector } from "react-redux"
import {
  registerUser,
  verifyEmail,
  resendEmailVerification,
  clearError,
} from "../store/slices/authSlice"
import api from "../services/api"
import toast from "react-hot-toast"
import {
  HiOutlineAcademicCap,
  HiOutlineEye,
  HiOutlineEyeOff,
} from "react-icons/hi"
import { formatSectionName, sortSectionsNaturally } from "../utils/sectionDisplay"

const RegisterPage = () => {
  const dispatch = useDispatch()
  const { isLoading, error } = useSelector((s) => s.auth)
  const [showPw, setShowPw] = useState(false)
  const [departments, setDepartments] = useState([])
  const [sections, setSections] = useState([])
  const [verificationStage, setVerificationStage] = useState(false)
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    usn: "",
    department: "",
    section: "",
    semester: "",
    phone: "",
  })
  const [verification, setVerification] = useState({ email: "", otp: "" })

  useEffect(() => {
    api
      .get("/departments?active=true")
      .then((r) => setDepartments(r.data.data.departments))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (form.department) {
      api
        .get(`/sections?department=${form.department}&active=true`)
        .then((r) => setSections(sortSectionsNaturally(r.data.data.sections)))
        .catch(() => {})
    } else {
      setSections([])
    }
  }, [form.department])

  const handleSubmit = async (e) => {
    e.preventDefault()
    dispatch(clearError())
    const result = await dispatch(registerUser(form))
    if (registerUser.fulfilled.match(result)) {
      setVerification({ email: form.email, otp: "" })
      setVerificationStage(true)
      toast.success("Verification code sent to your email")
    } else {
      toast.error(result.payload || "Registration failed")
    }
  }

  const handleVerifyEmail = async (e) => {
    e.preventDefault()
    dispatch(clearError())
    const result = await dispatch(verifyEmail(verification))
    if (verifyEmail.fulfilled.match(result)) {
      toast.success("Email verified successfully. You can now log in.")
      setVerificationStage(false)
      setForm({
        name: "",
        email: "",
        password: "",
        usn: "",
        department: "",
        section: "",
        semester: "",
        phone: "",
      })
      setVerification({ email: "", otp: "" })
    } else {
      toast.error(result.payload || "Email verification failed")
    }
  }

  const handleResend = async () => {
    const result = await dispatch(resendEmailVerification({ email: verification.email }))
    if (resendEmailVerification.fulfilled.match(result)) {
      toast.success("Verification code resent")
    } else {
      toast.error(result.payload || "Failed to resend code")
    }
  }

  const inputClass =
    "w-full px-4 py-3 bg-white border border-dark-300 rounded-xl text-dark-900 placeholder-dark-400 focus:border-primary-600 focus:ring-1 focus:ring-primary-600 outline-none transition-all text-sm"
  const labelClass = "block text-sm font-medium text-dark-700 mb-1.5"

  return (
    <div className="animate-fade-in text-dark-900">
      <div className="lg:hidden flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center">
          <HiOutlineAcademicCap className="w-6 h-6 text-white" />
        </div>
        <span className="text-xl font-bold text-dark-900">CertiTrack</span>
      </div>

      <h2 className="text-2xl font-bold text-dark-900 mb-2 font-serif-academic">
        Create account
      </h2>
      <p className="text-dark-600 mb-6 text-sm">
        Register as a student to get started
      </p>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-danger-500/10 border border-danger-500/20 text-danger-600 text-sm">
          {error}
        </div>
      )}

      {!verificationStage ? (
        <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
              placeholder="John Doe"
              required
            />
          </div>
          <div>
            <label className={labelClass}>USN *</label>
            <input
              type="text"
              value={form.usn}
              onChange={(e) => setForm({ ...form, usn: e.target.value })}
              className={inputClass}
              placeholder="1XX21CS001"
              required
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Email *</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputClass}
            placeholder="you@example.com"
            required
          />
        </div>

        <div>
          <label className={labelClass}>Password *</label>
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={`${inputClass} pr-12`}
              placeholder="Min 6 characters"
              required
              minLength={6}
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-600"
            >
              {showPw ? (
                <HiOutlineEyeOff className="w-5 h-5" />
              ) : (
                <HiOutlineEye className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Department *</label>
            <select
              value={form.department}
              onChange={(e) =>
                setForm({ ...form, department: e.target.value, section: "" })
              }
              className={inputClass}
              required
            >
              <option value="">Select</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Section</label>
            <select
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
              className={inputClass}
            >
              <option value="">Select</option>
              {sections.map((s) => (
                <option key={s._id} value={s._id}>
                  {formatSectionName(s)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Semester</label>
            <select
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
              className={inputClass}
            >
              <option value="">Select</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputClass}
              placeholder="9876543210"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-primary-600/10 mt-2"
        >
          {isLoading ? "Creating account..." : "Create Account"}
        </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyEmail} className="space-y-4">
          <div className="p-4 rounded-xl bg-primary-50 border border-primary-200 text-sm text-primary-700">
            We sent a verification code to <strong>{verification.email}</strong>.
          </div>
          <div>
            <label className={labelClass}>Verification Code *</label>
            <input
              type="text"
              value={verification.otp}
              onChange={(e) => setVerification({ ...verification, otp: e.target.value })}
              className={inputClass}
              placeholder="123456"
              inputMode="numeric"
              maxLength={6}
              required
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleResend}
              className="flex-1 py-3.5 rounded-xl border border-dark-300 text-dark-700 hover:bg-dark-50 font-semibold"
            >
              Resend Code
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-3.5 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-primary-600/10"
            >
              {isLoading ? "Verifying..." : "Verify Email"}
            </button>
          </div>
        </form>
      )}

      <p className="text-center text-dark-600 text-sm mt-6">
        Already have an account?{" "}
        <Link
          to="/login"
          className="text-primary-600 hover:text-primary-700 font-medium"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}

export default RegisterPage
