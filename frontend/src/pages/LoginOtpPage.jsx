import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useDispatch, useSelector } from "react-redux"
import { verifyLoginOtp, clearLoginChallenge, logoutUser } from "../store/slices/authSlice"
import toast from "react-hot-toast"
import { HiOutlineLockClosed, HiOutlineArrowLeft } from "react-icons/hi"

const LoginOtpPage = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { isLoading, error, loginChallengeToken, pendingLoginUser } = useSelector((s) => s.auth)
  const [otp, setOtp] = useState("")

  useEffect(() => {
    if (!loginChallengeToken || !pendingLoginUser) {
      navigate("/login", { replace: true })
    }
  }, [loginChallengeToken, pendingLoginUser, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!loginChallengeToken) return
    const result = await dispatch(verifyLoginOtp({ challengeToken: loginChallengeToken, otp }))
    if (verifyLoginOtp.fulfilled.match(result)) {
      toast.success("Login successful!")
      dispatch(clearLoginChallenge())
      navigate(`/${result.payload.role}/dashboard`, { replace: true })
    } else {
      toast.error(result.payload || "OTP verification failed")
    }
  }

  const handleBack = async () => {
    dispatch(clearLoginChallenge())
    dispatch(logoutUser())
    navigate("/login", { replace: true })
  }

  return (
    <div className="animate-fade-in text-dark-900">
      <button
        type="button"
        onClick={handleBack}
        className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 mb-6"
      >
        <HiOutlineArrowLeft className="w-4 h-4" />
        Back to login
      </button>

      <h2 className="text-2xl font-bold text-dark-900 mb-2 font-serif-academic">
        Enter OTP
      </h2>
      <p className="text-dark-600 mb-6 text-sm">
        We sent a one-time code to {pendingLoginUser?.email || "your email"}.
      </p>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-danger-500/10 border border-danger-500/20 text-danger-600 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-dark-700 mb-2">
            OTP
          </label>
          <div className="relative">
            <HiOutlineLockClosed className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-dark-300 rounded-xl text-dark-900 placeholder-dark-400 focus:border-primary-600 focus:ring-1 focus:ring-primary-600 outline-none transition-all tracking-[0.35em]"
              placeholder="123456"
              inputMode="numeric"
              maxLength={6}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-primary-600/10"
        >
          {isLoading ? "Verifying..." : "Verify OTP"}
        </button>
      </form>
    </div>
  )
}

export default LoginOtpPage
