import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useDispatch, useSelector } from "react-redux"
import {
  loginUser,
  logoutUser,
  clearError,
} from "../store/slices/authSlice"
import toast from "react-hot-toast"
import {
  HiOutlineAcademicCap,
  HiOutlineMail,
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineUserGroup,
  HiOutlineShieldCheck,
} from "react-icons/hi"

const LoginPage = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { isLoading, error } = useSelector((s) => s.auth)
  const [showPw, setShowPw] = useState(false)
  const [role, setRole] = useState("student") // 'student', 'faculty', 'admin'
  const [form, setForm] = useState({ email: "", password: "" })

  const handleRoleChange = (newRole) => {
    setRole(newRole)
    dispatch(clearError())
    // Auto fill for easy testing
    // if (newRole === "admin") {
    //   setForm({ email: "admin@certitrack.com", password: "Admin@123456" })
    // } else if (newRole === "faculty") {
    //   setForm({ email: "faculty@certitrack.com", password: "Faculty@123" })
    // } else {
    //   setForm({ email: "", password: "" })
    // }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    dispatch(clearError())
    const result = await dispatch(loginUser(form))
    if (loginUser.fulfilled.match(result)) {
      const loggedInUser = result.payload.user
      if (loggedInUser.role !== role) {
        toast.error(`Access denied. Authorized only for ${role}s.`)
        dispatch(logoutUser())
      } else if (loggedInUser.role !== "student") {
        toast.success("Login successful!")
        navigate(`/${loggedInUser.role}/dashboard`, { replace: true })
      } else {
        navigate("/login/otp")
        toast.success("OTP sent to your email")
      }
    } else {
      toast.error(result.payload || "Login failed")
    }
  }

  return (
    <div className="animate-fade-in text-dark-900">
      <div className="lg:hidden flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center">
          <HiOutlineAcademicCap className="w-6 h-6 text-white" />
        </div>
        <span className="text-xl font-bold text-dark-900">CertiTrack</span>
      </div>

      <h2 className="text-2xl font-bold text-dark-900 mb-2 font-serif-academic">
        Welcome back
      </h2>
      <p className="text-dark-600 mb-6 text-sm">
        Sign in to your account to continue
      </p>

      {/* Role Selection Tabs */}
      <div className="grid grid-cols-3 gap-2 p-1.5 bg-dark-100 border border-dark-200/60 rounded-2xl mb-8 relative">
        {[
          { id: "student", label: "Student", icon: HiOutlineAcademicCap },
          { id: "faculty", label: "Faculty", icon: HiOutlineUserGroup },
          { id: "admin", label: "Admin", icon: HiOutlineShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon
          const isActive = role === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleRoleChange(tab.id)}
              className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-3 rounded-xl font-semibold text-xs sm:text-sm transition-all duration-300 relative z-10 ${
                isActive
                  ? "bg-gradient-to-r from-primary-600 to-primary-700 text-white shadow-lg shadow-primary-600/15"
                  : "text-dark-600 hover:text-dark-900 hover:bg-dark-200/40"
              }`}
            >
              <Icon
                className={`w-4 h-4 sm:w-5 sm:h-5 ${isActive ? "text-white" : "text-dark-500"}`}
              />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-danger-500/10 border border-danger-500/20 text-danger-600 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-dark-700 mb-2">
            Email
          </label>
          <div className="relative">
            <HiOutlineMail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full pl-12 pr-4 py-3 bg-white border border-dark-300 rounded-xl text-dark-900 placeholder-dark-400 focus:border-primary-600 focus:ring-1 focus:ring-primary-600 outline-none transition-all"
              placeholder="you@example.com"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-dark-700 mb-2">
            Password
          </label>
          <div className="relative">
            <HiOutlineLockClosed className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
            <input
              type={showPw ? "text" : "password"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full pl-12 pr-12 py-3 bg-white border border-dark-300 rounded-xl text-dark-900 placeholder-dark-400 focus:border-primary-600 focus:ring-1 focus:ring-primary-600 outline-none transition-all"
              placeholder="••••••••"
              required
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

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-primary-600/10"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Signing in...
            </span>
          ) : (
            "Sign In"
          )}
        </button>
      </form>

      <p className="text-center text-dark-600 text-sm mt-8">
        Don't have an account?{" "}
        <Link
          to="/register"
          className="text-primary-600 hover:text-primary-700 font-medium"
        >
          Create one
        </Link>
      </p>
    </div>
  )
}

export default LoginPage
