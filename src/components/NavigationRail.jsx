
import { useChatStore } from '../data/chatStore';

export default function NavigationRail({ activeView, setActiveView }) {
  const store = useChatStore();
  const activeUser = store.getActiveUser ? store.getActiveUser() : { name: 'Sachin Varma', role: 'Staff Eng · Systems', avatar: 'SV' };

  const navItems = [
    { id: 'chat', label: 'Chats', icon: 'chat', badge: true },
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
            <rect width="32" height="32" rx="8" fill="#1C1917"/>
            <circle cx="11" cy="11" r="3.5" fill="#FAF9F5"/>
            <circle cx="21" cy="11" r="3" stroke="#FAF9F5" strokeWidth="1.5" strokeDasharray="2 2"/>
            <circle cx="16" cy="21" r="3.5" fill="#FAF9F5" fillOpacity="0.85"/>
            <path d="M12.5 13.5L14.5 18.5M19.5 13.5L17.5 18.5M13.5 11H18" stroke="#FAF9F5" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
        </div>

        {/* Squad Hub Switcher with Glassmorphism */}
        <div 
          className="w-10 h-10 rounded-2xl glass-icon-btn flex items-center justify-center cursor-pointer text-primary" 
          title="Squad Intelligence Hub"
        >
          <span className="material-symbols-outlined text-[20px] drop-shadow-xs">hub</span>
        </div>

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
      <div className="flex flex-col items-center gap-space-sm w-full">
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

        {/* Active Persona Profile Avatar with Glass Ring */}
        <div 
          role="button"
          tabIndex={0}
          onClick={() => setActiveView('settings')}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setActiveView('settings')}
          className="relative flex items-center justify-center cursor-pointer group focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none rounded-full"
          title={`${activeUser.name} (${activeUser.role}) - Online`}
        >
          <div className="w-10 h-10 rounded-full glass-icon-avatar p-0.5 flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-primary flex items-center justify-center shadow-md text-on-primary font-headline-sm text-xs font-semibold">
              {activeUser.avatar || 'SV'}
            </div>
          </div>
          <span 
            className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-tertiary-fixed border-2 border-white shadow-xs" 
            title="Online & Synchronized"
          />
        </div>
      </div>
    </aside>
  );
}
