// ============================================
// CertiTrack - Auth Layout
// ============================================
import { Outlet } from 'react-router-dom';
import { HiOutlineAcademicCap } from 'react-icons/hi';

const AuthLayout = () => (
  <div className="min-h-screen flex bg-dark-50 text-dark-900 relative overflow-hidden">
    {/* Background decorations */}
    <div className="absolute top-0 left-0 w-full h-full">
      <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-primary-500/5 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] left-[-5%] w-96 h-96 bg-accent-500/5 rounded-full blur-3xl" />
    </div>

    {/* Left panel - branding */}
    <div className="hidden lg:flex lg:w-1/2 relative z-10 flex-col justify-center items-center p-12">
      <div className="max-w-md text-center">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center mx-auto mb-8 shadow-xl shadow-primary-600/10">
          <HiOutlineAcademicCap className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-4xl font-bold text-dark-900 mb-4">CertiTrack</h1>
        <p className="text-lg text-dark-600 mb-8 font-serif-body">Smart Certification Manager for colleges. Upload, manage, and track student certificates effortlessly.</p>
        <div className="grid grid-cols-3 gap-4">
          {[
            { num: '500+', label: 'Students' },
            { num: '2000+', label: 'Certificates' },
            { num: '50+', label: 'Courses' },
          ].map((s) => (
            <div key={s.label} className="p-4 rounded-xl bg-white border border-dark-200/80 shadow-sm">
              <p className="text-2xl font-bold text-primary-700">{s.num}</p>
              <p className="text-xs text-dark-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Right panel - auth form */}
    <div className="w-full lg:w-1/2 flex items-center justify-center p-6 relative z-10">
      <div className="w-full max-w-md bg-white border border-dark-200/60 rounded-3xl p-8 shadow-xl shadow-dark-200/20">
        <Outlet />
      </div>
    </div>
  </div>
);

export default AuthLayout;
