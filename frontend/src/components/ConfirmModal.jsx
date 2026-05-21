// CertiTrack - Confirmation Modal
import { HiOutlineExclamation, HiOutlineX } from 'react-icons/hi';

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', type = 'danger' }) => {
  if (!isOpen) return null;

  const btnColors = {
    danger: 'bg-danger-500 hover:bg-danger-400',
    warning: 'bg-warning-500 hover:bg-warning-400',
    primary: 'bg-primary-500 hover:bg-primary-400',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in border border-gray-200">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <HiOutlineX className="w-5 h-5" />
        </button>
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-full bg-danger-500/10">
            <HiOutlineExclamation className="w-6 h-6 text-danger-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500 mt-2">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm} className={`px-4 py-2 text-sm rounded-xl text-white ${btnColors[type]} transition-colors`}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
