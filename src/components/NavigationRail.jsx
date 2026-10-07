import React from 'react';

export default function NavigationRail({ activeView, setActiveView }) {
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
    <aside className="fixed left-0 top-0 h-full w-[68px] bg-surface-container-low z-50 flex flex-col items-center justify-between py-space-sm shadow-[0_4px_20px_rgba(0,0,0,0.08)] border-r border-surface-container-high/60">
      {/* Top logo & navigation */}
      <div className="flex flex-col items-center gap-space-sm w-full">
        {/* Synapse Logo with Shadow Effect */}
        <div 
          onClick={() => setActiveView('chat')} 
          className="p-1.5 flex items-center justify-center cursor-pointer transition-all hover:scale-110 drop-shadow-md hover:drop-shadow-lg"
          title="Synapse Home"
        >
          <svg className="drop-shadow-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="34" height="34" fill="none">
            <rect width="32" height="32" rx="10" fill="#1C1917"/>
            <circle cx="11" cy="11" r="3.5" fill="#FAF9F5"/>
            <circle cx="21" cy="11" r="3" stroke="#FAF9F5" strokeWidth="1.5" strokeDasharray="2 2"/>
            <circle cx="16" cy="21" r="3.5" fill="#FAF9F5" fillOpacity="0.85"/>
            <path d="M12.5 13.5L14.5 18.5M19.5 13.5L17.5 18.5M13.5 11H18" stroke="#FAF9F5" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
        </div>

        {/* Squad Hub Switcher with Elevated Shadow */}
        <div 
          className="w-9 h-9 rounded-2xl bg-surface-container-lowest flex items-center justify-center cursor-pointer hover:bg-surface-container transition-all text-primary shadow-md hover:shadow-lg shadow-black/5 hover:scale-105" 
          title="Squad Intelligence Hub"
        >
          <span className="material-symbols-outlined text-[20px] drop-shadow-xs">hub</span>
        </div>

        {/* Nav Items with Dynamic Shadow Effects */}
        <nav className="flex flex-col items-center gap-space-xs w-full mt-space-xs">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                title={item.label}
                className={`relative w-11 h-11 flex items-center justify-center transition-all focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                  isActive
                    ? 'bg-primary text-on-primary rounded-2xl shadow-lg shadow-primary/25 scale-105'
                    : 'rounded-2xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface hover:shadow-md hover:shadow-black/10 hover:scale-105'
                }`}
              >
                <span className="material-symbols-outlined text-[22px] drop-shadow-xs">{item.icon}</span>
                {item.badge && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-secondary shadow-xs" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Settings & User Profile with Shadow Effects */}
      <div className="flex flex-col items-center gap-space-sm w-full">
        <button
          onClick={() => setActiveView('settings')}
          title="System Settings"
          className={`relative w-11 h-11 flex items-center justify-center transition-all focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
            activeView === 'settings'
              ? 'bg-primary text-on-primary rounded-2xl shadow-lg shadow-primary/25 scale-105'
              : 'rounded-2xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface hover:shadow-md hover:shadow-black/10 hover:scale-105'
          }`}
        >
          <span className="material-symbols-outlined text-[22px] drop-shadow-xs">settings</span>
        </button>

        {/* Sachin Varma Profile Avatar with Shadow */}
        <div 
          onClick={() => setActiveView('settings')}
          className="relative flex items-center justify-center cursor-pointer group hover:scale-105 transition-transform"
          title="Sachin Varma (Staff Eng · Systems) - Online"
        >
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shadow-md shadow-primary/30 text-on-primary font-headline-sm text-xs font-semibold group-hover:shadow-lg group-hover:shadow-primary/40 group-hover:ring-2 group-hover:ring-secondary transition-all">
            SV
          </div>
          <span 
            className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-tertiary-fixed border-2 border-surface-container-low shadow-xs" 
            title="Online & Synchronized"
          />
        </div>
      </div>
    </aside>
  );
}
