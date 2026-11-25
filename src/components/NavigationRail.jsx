import { useState, useRef, useEffect } from 'react';
import { useChatStore } from '../data/chatStore';
import { useAuthStore, authStore } from '../data/authStore';
import { syncManager } from '../data/syncManager';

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
    { id: 'chat', label: 'Chats', icon: 'chat', badge: hasUnreadChats },
    { id: 'calls', label: 'Calls', icon: 'call' },
    { id: 'status', label: 'Agent Status & Observability', icon: 'track_changes' },
    { id: 'workspaces', label: 'Workspaces & Projects', icon: 'folder_supervised' },
    { id: 'tasks', label: 'Tasks & Approvals', icon: 'task_alt' },
    { id: 'files', label: 'Code Repositories & Files', icon: 'source' },
    { id: 'integrations', label: 'MCP & AI Integrations', icon: 'extension' },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-[68px] bg-surface-container-low/90 backdrop-blur-xl z-50 flex flex-col items-center justify-between py-space-sm shadow-[0_4px_20px_rgba(21,36,52,0.06)] border-r border-surface-container-high/80">
      {/* Top logo & navigation */}
      <div className="flex flex-col items-center gap-space-sm w-full">
        {/* Synapse Logo with Glassmorphism Effect */}
        <div 
          role="button"
          tabIndex={0}
          onClick={() => setActiveView('chat')} 
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setActiveView('chat')}
          className="w-11 h-11 rounded-2xl glass-icon-btn flex items-center justify-center cursor-pointer group focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          title="Synapse Home"
        >
          <svg className="drop-shadow-sm group-hover:scale-105 transition-transform" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28" fill="none">
            <rect width="32" height="32" rx="8" fill="#152434"/>
            <circle cx="11" cy="11" r="3.5" fill="#FAF9F5"/>
            <circle cx="21" cy="11" r="3" stroke="#FAF9F5" strokeWidth="1.5" strokeDasharray="2 2"/>
            <circle cx="16" cy="21" r="3.5" fill="#FAF9F5" fillOpacity="0.85"/>
            <path d="M12.5 13.5L14.5 18.5M19.5 13.5L17.5 18.5M13.5 11H18" stroke="#FAF9F5" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
        </div>

        {/* Squad Hub Switcher with Glassmorphism */}
        <button 
          type="button"
          onClick={() => setActiveView('chat')}
          className="w-10 h-10 rounded-2xl glass-icon-btn flex items-center justify-center cursor-pointer text-primary focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none" 
          title="Squad Intelligence Hub (Chats & AI)"
        >
          <span className="material-symbols-outlined text-[20px] drop-shadow-xs">hub</span>
        </button>

        {/* Nav Items with Glassmorphic Tiles */}
        <nav className="flex flex-col items-center gap-space-xs w-full mt-space-xs">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                title={item.label}
                className={`relative w-11 h-11 rounded-2xl flex items-center justify-center focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                  isActive
                    ? 'glass-icon-btn-active'
                    : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[22px] drop-shadow-xs">{item.icon}</span>
                {item.badge && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-secondary shadow-xs ring-2 ring-white/70" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Settings & User Profile with Glassmorphism */}
      <div className="relative flex flex-col items-center gap-space-sm w-full" ref={menuRef}>
        <button
          onClick={() => setActiveView('settings')}
          title="System Settings"
          className={`relative w-11 h-11 rounded-2xl flex items-center justify-center focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
            activeView === 'settings'
              ? 'glass-icon-btn-active'
              : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[22px] drop-shadow-xs">settings</span>
        </button>

        {/* Active Profile Avatar with Glass Ring */}
        <button
          type="button"
          onClick={() => setShowUserMenu(!showUserMenu)}
          className="relative flex items-center justify-center cursor-pointer group focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none rounded-full"
          title={`${userName} (${userRole}) - Workspace Account Details`}
        >
          <div className="w-10 h-10 rounded-full glass-icon-avatar p-0.5 flex items-center justify-center overflow-hidden">
            {activeUser?.avatarUrl ? (
              <img src={activeUser.avatarUrl} alt={userName} className="w-full h-full rounded-full object-cover shadow-md" />
            ) : (
              <div className="w-full h-full rounded-full bg-primary flex items-center justify-center shadow-md text-on-primary font-headline-sm text-xs font-semibold">
                {userAvatar}
              </div>
            )}
          </div>
          <span 
            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white shadow-xs ${syncStatus.isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}
            title={syncStatus.isOnline ? 'Connected' : 'Offline'}
          />
        </button>

        {/* User Flyout Popover Menu */}
        {showUserMenu && (
          <div className="absolute left-[72px] bottom-1 w-64 bg-surface-container-lowest rounded-2xl shadow-xl border border-surface-container-high p-3 z-50 text-left space-y-3 animate-in fade-in slide-in-from-left-2 duration-150">
            {/* User Details */}
            <div className="flex items-center gap-2.5 border-b border-surface-container pb-2.5">
              {activeUser?.avatarUrl ? (
                <img src={activeUser.avatarUrl} alt={userName} className="w-10 h-10 rounded-full object-cover shadow-xs flex-shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs shadow-xs flex-shrink-0">
                  {userAvatar}
                </div>
              )}
              <div className="overflow-hidden min-w-0">
                <p className="text-xs font-semibold text-on-surface truncate">
                  {userName}
                </p>
                <p className="text-[10px] text-on-surface-variant truncate">
                  {userRole}
                </p>
                {userEmail && (
                  <p className="text-[10px] text-on-surface-variant/80 truncate font-code-sm">
                    {userEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Connection Status Badge */}
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-surface-container-low text-[11px] text-on-surface-variant font-medium">
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${syncStatus.isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                <span>{syncStatus.isOnline ? 'Supabase Connected' : 'Offline Mode'}</span>
              </span>
            </div>

            {/* Actions */}
            <div className="border-t border-surface-container pt-2 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveView('settings');
                  setShowUserMenu(false);
                }}
                className="w-full px-2 py-1.5 rounded-lg text-left text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">settings</span>
                <span>System Preferences</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  authStore.logout();
                  setShowUserMenu(false);
                }}
                className="w-full px-2 py-1.5 rounded-lg text-left text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">logout</span>
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
