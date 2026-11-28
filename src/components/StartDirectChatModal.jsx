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

  // Escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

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
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 select-none"
    >
      <div
        className="lp-rv-card rounded-3xl max-w-lg w-full p-6 border border-[var(--rv-rim)] space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[var(--lp-line)] pb-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl glass-icon-badge flex items-center justify-center text-[var(--lp-agent)] shadow-xs" aria-hidden="true">
              <span className="material-symbols-outlined text-[22px]">chat</span>
            </span>
            <div>
              <h2 className="font-headline-md text-base text-[var(--lp-ink)] font-semibold tracking-tight">
                New Personal Chat
              </h2>
              <p className="text-xs text-[var(--lp-muted)]">
                Select a team member to start a 1-on-1 private conversation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
            title="Close"
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--lp-muted)] text-[18px]">
            search
          </span>
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by @username, name, or email…"
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-[var(--lp-sunken)] border border-[var(--lp-line-2)] text-xs text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)]/30 transition-colors duration-150"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)] hover:text-[var(--lp-ink)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)] rounded"
              aria-label="Clear search"
            >
              <span className="material-symbols-outlined text-[16px]">cancel</span>
            </button>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-2.5 rounded-xl bg-[var(--lp-danger-soft)] border border-[var(--lp-danger)]/30 text-[var(--lp-danger)] text-xs flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">error</span>
            <span>{error}</span>
          </div>
        )}

        {/* Directory / Results List */}
        <div className="max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
          {isLoading ? (
            <div className="py-10 text-center space-y-2 text-[var(--lp-muted)]">
              <span className="material-symbols-outlined text-2xl animate-spin motion-reduce:animate-none text-[var(--lp-agent)]">progress_activity</span>
              <p className="text-xs">Finding team members…</p>
            </div>
          ) : users.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)] flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[24px]">person_search</span>
              </div>
              <p className="text-xs font-semibold text-[var(--lp-ink)]">No team members found</p>
              <p className="text-[11px] text-[var(--lp-muted)]">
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
                  className="p-3 rounded-2xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] border border-[var(--lp-line)] flex items-center justify-between gap-3 cursor-pointer transition-colors duration-150 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative flex-shrink-0">
                      {u.avatar_url ? (
                        <img
                          src={u.avatar_url}
                          alt={u.full_name}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-[var(--lp-line-2)]"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[var(--lp-agent)] text-[var(--lp-on-agent)] flex items-center justify-center font-headline-sm text-xs font-bold shadow-xs">
                          {initials}
                        </div>
                      )}
                      {u.is_online && (
                        <span
                          className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[var(--lp-ok)] ring-2 ring-[var(--lp-bg)]"
                          title="Online"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-headline-sm text-xs font-semibold text-[var(--lp-ink)] truncate">
                          {u.full_name}
                        </span>
                        {u.username && (
                          <span className="font-code-sm text-[10px] text-[var(--lp-muted)]">
                            @{u.username}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--lp-muted)] truncate">
                        {u.role_title || 'Software Engineer'}
                        {u.is_online ? (
                          <span className="text-[var(--lp-ok)] font-medium"> · Online</span>
                        ) : u.last_seen_at ? (
                          <span> · {formatLastSeen(u.last_seen_at)}</span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isStartingChat}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartChatWithUser(u);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[var(--lp-agent)] text-[var(--lp-on-agent)] hover:bg-[var(--lp-agent-2)] text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors duration-150 flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50"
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
        <div className="flex items-center justify-between pt-3 border-t border-[var(--lp-line)] text-[11px] text-[var(--lp-muted)]">
          <span>Private 1-on-1 direct conversation</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] border border-[var(--lp-line-2)] text-[var(--lp-ink)] text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

