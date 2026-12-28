import { useEffect, useId } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  const titleId = useId();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-900/45 p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={`
          broadsheet-card relative w-full ${sizes[size]}
          animate-scaleIn overflow-hidden shadow-ink
        `}
      >
        {title && (
          <div className="double-rule-bottom flex items-center justify-between gap-4 px-6 py-4">
            <h2 id={titleId} className="font-display text-xl font-bold text-ink-900">
              {title}
            </h2>
            <button
              onClick={onClose}
              type="button"
              aria-label="Close dialog"
              className="border border-ink-900 p-1.5 text-ink-900 transition-colors hover:bg-paper-200"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="px-6 py-5 max-h-[70vh] overflow-y-auto scrollbar-thin">
          {children}
        </div>
      </div>
    </div>
  );
}
