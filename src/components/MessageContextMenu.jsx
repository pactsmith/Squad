import { useEffect, useRef } from 'react';

/**
 * WhatsApp-style Context / Dropdown Menu for Chat Messages
 * Triggers on:
 * 1. Left-clicking the hover dropdown chevron (keyboard_arrow_down) at the top-right of the message bubble
 * 2. Right-clicking (contextmenu) anywhere on the message bubble
 * Matches the layout and options from WhatsApp Web / mobile:
 * - Message info
 * - Reply
 * - Copy
 * - Forward
 * - Pin
 * - Ask Synapse AI
 * - Star
 * - Select
 * - Delete
 */
export default function MessageContextMenu({ message, position, onClose, onAction }) {
  const menuRef = useRef(null);

  // Close on outside click or Escape key
  useEffect(() => {
    const handleMouseDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (!message || !position) return null;

  // Viewport boundary check
  const menuWidth = 216;
  const menuHeight = 380;
  const padding = 12;

  let left = position.x;
  let top = position.y;

  if (left + menuWidth > window.innerWidth - padding) {
    left = window.innerWidth - menuWidth - padding;
  }
  if (left < padding) left = padding;

  if (top + menuHeight > window.innerHeight - padding) {
    top = window.innerHeight - menuHeight - padding;
  }
  if (top < padding) top = padding;

  const isPinned = Boolean(message.isPinned);
  const isStarred = Boolean(message.isStarred);

  return (
    <div
      ref={menuRef}
      data-testid="message-context-menu"
      style={{ left: `${left}px`, top: `${top}px` }}
      className="fixed z-50 w-52 bg-surface-container-lowest text-on-surface border border-surface-container-high rounded-2xl shadow-2xl p-1.5 select-none animate-in fade-in zoom-in-95 duration-100 font-sans"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="space-y-0.5">
        {/* 1. Message info */}
        <button
          data-action="info"
          onClick={() => {
            onAction('info', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
            info
          </span>
          <span className="text-[13.5px] font-normal">Message info</span>
        </button>

        {/* 2. Reply */}
        <button
          data-action="reply"
          onClick={() => {
            onAction('reply', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
            reply
          </span>
          <span className="text-[13.5px] font-normal">Reply</span>
        </button>

        {/* 3. Copy */}
        <button
          data-action="copy"
          onClick={() => {
            onAction('copy', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
            content_copy
          </span>
          <span className="text-[13.5px] font-normal">Copy</span>
        </button>

        {/* 4. Forward */}
        <button
          data-action="forward"
          onClick={() => {
            onAction('forward', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
            forward
          </span>
          <span className="text-[13.5px] font-normal">Forward</span>
        </button>

        {/* 5. Pin / Unpin */}
        <button
          data-action="pin"
          onClick={() => {
            onAction('pin', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
            push_pin
          </span>
          <span className="text-[13.5px] font-normal">{isPinned ? 'Unpin' : 'Pin'}</span>
        </button>

        {/* 6. Ask Synapse AI */}
        <button
          data-action="ask-ai"
          onClick={() => {
            onAction('ask-ai', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px] text-secondary group-hover:text-secondary">
            smart_toy
          </span>
          <span className="text-[13.5px] font-normal text-secondary font-medium">Ask Synapse AI</span>
        </button>

        {/* 7. Star / Unstar */}
        <button
          data-action="star"
          onClick={() => {
            onAction('star', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <span className={`material-symbols-outlined text-[19px] ${isStarred ? 'text-amber-500' : 'text-on-surface-variant group-hover:text-primary'}`}>
            star
          </span>
          <span className="text-[13.5px] font-normal">{isStarred ? 'Unstar' : 'Star'}</span>
        </button>

        {/* Divider before Select */}
        <div className="my-1 border-t border-surface-container" />

        {/* 8. Select */}
        <button
          data-action="select"
          onClick={() => {
            onAction('select', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
            check_box
          </span>
          <span className="text-[13.5px] font-normal">Select</span>
        </button>

        {/* Divider before Delete */}
        <div className="my-1 border-t border-surface-container" />

        {/* 9. Delete */}
        <button
          data-action="delete"
          onClick={() => {
            onAction('delete', message);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center gap-3 text-left hover:bg-error-container/40 text-error hover:text-error transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px] text-error group-hover:text-error">
            delete
          </span>
          <span className="text-[13.5px] font-normal">Delete</span>
        </button>
      </div>
    </div>
  );
}
