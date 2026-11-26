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
    { id: 'chat', label: 'Chats', icon: 'chat', badge: hasUnreadChats },
    { id: 'calls', label: 'Calls', icon: 'call' },
    { id: 'status', label: 'Agent Status & Observability', icon: 'track_changes' },
    { id: 'workspaces', label: 'Workspaces & Projects', icon: 'folder_supervised' },
    { id: 'tasks', label: 'Tasks & Approvals', icon: 'task_alt' },
    { id: 'files', label: 'Code Repositories & Files', icon: 'source' },
    { id: 'integrations', label: 'MCP & AI Integrations', icon: 'extension' },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-[68px] bg-white/[0.06] backdrop-blur-2xl z-50 flex flex-col items-center justify-between py-space-sm shadow-[inset_-1px_0_0_rgba(255,255,255,0.16),4px_0_32px_rgba(4,9,22,0.45)] border-r border-white/[0.2]">
      {/* Top logo & navigation */}
      <div className="flex flex-col items-center gap-space-sm w-full">
        {/* SquadChat Mascot Logo with Interactive Eye Tracking */}
        <div 
          role="button"
          tabIndex={0}
          onClick={() => setActiveView('chat')} 
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setActiveView('chat')}
          className="w-11 h-11 rounded-2xl glass-icon-btn flex items-center justify-center cursor-pointer group focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          title="Synapse Home"
        >
          <SquadMascot size={30} className="drop-shadow-sm group-hover:scale-105 transition-transform" />
        </div>

        {/* Squad Hub Switcher with Glassmorphism */}
        <button 
          type="button"
          onClick={() => setActiveView('chat')}
          className="w-10 h-10 rounded-2xl glass-icon-btn flex items-center justify-center cursor-pointer text-on-surface-variant hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none" 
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
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-secondary shadow-xs ring-2 ring-surface-base" />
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
            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-surface-base shadow-xs ${syncStatus.isOnline ? 'bg-status-active' : 'bg-status-pending'}`}
            title={syncStatus.isOnline ? 'Connected' : 'Offline'}
          />
        </button>

        {/* User Flyout Popover Menu */}
        {showUserMenu && (
          <div className="absolute left-[72px] bottom-1 w-64 plum-pod rounded-2xl shadow-2xl p-3 z-50 text-left space-y-3 animate-in fade-in slide-in-from-left-2 duration-150">
            {/* User Details */}
            <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-2.5">
              {activeUser?.avatarUrl ? (
                <img src={activeUser.avatarUrl} alt={userName} className="w-10 h-10 rounded-full object-cover shadow-xs flex-shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs shadow-xs flex-shrink-0">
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
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-surface-container-low/80 text-[11px] text-on-surface-variant font-medium border border-white/[0.06]">
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${syncStatus.isOnline ? 'bg-status-active' : 'bg-status-pending'}`} />
                <span>{syncStatus.isOnline ? 'Supabase Connected' : 'Offline Mode'}</span>
              </span>
            </div>

            {/* Actions */}
            <div className="border-t border-white/[0.08] pt-2 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveView('settings');
                  setShowUserMenu(false);
                }}
                className="w-full px-2 py-1.5 rounded-lg text-left text-xs text-on-surface-variant hover:text-on-surface hover:bg-white/[0.06] flex items-center gap-2"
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
                className="w-full px-2 py-1.5 rounded-lg text-left text-xs text-error hover:bg-error-container/30 flex items-center gap-2"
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
