import { useEffect } from 'react';

/**
 * WhatsApp-style Message Info Modal
 * Displays:
 * 1. Read: Exact timestamp when recipient opened/read the message (or "—" if not read yet)
 * 2. Delivered: Exact timestamp when delivered to recipient device (or "—" if waiting)
 * 3. Sent: Timestamp when message was dispatched to server
 * Matches WhatsApp Web / mobile Message Info view with single & double ticks.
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
  const isSelf = message.isSelf || message.senderId === currentUid || message.sender === currentUser?.name;

  // Sent timestamp
  const sentDate = message.createdAt ? new Date(message.createdAt) : new Date();
  const sentDateStr = sentDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const sentTimeStr = sentDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Readers and Delivered list (excluding the sender)
  const readers = Array.isArray(message.readBy)
    ? message.readBy.filter((r) => r && r.user_id !== message.senderId)
    : [];
  const delivered = Array.isArray(message.deliveredTo)
    ? message.deliveredTo.filter((d) => d && d.user_id !== message.senderId)
    : [];

  const isRead = readers.length > 0;
  const isDelivered = delivered.length > 0 || isRead; // If read, it was definitely delivered

  // Read time string
  let readTimeStr = '—';
  let readDateStr = '';
  if (isRead && readers[0]?.read_at) {
    const rDate = new Date(readers[0].read_at);
    readTimeStr = rDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    readDateStr = rDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  }

  // Delivered time string
  let deliveredTimeStr = '—';
  let deliveredDateStr = '';
  if (isDelivered) {
    const dIso = delivered[0]?.delivered_at || readers[0]?.read_at;
    if (dIso) {
      const dDate = new Date(dIso);
      deliveredTimeStr = dDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      deliveredDateStr = dDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    } else {
      deliveredTimeStr = sentTimeStr;
      deliveredDateStr = sentDateStr;
    }
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg bg-surface-container-lowest border border-surface-container-high/70 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-container bg-surface-container-low/30">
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
        <div className="p-5 bg-surface-container-low/40 border-b border-surface-container">
          <div className="bg-surface-container-lowest border border-surface-container rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-headline-sm text-label-md font-semibold text-primary">
                {message.sender} {isSelf && <span className="font-normal text-xs text-on-surface-variant">(You)</span>}
              </span>
              <span className="font-code-sm text-code-sm text-on-surface-variant">
                {sentTimeStr}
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
        <div className="p-6 space-y-4">
          {/* 1. READ STATUS */}
          <div className="flex items-start gap-4">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
              isRead 
                ? 'bg-sky-500/10 text-[#53bdeb]' 
                : 'bg-surface-container text-stone-400'
            }`}>
              <span className="material-symbols-outlined text-[20px]">
                done_all
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-body-md font-semibold text-on-surface flex items-center gap-1.5">
                  <span>Read</span>
                  {isRead && <span className="w-1.5 h-1.5 rounded-full bg-[#53bdeb]" />}
                </h4>
                <span className={`font-code-sm text-code-sm ${isRead ? 'text-on-surface font-medium' : 'text-on-surface-variant/50'}`}>
                  {readTimeStr}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {isRead 
                  ? `Read by ${readers.map((r) => r.user_name || 'Recipient').join(', ')}${readDateStr ? ` · ${readDateStr}` : ''}`
                  : 'Not read yet'}
              </p>
            </div>
          </div>

          <div className="border-t border-surface-container" />

          {/* 2. DELIVERED STATUS */}
          <div className="flex items-start gap-4">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
              isDelivered 
                ? 'bg-surface-container-high text-stone-300' 
                : 'bg-surface-container text-stone-400'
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
                <span className={`font-code-sm text-code-sm ${isDelivered ? 'text-on-surface font-medium' : 'text-on-surface-variant/50'}`}>
                  {deliveredTimeStr}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {isDelivered 
                  ? (delivered.length > 0 
                      ? `Delivered to ${delivered.map((d) => d.user_name || 'Recipient').join(', ')}${deliveredDateStr ? ` · ${deliveredDateStr}` : ''}`
                      : `Delivered · ${deliveredDateStr || sentDateStr}`)
                  : 'Delivered to server · Waiting for recipient device'}
              </p>
            </div>
          </div>

          <div className="border-t border-surface-container" />

          {/* 3. SENT STATUS */}
          <div className="flex items-start gap-4">
            <div className="w-9 h-9 rounded-full bg-surface-container text-stone-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[20px]">
                done
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-body-md font-semibold text-on-surface">
                  Sent
                </h4>
                <span className="font-code-sm text-code-sm text-on-surface font-medium">
                  {sentTimeStr}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {sentDateStr} · Sent from this device
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-surface-container-low/60 border-t border-surface-container flex justify-end">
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
