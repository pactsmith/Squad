import { useEffect } from 'react';

/**
 * WhatsApp-style Delete Message Modal
 * Offers:
 * 1. "Delete for me" (Message is removed ONLY for this user; remains visible for all other participants)
 * 2. "Delete for everyone" (Only shown if user sent the message or is an admin/owner; removes for all participants)
 * 3. "Cancel"
 * Automatically closes immediately upon any action.
 */
export default function DeleteMessageModal({
  isOpen,
  message,
  currentUser,
  isAdminOrOwner = false,
  onDeleteForMe,
  onDeleteForEveryone,
  onClose
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !message) return null;

  const currentUid = currentUser?.id || currentUser?.dbId || 'user';
  const isSender = Boolean(
    message.isSelf ||
    (currentUid && (message.senderId === currentUid || message.sender_id === currentUid)) ||
    (currentUser?.name && message.sender === currentUser.name)
  );
  const canDeleteForEveryone = isSender || isAdminOrOwner;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-surface-container-high/80 space-y-4 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Icon & Title */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-[22px]">delete</span>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
              Delete message?
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 leading-relaxed">
              {canDeleteForEveryone
                ? 'You can delete this message for everyone or delete it just from your own chat view.'
                : 'You can delete this message from your own chat view. Other participants will still be able to see it.'}
            </p>
          </div>
        </div>

        {/* Message snippet preview */}
        <div className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container/70 text-xs text-on-surface-variant line-clamp-2 italic">
          "{message.text || 'Message'}"
        </div>

        {/* Action Buttons: Vertical WhatsApp style */}
        <div className="pt-2 border-t border-surface-container flex flex-col gap-2">
          {canDeleteForEveryone && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onDeleteForEveryone(message);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-label-md text-sm font-semibold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
              <span>Delete for everyone</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onDeleteForMe(message);
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">person_remove</span>
            <span>Delete for me</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 px-4 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label-md text-sm font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

