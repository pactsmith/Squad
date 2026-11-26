import { useEffect } from 'react';

/**
 * Parses and formats any ISO timestamp into the user's correct local timezone.
 * Handles strings with or without 'Z' / timezone offset, preventing the 5.5 hour UTC discrepancy.
 */
function formatDateTime(dateInput) {
  if (!dateInput) return null;
  let dateStr = dateInput;
  if (typeof dateStr === 'string') {
    // If string has no timezone offset ('Z' or '+HH:MM' or '-HH:MM'), append 'Z' so JS treats it as UTC
    if (!dateStr.endsWith('Z') && !/[+-]\d{2}(:\d{2})?$/.test(dateStr)) {
      dateStr = dateStr + 'Z';
    }
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;

  // Format 12-hour local time (e.g., 11:37 PM)
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Format relative day (Today, Yesterday, or short date)
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today - targetDay) / (1000 * 60 * 60 * 24));

  let dateLabel = '';
  if (diffDays === 0) {
    dateLabel = 'Today';
  } else if (diffDays === 1) {
    dateLabel = 'Yesterday';
  } else {
    dateLabel = d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  }

  return { time, dateLabel, full: `${dateLabel}, ${time}`, rawDate: d };
}

/**
 * WhatsApp-style Message Info Modal
 * Displays:
 * 1. Read: Exact local timestamp when recipient viewed/read the message (or "—" if unread)
 * 2. Delivered: Exact local timestamp when delivered to recipient device
 * 3. Sent: Local timestamp when dispatched from this device
 */
export default function MessageInfoModal({ message, currentChat, currentUser, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!message) return null;

  const currentUid = currentUser?.id || currentUser?.dbId || 'user';
  const senderId = message.senderId || message.sender_id || (message.isSelf ? currentUid : null);
  const isSelf = message.isSelf || message.senderId === currentUid || message.sender_id === currentUid || message.sender === currentUser?.name;

  // Sent timestamp (Local Time)
  const sentFormatted = formatDateTime(message.createdAt || message.created_at) || {
    time: message.time || 'Just now',
    dateLabel: 'Today',
    full: `Today, ${message.time || 'Just now'}`
  };

  // Readers and Delivered list (strictly excluding the sender)
  const rawReadBy = Array.isArray(message.readBy) ? message.readBy : Array.isArray(message.read_by) ? message.read_by : [];
  const rawDeliveredTo = Array.isArray(message.deliveredTo) ? message.deliveredTo : Array.isArray(message.delivered_to) ? message.delivered_to : [];

  const readers = rawReadBy.filter(
    (r) => r && (r.user_id !== senderId && r.userId !== senderId) && (r.user_name !== message.sender && r.userName !== message.sender)
  );
  const delivered = rawDeliveredTo.filter(
    (d) => d && (d.user_id !== senderId && d.userId !== senderId) && (d.user_name !== message.sender && d.userName !== message.sender)
  );

  const isRead = readers.length > 0;
  const isDelivered = delivered.length > 0 || isRead; // Reading implies delivery

  // Read timestamp formatted in local timezone
  const firstReadIso = readers[0]?.read_at || readers[0]?.readAt;
  const readFormatted = isRead && firstReadIso ? formatDateTime(firstReadIso) : null;

  // Delivered timestamp formatted in local timezone
  const firstDelivIso = delivered[0]?.delivered_at || delivered[0]?.deliveredAt;
  const delivIso = (delivered.length > 0 && firstDelivIso)
    ? firstDelivIso
    : (isRead && firstReadIso ? firstReadIso : null);
  const deliveredFormatted = delivIso ? formatDateTime(delivIso) : null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg bg-surface-container-lowest border border-surface-container-high/70 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-container bg-surface-container-low/30 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">info</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">Message info</h3>
              <p className="font-body-xs text-body-xs text-on-surface-variant truncate max-w-[280px]">
                {currentChat?.title || 'Chat'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Message preview bubble */}
        <div className="p-5 bg-surface-container-low/40 border-b border-surface-container flex-shrink-0">
          <div className="bg-surface-container-lowest border border-surface-container rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-headline-sm text-label-md font-semibold text-primary">
                {message.sender} {isSelf && <span className="font-normal text-xs text-on-surface-variant">(You)</span>}
              </span>
              <span className="font-code-sm text-code-sm text-on-surface-variant">
                {sentFormatted.time}
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface whitespace-pre-line leading-relaxed">
              {message.text}
            </p>
            {message.isStarred && (
              <div className="mt-2 flex items-center gap-1 text-amber-500 font-label-sm text-xs">
                <span className="material-symbols-outlined text-[14px]">star</span>
                <span>Starred message</span>
              </div>
            )}
          </div>
        </div>

        {/* WhatsApp-style Status Rows */}
        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
          {/* 1. READ STATUS */}
          <div className="flex items-start gap-4">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
              isRead 
                ? 'bg-primary/10 text-primary' 
                : 'bg-surface-container text-on-surface-variant/50'
            }`}>
              <span className="material-symbols-outlined text-[20px]">
                done_all
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-body-md font-semibold text-on-surface flex items-center gap-1.5">
                  <span>Read</span>
                  {isRead && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                </h4>
                <span className={`font-code-sm text-code-sm ${isRead ? 'text-on-surface font-semibold' : 'text-on-surface-variant/50'}`}>
                  {readFormatted ? readFormatted.time : '—'}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                {isRead 
                  ? `${readFormatted.dateLabel} · Read by ${readers.map((r) => r.user_name || r.userName || 'Recipient').join(', ')}`
                  : 'Not read yet'}
              </p>
            </div>
          </div>

          <div className="border-t border-surface-container" />

          {/* 2. DELIVERED STATUS */}
          <div className="flex items-start gap-4">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
              isDelivered 
                ? 'bg-surface-container-high text-on-surface-variant' 
                : 'bg-surface-container text-on-surface-variant/50'
            }`}>
              <span className="material-symbols-outlined text-[20px]">
                {isDelivered ? 'done_all' : 'done'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-body-md font-semibold text-on-surface">
                  Delivered
                </h4>
                <span className={`font-code-sm text-code-sm ${isDelivered ? 'text-on-surface font-semibold' : 'text-on-surface-variant/50'}`}>
                  {deliveredFormatted ? deliveredFormatted.time : '—'}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                {isDelivered 
                  ? `${deliveredFormatted.dateLabel} · Delivered to ${delivered.length > 0 ? delivered.map((d) => d.user_name || d.userName || 'Recipient').join(', ') : (readers[0]?.user_name || readers[0]?.userName || 'Recipient')}`
                  : 'Delivered to server · Waiting for recipient device'}
              </p>
            </div>
          </div>

          <div className="border-t border-surface-container" />

          {/* 3. SENT STATUS */}
          <div className="flex items-start gap-4">
            <div className="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant/50 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[20px]">
                done
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-body-md font-semibold text-on-surface">
                  Sent
                </h4>
                <span className="font-code-sm text-code-sm text-on-surface font-semibold">
                  {sentFormatted.time}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                {sentFormatted.dateLabel} · Sent from this device
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-surface-container-low/60 border-t border-surface-container flex justify-end flex-shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-label-md transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
