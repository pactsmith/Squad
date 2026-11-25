import { useState } from 'react';
import { useChatStore } from '../data/chatStore';

export default function TasksWorkspace() {
  const store = useChatStore();
  const activeUser = store.getActiveUser();
  const chatsMap = store.getChats(activeUser?.id);
  const currentChat = Object.values(chatsMap)[0] || null;
  const userRole = currentChat?.id ? store.getUserRole(currentChat.id, activeUser?.id) : 'owner';
  const isOwner = userRole === 'owner';
  const isAdmin = userRole === 'admin';

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filterTabs = [
    { id: 'all', label: 'All Tasks', count: 0 },
    { id: 'pending', label: 'Pending Sign-Off', count: 0 },
    { id: 'in_progress', label: 'In Progress', count: 0 },
    { id: 'completed', label: 'Completed', count: 0 },
    { id: 'code', label: 'Code PRs', count: 0 }
  ];

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      {/* 1. TOP HEADER */}
      <header className="flex-shrink-0 bg-surface-container-lowest px-4 sm:px-space-md py-space-sm border-b border-surface-container-high/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-semibold tracking-tight">
              Tasks &amp; Approvals
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-[11px] font-semibold">
              Not Connected Yet
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Tasks &amp; Approvals backend is not connected yet. Real task queues and approval workflows will appear here once enabled.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center mr-1">
            {isOwner ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200/80 shadow-2xs flex items-center gap-1 select-none">
                <span className="material-symbols-outlined text-[14px] text-amber-700">crown</span>
                <span>Squad Owner</span>
              </span>
            ) : isAdmin ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-200/80 shadow-2xs flex items-center gap-1 select-none">
                <span className="material-symbols-outlined text-[14px] text-indigo-700">shield_person</span>
                <span>Squad Admin</span>
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface-container text-on-surface-variant border border-surface-container-high shadow-2xs flex items-center gap-1 select-none">
                <span className="material-symbols-outlined text-[14px]">person</span>
                <span>Member</span>
              </span>
            )}
          </div>

          <button
            type="button"
            disabled
            title="Tasks backend is not connected yet"
            className="px-3.5 py-1.5 rounded-xl bg-surface-container text-on-surface-variant/60 font-label-md text-label-md flex items-center gap-1.5 cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[18px]">add_task</span>
            <span>New Task</span>
          </button>
        </div>
      </header>

      {/* 2. FILTER & SEARCH TOOLBAR */}
      <div className="bg-surface-container-lowest/80 px-4 sm:px-space-md py-2 border-b border-surface-container-low flex flex-col md:flex-row md:items-center justify-between gap-2.5 flex-shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1 rounded-full font-label-sm text-label-sm whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'glass-icon-btn-active font-medium shadow-xs'
                  : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-code-sm ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-surface-container-highest text-on-surface-variant'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass-icon-btn focus-within:border-primary/40 transition-all w-full md:w-72">
          <span className="material-symbols-outlined text-on-surface-variant text-[18px]">search</span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter tasks..."
            className="w-full bg-transparent border-0 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-on-surface-variant hover:text-on-surface"
              title="Clear search"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. HONEST EMPTY STATE */}
      <div className="flex-1 h-full overflow-y-auto flex flex-col items-center justify-center p-6 text-center bg-surface">
        <div className="max-w-lg w-full bg-surface-container-lowest/90 backdrop-blur-xl p-8 rounded-3xl border border-surface-container-high shadow-sm space-y-5">
          <div className="w-16 h-16 rounded-3xl glass-icon-badge text-primary flex items-center justify-center mx-auto shadow-md">
            <span className="material-symbols-outlined text-[36px]">task_alt</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-on-surface font-headline-md tracking-tight">
              {searchQuery ? 'No matching tasks' : 'No tasks yet'}
            </h2>
            <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
              {searchQuery
                ? `No tasks match "${searchQuery}". Tasks & Approvals backend is not connected yet.`
                : 'Tasks & Approvals backend is not connected yet. Engineering tasks, human sign-off gates, and pull request proposals will appear here once the tasks API is wired.'}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-container-low border border-dashed border-surface-container-high text-[11px] font-code-sm text-on-surface-variant flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[16px]">cloud_off</span>
            <span>Task service status: Not connected yet</span>
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-5 py-2 rounded-xl glass-icon-btn-active text-white text-xs font-semibold shadow-sm transition-all"
              >
                Clear Filter
              </button>
            ) : (
              <button
                type="button"
                disabled
                title="Tasks backend is not connected yet"
                className="px-5 py-2.5 rounded-xl bg-surface-container text-on-surface-variant/60 text-xs font-semibold inline-flex items-center gap-2 cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Create Task (Not connected yet)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
