// CertiTrack - Profile Page
import { useEffect, useState } from "react"
import { useSelector, useDispatch } from "react-redux"
import { updateProfile } from "../store/slices/authSlice"
import api from "../services/api"
import toast from "react-hot-toast"
import { formatSectionName } from "../utils/sectionDisplay"

const ProfilePage = () => {
  const dispatch = useDispatch()
  const { user } = useSelector((s) => s.auth)
  const isStudent = user?.role === "student"
  const [sections, setSections] = useState([])
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    usn: user?.usn || "",
    semester: user?.semester || "",
    section: user?.section?._id || "",
  })
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [saving, setSaving] = useState(false)
  const [changingPw, setChangingPw] = useState(false)

  useEffect(() => {
    if (isStudent && user?.department?._id) {
      api
        .get(`/sections?department=${user.department._id}&active=true`)
        .then((r) => setSections(r.data.data.sections))
        .catch(() => {})
    }
  }, [isStudent, user?.department?._id])

  const handleProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    const result = await dispatch(updateProfile(form))
    setSaving(false)
    if (updateProfile.fulfilled.match(result)) toast.success("Profile updated")
    else toast.error("Update failed")
  }

  const handlePassword = async (e) => {
    e.preventDefault()
    if (pwForm.newPassword !== pwForm.confirmPassword)
      return toast.error("Passwords do not match")
    setChangingPw(true)
    try {
      await api.put("/auth/change-password", {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      })
      toast.success("Password changed")
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed")
    }
    setChangingPw(false)
  }

  const ic =
    "w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-primary-900 focus:border-primary-500 outline-none transition-all"

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      <h1 className="text-2xl font-bold text-primary-900">Profile</h1>

      {/* User info card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-2xl font-bold">
            {user?.name?.charAt(0)}
          </div>
          <div>
            <h2 className="text-lg font-bold text-primary-900">{user?.name}</h2>
            <p className="text-sm text-primary-600">{user?.email}</p>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-100 text-primary-600 capitalize">
              {user?.role}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm pt-4 border-t border-gray-100">
          <div>
            <span className="text-primary-500 text-xs">Department</span>
            <p className="font-semibold text-primary-900 mt-1">
              {user?.department?.name || "—"}
            </p>
          </div>
          <div>
            <span className="text-primary-500 text-xs">Section</span>
            <p className="font-semibold text-primary-900 mt-1">
              {user?.section?.name || "-"}
            </p>
          </div>
          {user?.usn && (
            <div>
              <span className="text-primary-500 text-xs">USN</span>
              <p className="font-semibold text-primary-900 mt-1">{user.usn}</p>
            </div>
          )}
          {user?.semester && (
            <div>
              <span className="text-primary-500 text-xs">Semester</span>
              <p className="font-semibold text-primary-900 mt-1">
                {user.semester}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Edit profile */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-primary-900 mb-4">
          Edit Profile
        </h3>
        <form onSubmit={handleProfile} className="space-y-4">
          <div>
            <label className="text-sm text-primary-600 font-medium mb-1.5 block">
              Name
            </label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={ic}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className={isStudent ? "" : "col-span-2"}>
              <label className="text-sm text-primary-600 font-medium mb-1.5 block">
                Phone
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={ic}
              />
            </div>
            {isStudent && (
              <div>
                <label className="text-sm text-primary-600 font-medium mb-1.5 block">
                  USN
                </label>
                <input
                  value={form.usn}
                  onChange={(e) => setForm({ ...form, usn: e.target.value })}
                  className={ic}
                />
              </div>
            )}
          </div>
          {isStudent && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-primary-600 font-medium mb-1.5 block">
                  Section
                </label>
                <select
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  className={ic}
                >
                  <option value="">Select</option>
                  {sections.map((s) => (
                    <option key={s._id} value={s._id}>
                      {formatSectionName(s)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm text-primary-600 font-medium mb-1.5 block">
                  Semester
                </label>
                <select
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                  className={ic}
                >
                  <option value="">Select</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>

      {/* Change password */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-primary-900 mb-4">
          Change Password
        </h3>
        <form onSubmit={handlePassword} className="space-y-4">
          <div>
            <label className="text-sm text-primary-600 font-medium mb-1.5 block">
              Current Password
            </label>
            <input
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, currentPassword: e.target.value })
              }
              className={ic}
              required
            />
          </div>
          <div>
            <label className="text-sm text-primary-600 font-medium mb-1.5 block">
              New Password
            </label>
            <input
              type="password"
              value={pwForm.newPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, newPassword: e.target.value })
              }
              className={ic}
              required
              minLength={6}
            />
          </div>
          <div>
            <label className="text-sm text-primary-600 font-medium mb-1.5 block">
              Confirm Password
            </label>
            <input
              type="password"
              value={pwForm.confirmPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, confirmPassword: e.target.value })
              }
              className={ic}
              required
            />
          </div>
          <button
            type="submit"
            disabled={changingPw}
            className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
          >
            {changingPw ? "Changing..." : "Change Password"}
          </button>
        </form>
      </div>
    </div>
  )
}

export default ProfilePage
