import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidthClass?: string;
  disableClose?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-xl',
  disableClose = false,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !disableClose) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, disableClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#282639]/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !disableClose) {
          onClose();
        }
      }}
    >
      <div
        className={`animate-panel-enter w-full ${maxWidthClass} max-h-[90dvh] overflow-y-auto rounded-sm border border-[#9884B7]/45 bg-[#FCF7FD] text-[#303242] shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#9884B7]/25 px-6 py-4">
          <div>
            <h2
              id="modal-title"
              className="font-editorial text-2xl font-semibold text-[#303242]"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-[#595279]">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={disableClose}
            aria-label="Close modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#9884B7]/35 text-[#303242] transition-colors hover:bg-[#EFE1F4] disabled:opacity-40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}