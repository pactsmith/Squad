import { useState, useRef, useEffect } from 'react';
import { useChatStore } from '../data/chatStore';
import { useAuthStore, authStore } from '../data/authStore';
import { syncManager } from '../data/syncManager';
import SquadMascot from './SquadMascot';

export default function NavigationRail({ activeView, setActiveView }) {
  const store = useChatStore();
  const auth = useAuthStore();
  const activeUser = auth.getCurrentUser() || store.getActiveUser();
  const chatsMap = activeUser?.id ? store.getChats(activeUser.id) : {};
  const hasUnreadChats = Object.values(chatsMap).some(
    (c) => c && !c.isArchived && (c.isUnread || (c.unreadCount || 0) > 0)
  );
  const syncStatus = syncManager.getSnapshot();
  const userName = activeUser?.name || '';
  const userRole = activeUser?.role || '';
  const userAvatar = activeUser?.avatar || (userName ? userName.slice(0, 2).toUpperCase() : '');
  const userEmail = activeUser?.email || '';

  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef(null);

  // Close menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showUserMenu]);

  const navItems = [
    {
      id: 'chat',
      label: 'Chats',
      badge: hasUnreadChats,
      svg: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      )
    },
    {
      id: 'calls',
      label: 'Calls',
      svg: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      )
    },
    {
      id: 'status',
      label: 'Agent Observability',
      svg: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      )
    },
    {
      id: 'workspaces',
      label: 'Workspaces & Projects',
      svg: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          <line x1="12" y1="11" x2="12" y2="17" />
          <line x1="9" y1="14" x2="15" y2="14" />
        </svg>
      )
    },
    {
      id: 'tasks',
      label: 'Tasks & Approvals',
      svg: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m9 11 3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      )
    },
    {
      id: 'files',
      label: 'Code Repositories & Files',
      svg: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      )
    },
    {
      id: 'integrations',
      label: 'MCP & AI Integrations',
      svg: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      )
    },
  ];

  return (
    <aside
      className="fixed left-0 top-0 h-full w-[68px] bg-[var(--lp-side)] z-50 flex flex-col items-center justify-between py-3 border-r border-[var(--lp-line)] select-none"
      aria-label="Workspace navigation rail"
    >
      {/* Top logo & primary navigation */}
      <div className="flex flex-col items-center gap-2 w-full">
        {/* Squad Mascot Logo Button */}
        <button
          type="button"
          onClick={() => setActiveView('chat')}
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:border-[var(--lp-line-strong)] hover:bg-[var(--lp-raised)] active:scale-95 motion-reduce:active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 flex items-center justify-center cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lp-side)]"
          title="Squad Workspace Home"
          aria-label="Squad Workspace Home"
        >
          <SquadMascot size={26} className="transition-transform duration-150 motion-reduce:transition-none group-hover:scale-105" />
        </button>

        {/* Squad Intelligence Hub Toggle */}
        <button
          type="button"
          onClick={() => setActiveView('chat')}
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:border-[var(--lp-line-strong)] hover:bg-[var(--lp-raised)] active:scale-95 motion-reduce:active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 flex items-center justify-center cursor-pointer text-[var(--lp-muted)] hover:text-[var(--lp-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lp-side)]"
          title="Squad Hub"
          aria-label="Squad Hub"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <line x1="12" y1="3" x2="12" y2="9" />
            <line x1="12" y1="15" x2="12" y2="21" />
            <line x1="3" y1="12" x2="9" y2="12" />
            <line x1="15" y1="12" x2="21" y2="12" />
          </svg>
        </button>

        <div className="w-8 h-px bg-[var(--lp-line)] my-1" aria-hidden="true" />

        {/* Navigation Items */}
        <nav className="flex flex-col items-center gap-1.5 w-full" aria-label="Workspaces">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center active:scale-95 motion-reduce:active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lp-side)] ${
                  isActive
                    ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] border border-transparent shadow-sm'
                    : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised)] border border-transparent'
                }`}
              >
                {item.svg}
                {item.badge && (
                  <span
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[var(--lp-warn)] ring-2 ring-[var(--lp-side)]"
                    aria-label="Unread items"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Settings & User Profile */}
      <div className="relative flex flex-col items-center gap-2 w-full" ref={menuRef}>
        <button
          type="button"
          onClick={() => setActiveView('settings')}
          title="System Settings"
          aria-label="System Settings"
          aria-current={activeView === 'settings' ? 'page' : undefined}
          className={`relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center active:scale-95 motion-reduce:active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lp-side)] ${
            activeView === 'settings'
              ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] border border-transparent shadow-sm'
              : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised)] border border-transparent'
          }`}
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>

        {/* Profile Avatar Button */}
        <button
          type="button"
          onClick={() => setShowUserMenu(!showUserMenu)}
          className="relative w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer active:scale-95 motion-reduce:active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lp-side)]"
          title={`${userName} (${userRole}) - Account Details`}
          aria-label={`${userName} account details`}
          aria-haspopup="menu"
          aria-expanded={showUserMenu}
        >
          <div className="w-9 h-9 rounded-full bg-[var(--lp-raised)] border border-[var(--lp-line-2)] flex items-center justify-center overflow-hidden">
            {activeUser?.avatarUrl ? (
              <img src={activeUser.avatarUrl} alt={userName} className="w-full h-full rounded-full object-cover" />
            ) : (
              <div className="w-full h-full rounded-full bg-[var(--lp-agent)] flex items-center justify-center text-[var(--lp-on-agent)] text-xs font-semibold">
                {userAvatar}
              </div>
            )}
          </div>
          <span
            className={`absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border-2 border-[var(--lp-side)] ${
              syncStatus.isOnline ? 'bg-[var(--lp-ok)]' : 'bg-[var(--lp-warn)]'
            }`}
            title={syncStatus.isOnline ? 'Connected' : 'Offline'}
          />
        </button>

        {/* User Flyout Popover Menu */}
        {showUserMenu && (
          <div
            role="menu"
            aria-label="User account menu"
            className="absolute left-[72px] bottom-1 w-64 lp-rv-card rounded-2xl border p-3 z-50 text-left space-y-3"
          >
            {/* User Details */}
            <div className="flex items-center gap-2.5 border-b border-[var(--lp-line)] pb-2.5">
              {activeUser?.avatarUrl ? (
                <img src={activeUser.avatarUrl} alt={userName} className="w-9 h-9 rounded-full object-cover flex-shrink-0 border border-[var(--lp-line-2)]" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[var(--lp-agent)] text-[var(--lp-on-agent)] flex items-center justify-center font-bold text-xs flex-shrink-0">
                  {userAvatar}
                </div>
              )}
              <div className="overflow-hidden min-w-0">
                <p className="text-xs font-semibold text-[var(--lp-ink)] truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-[var(--lp-muted)] truncate">
                  {userRole}
                </p>
                {userEmail && (
                  <p className="text-[10px] text-[var(--lp-faint)] truncate font-mono">
                    {userEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Connection Status Badge */}
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--lp-sunken)] text-[11px] text-[var(--lp-muted)] font-medium border border-[var(--lp-line)]">
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${syncStatus.isOnline ? 'bg-[var(--lp-ok)]' : 'bg-[var(--lp-warn)]'}`} />
                <span>{syncStatus.isOnline ? 'Supabase Connected' : 'Offline Mode'}</span>
              </span>
            </div>

            {/* Actions */}
            <div className="border-t border-[var(--lp-line)] pt-2 space-y-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setActiveView('settings');
                  setShowUserMenu(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[var(--lp-ink)] hover:bg-[var(--lp-raised-2)] active:bg-[var(--lp-sunken)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)]"
              >
                <svg className="w-4 h-4 text-[var(--lp-muted)] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <span className="whitespace-nowrap">Preferences</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  authStore.logout();
                  setShowUserMenu(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[var(--lp-danger)] hover:bg-[var(--lp-danger)]/15 active:bg-[var(--lp-danger)]/25 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-danger)]"
              >
                <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span className="whitespace-nowrap">Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
