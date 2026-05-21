// ============================================
// CertiTrack - Landing Page
// ============================================
import { Link } from 'react-router-dom';
import { HiOutlineAcademicCap, HiOutlineArrowRight } from 'react-icons/hi';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-dark-50 text-dark-900 overflow-hidden">
      {/* Navbar */}
      <nav className="relative z-20 flex items-center justify-between px-6 md:px-12 py-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center">
            <HiOutlineAcademicCap className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-dark-900">CertiTrack</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="px-5 py-2.5 text-sm font-medium text-dark-600 hover:text-primary-700 transition-colors">Login</Link>
          <Link to="/register" className="px-5 py-2.5 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-colors">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center text-center px-6 pt-20 pb-32">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-100/50 border border-primary-200 text-primary-700 text-sm mb-8">
          <span className="w-2 h-2 rounded-full bg-primary-600 animate-pulse" />
          Smart Certification Manager
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold leading-tight max-w-4xl text-dark-900">
          Manage Certificates{' '}
          <span className="bg-gradient-to-r from-primary-700 via-accent-600 to-primary-700 bg-clip-text text-transparent">Effortlessly</span>
        </h1>
        <p className="mt-6 text-lg md:text-xl text-dark-600 max-w-2xl leading-relaxed">
          Certificate manager for BMSIT.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 mt-10">
          <Link to="/register" className="group flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white rounded-2xl text-base font-semibold transition-all shadow-lg shadow-primary-600/15">
            Start Uploading
            <HiOutlineArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link to="/login" className="px-8 py-4 border border-dark-300 hover:border-dark-400 text-dark-800 rounded-2xl text-base font-semibold transition-all hover:bg-dark-100/50">
            Faculty Login
          </Link>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
