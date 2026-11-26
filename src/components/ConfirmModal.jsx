import { useEffect } from 'react';

export default function ConfirmModal({
  isOpen,
  title = 'Please Confirm',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDanger = false,
  onConfirm,
  onCancel
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onCancel}
    >
      <div
        className="bg-surface-container-lowest rounded-2xl max-w-sm w-full p-space-lg shadow-2xl border border-surface-container-high space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs ${
              isDanger
                ? 'bg-error-container text-error'
                : 'glass-icon-badge text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">
              {isDanger ? 'warning' : 'help'}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="confirm-modal-title"
              className="font-headline-md text-headline-sm text-on-surface font-semibold"
            >
              {title}
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={async () => {
              onCancel?.();
              await onConfirm?.();
            }}
            className={`px-4 py-1.5 rounded-xl font-label-md text-label-md shadow-xs transition-all focus-visible:ring-2 focus-visible:outline-none cursor-pointer ${
              isDanger
                ? 'bg-error text-on-error hover:bg-error/90 focus-visible:ring-error/40'
                : 'glass-icon-btn-active text-on-primary focus-visible:ring-primary/40'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
