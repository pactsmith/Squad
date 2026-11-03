import { useState, useEffect } from 'react';
import { apiService } from '../data/apiService';
import { chatStore } from '../data/chatStore';
import { formatLastSeen } from '../data/timeUtils';

export default function StartDirectChatModal({ currentUser, onClose, onSelectChat }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [error, setError] = useState('');

  // Fetch users directory or search results
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError('');

    const delayDebounce = setTimeout(() => {
      apiService.auth.searchProfiles(searchQuery, currentUser?.id)
        .then(({ data, error: err }) => {
          if (!isMounted) return;
          setIsLoading(false);
          if (err) {
            setError('Could not load team directory');
          } else {
            // Filter out current user explicitly
            const myId = currentUser?.id || currentUser?.dbId;
            const filtered = (data || []).filter(Boolean).filter((u) => u.id !== myId && u.dbId !== myId);
            setUsers(filtered);
          }
        })
        .catch(() => {
          if (isMounted) setIsLoading(false);
        });
    }, 200);

    return () => {
      isMounted = false;
      clearTimeout(delayDebounce);
    };
  }, [searchQuery, currentUser?.id]);

  const handleStartChatWithUser = async (targetUser) => {
    if (isStartingChat) return;
    setIsStartingChat(true);
    try {
      const directChat = await chatStore.getOrCreateDirectChat(currentUser, targetUser);
      if (directChat && directChat.id) {
        onSelectChat?.(directChat.id);
        onClose?.();
      }
    } catch (err) {
      setError(err.message || 'Failed to initiate direct chat');
    } finally {
      setIsStartingChat(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div 
        className="bg-surface-container-lowest rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-surface-container-high space-y-4 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-surface-container/60 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl glass-icon-badge flex items-center justify-center text-primary shadow-xs">
              <span className="material-symbols-outlined text-[22px]">chat</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-sm text-on-surface font-semibold tracking-tight">
                New Personal Chat
              </h2>
              <p className="font-body-sm text-xs text-on-surface-variant">
                Select a team member to start a 1-on-1 private conversation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-all"
            title="Close"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
            search
          </span>
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by @username, name, or email..."
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/20 font-body-sm transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]">cancel</span>
            </button>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-2.5 rounded-xl bg-error-container/40 border border-error/30 text-error text-xs flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">error</span>
            <span>{error}</span>
          </div>
        )}

        {/* Directory / Results List */}
        <div className="max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
          {isLoading ? (
            <div className="py-10 text-center space-y-2 text-on-surface-variant">
              <span className="material-symbols-outlined text-2xl animate-spin text-primary">progress_activity</span>
              <p className="text-xs">Finding team members...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface-variant/50 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[24px]">person_search</span>
              </div>
              <p className="text-xs font-semibold text-on-surface">No team members found</p>
              <p className="text-[11px] text-on-surface-variant">
                {searchQuery ? `No user matching "${searchQuery}"` : 'No other users registered in this workspace yet.'}
              </p>
            </div>
          ) : (
            users.map((u) => {
              const initials = u.avatar_initials || (u.full_name || 'U').slice(0, 2).toUpperCase();
              return (
                <div
                  key={u.id}
                  onClick={() => handleStartChatWithUser(u)}
                  className="p-3 rounded-2xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high/60 flex items-center justify-between gap-3 cursor-pointer transition-all group shadow-2xs hover:shadow-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative flex-shrink-0">
                      {u.avatar_url ? (
                        <img 
                          src={u.avatar_url} 
                          alt={u.full_name} 
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/20"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full glass-icon-avatar bg-primary text-white flex items-center justify-center font-headline-sm text-xs font-bold shadow-xs">
                          {initials}
                        </div>
                      )}
                      {u.is_online && (
                        <span 
                          className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-container-lowest" 
                          title="Online"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-headline-sm text-xs font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
                          {u.full_name}
                        </span>
                        {u.username && (
                          <span className="font-code-sm text-[10px] text-on-surface-variant/80">
                            @{u.username}
                          </span>
                        )}
                      </div>
                      <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                        {u.role_title || 'Software Engineer'}
                        {u.is_online ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium"> · Online</span>
                        ) : u.last_seen_at ? (
                          <span> · {formatLastSeen(u.last_seen_at)}</span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <button
                    disabled={isStartingChat}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartChatWithUser(u);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-primary text-white hover:bg-primary/90 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all flex-shrink-0 group-hover:scale-105"
                  >
                    <span className="material-symbols-outlined text-[15px]">send</span>
                    <span>Chat</span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-surface-container/60 text-[11px] text-on-surface-variant">
          <span>End-to-end encrypted direct message</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-surface-container text-on-surface hover:bg-surface-container-high text-xs font-medium transition-all"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

