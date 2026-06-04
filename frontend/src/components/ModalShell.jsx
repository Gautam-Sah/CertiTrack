import { createPortal } from 'react-dom';

const ModalShell = ({ children, onClose, align = 'center' }) => {
  if (typeof document === 'undefined') return null;

  const alignment = align === 'start' ? 'items-start sm:items-center' : 'items-center';

  return createPortal(
    <div className={`fixed inset-0 z-[1000] flex ${alignment} justify-center overflow-y-auto p-4`}>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      {children}
    </div>,
    document.body
  );
};

export default ModalShell;
