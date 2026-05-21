// CertiTrack - Loading Screen
import { HiOutlineAcademicCap } from 'react-icons/hi';

const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-white">
    <div className="text-center animate-fade-in">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center mb-4 animate-pulse">
        <HiOutlineAcademicCap className="w-8 h-8 text-white" />
      </div>
      <h2 className="text-xl font-bold text-primary-900">CertiTrack</h2>
      <p className="text-primary-600 text-sm mt-1">Loading...</p>
    </div>
  </div>
);

export default LoadingScreen;
