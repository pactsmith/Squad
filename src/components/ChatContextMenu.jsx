import { useState, useEffect, useRef } from 'react';

/**
 * WhatsApp-style Context / Dropdown Menu for Chat List Items
 * Appears on:
 * 1. Left-clicking the hover chevron (down-arrow) button on a chat item
 * 2. Right-clicking (contextmenu) anywhere on a chat item
 */
export default function ChatContextMenu({ chat, position, onClose, onAction }) {
  const menuRef = useRef(null);
  const [activeSubmenu, setActiveSubmenu] = useState(null); // 'mute' | 'list' | null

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

  if (!chat || !position) return null;

  // Viewport boundary guard
  const menuWidth = 224;
  const menuHeight = 350;
  const padding = 10;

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

  const isGroup = chat.type === 'group';

  return (
    <div
      ref={menuRef}
      style={{ left: `${left}px`, top: `${top}px` }}
      className="fixed z-50 w-56 bg-surface-container-lowest text-on-surface border border-surface-container-high rounded-2xl shadow-2xl p-1.5 select-none animate-in fade-in zoom-in-95 duration-100 font-sans"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="space-y-0.5">
        {/* 1. Archive / Unarchive */}
        <button
          onClick={() => {
            onAction('archive', chat);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
              {chat.isArchived ? 'unarchive' : 'archive'}
            </span>
            <span className="text-[13px] font-normal">{chat.isArchived ? 'Unarchive chat' : 'Archive chat'}</span>
          </div>
        </button>

        {/* 2. Mute Notifications with Submenu */}
        <div
          className="relative"
          onMouseEnter={() => setActiveSubmenu('mute')}
          onMouseLeave={() => setActiveSubmenu(null)}
        >
          <button
            onClick={() => {
              if (chat.isMuted) {
                onAction('unmute', chat);
                onClose();
              } else {
                setActiveSubmenu(activeSubmenu === 'mute' ? null : 'mute');
              }
            }}
            className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
                {chat.isMuted ? 'notifications_active' : 'notifications_off'}
              </span>
              <span className="text-[13px] font-normal">
                {chat.isMuted ? 'Unmute notifications' : 'Mute notifications'}
              </span>
            </div>
            {!chat.isMuted && (
              <span className="material-symbols-outlined text-[16px] text-outline">
                arrow_right
              </span>
            )}
          </button>

          {/* Mute Flyout Submenu */}
          {activeSubmenu === 'mute' && !chat.isMuted && (
            <div className="absolute left-[calc(100%+4px)] top-0 w-36 bg-surface-container-lowest border border-surface-container-high rounded-xl shadow-2xl p-1 z-50 animate-in fade-in zoom-in-95 duration-100">
              {['8 hours', '1 week', 'Always'].map((duration) => (
                <button
                  key={duration}
                  onClick={() => {
                    onAction('mute', { chat, duration });
                    onClose();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-on-surface hover:bg-surface-container-low hover:text-primary transition-colors capitalize cursor-pointer"
                >
                  {duration}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 3. Pin / Unpin */}
        <button
          onClick={() => {
            onAction('pin', chat);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
              push_pin
            </span>
            <span className="text-[13px] font-normal">{chat.isPinned ? 'Unpin chat' : 'Pin chat'}</span>
          </div>
        </button>

        {/* 4. Mark as unread / read */}
        <button
          onClick={() => {
            onAction('unread', chat);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
              {chat.isUnread ? 'mark_chat_read' : 'mark_chat_unread'}
            </span>
            <span className="text-[13px] font-normal">{chat.isUnread ? 'Mark as read' : 'Mark as unread'}</span>
          </div>
        </button>

        {/* 5. Add to / Remove from favourites */}
        <button
          onClick={() => {
            onAction('favourite', chat);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
              {chat.isFavourite ? 'heart_broken' : 'favorite_border'}
            </span>
            <span className="text-[13px] font-normal">{chat.isFavourite ? 'Remove from favourites' : 'Add to favourites'}</span>
          </div>
        </button>

        {/* 6. Close chat (Group squads only) */}
        {isGroup && (
          <button
            onClick={() => {
              onAction('close', chat);
              onClose();
            }}
            className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
                cancel
              </span>
              <span className="text-[13px] font-normal">Close chat</span>
            </div>
          </button>
        )}

        {/* 7. Add to list with Submenu */}
        <div
          className="relative"
          onMouseEnter={() => setActiveSubmenu('list')}
          onMouseLeave={() => setActiveSubmenu(null)}
        >
          <button
            onClick={() => setActiveSubmenu(activeSubmenu === 'list' ? null : 'list')}
            className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
                playlist_add
              </span>
              <span className="text-[13px] font-normal">Add to list</span>
            </div>
            <span className="material-symbols-outlined text-[16px] text-outline">
              arrow_right
            </span>
          </button>

          {/* List Flyout Submenu */}
          {activeSubmenu === 'list' && (
            <div className="absolute left-[calc(100%+4px)] top-0 w-40 bg-surface-container-lowest border border-surface-container-high rounded-xl shadow-2xl p-1 z-50 animate-in fade-in zoom-in-95 duration-100">
              {['Work', 'Personal', 'Priority', 'Engineering Squad'].map((tag) => {
                const isTagged = (chat.listTags || []).includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => {
                      onAction('listTag', { chat, tag });
                      onClose();
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-left text-[12px] text-on-surface hover:bg-surface-container-low hover:text-primary transition-colors cursor-pointer"
                  >
                    <span>{tag}</span>
                    {isTagged && (
                      <span className="material-symbols-outlined text-[14px] text-primary">check</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 8. Block (Direct chats only) */}
        {!isGroup && (
          <button
            onClick={() => {
              onAction('block', chat);
              onClose();
            }}
            className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
                block
              </span>
              <span className="text-[13px] font-normal">{chat.isBlocked ? 'Unblock' : 'Block'}</span>
            </div>
          </button>
        )}

        {/* 9. Clear chat */}
        <button
          onClick={() => {
            onAction('clear', chat);
            onClose();
          }}
          className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-surface-container-low hover:text-primary transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[19px] text-on-surface-variant group-hover:text-primary">
              remove_circle_outline
            </span>
            <span className="text-[13px] font-normal">Clear chat</span>
          </div>
        </button>

        {/* 10. Exit group (Group squad only) */}
        {isGroup && (
          <button
            onClick={() => {
              onAction('exitGroup', chat);
              onClose();
            }}
            className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-error-container/40 text-error hover:text-error transition-colors group border-t border-surface-container mt-1 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[19px] text-error group-hover:text-error">
                logout
              </span>
              <span className="text-[13px] font-medium">Exit group</span>
            </div>
          </button>
        )}

        {/* 11. Delete chat (Direct chat only) */}
        {!isGroup && (
          <button
            onClick={() => {
              onAction('delete', chat);
              onClose();
            }}
            className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-left hover:bg-error-container/40 text-error hover:text-error transition-colors group border-t border-surface-container mt-1 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[19px] text-error group-hover:text-error">
                delete_outline
              </span>
              <span className="text-[13px] font-medium">Delete chat</span>
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
