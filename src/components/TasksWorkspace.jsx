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
    <div className="flex h-full w-full bg-[var(--lp-bg)] overflow-hidden flex-col">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* 1. TOP HEADER */}
        <header className="flex-shrink-0 bg-[var(--lp-raised)] border border-[var(--lp-line-2)] rounded-2xl px-5 py-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-[family-name:var(--lp-font-display)] text-xl sm:text-2xl text-[var(--lp-ink)] font-bold tracking-tight">
                Tasks &amp; Approvals
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 text-[var(--lp-warn)] font-code-sm text-[11px] font-semibold">
                Not Connected Yet
              </span>
            </div>
            <p className="font-body-sm text-xs text-[var(--lp-muted)] mt-1">
              Autonomous task queues and approval gates will appear here when connected.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center">
              {isOwner ? (
                <span className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border border-[var(--lp-warn)]/30 flex items-center gap-1.5 select-none">
                  <span className="material-symbols-outlined text-[14px]">workspace_premium</span>
                  <span>Owner</span>
                </span>
              ) : isAdmin ? (
                <span className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[var(--lp-agent-soft)] text-[var(--lp-agent)] border border-[var(--lp-agent)]/30 flex items-center gap-1.5 select-none">
                  <span className="material-symbols-outlined text-[14px]">shield</span>
                  <span>Admin</span>
                </span>
              ) : (
                <span className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)] flex items-center gap-1.5 select-none">
                  <span className="material-symbols-outlined text-[14px]">person</span>
                  <span>Member</span>
                </span>
              )}
            </div>

            <button
              type="button"
              disabled
              title="Tasks backend is not connected yet"
              className="px-4 py-1.5 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)]/60 font-label-md text-xs flex items-center gap-1.5 cursor-not-allowed whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]">add_task</span>
              <span className="whitespace-nowrap">New Task</span>
            </button>
          </div>
        </header>

        {/* 2. FILTER & SEARCH TOOLBAR */}
        <div className="px-1 py-1 flex flex-col md:flex-row md:items-center justify-between gap-2.5 flex-shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition-colors duration-150 flex items-center gap-2 active:scale-95 motion-reduce:active:scale-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                  activeTab === tab.id
                    ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] font-semibold shadow-xs'
                    : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised)] hover:text-[var(--lp-ink)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-code-sm ${
                  activeTab === tab.id
                    ? 'bg-black/20 text-[var(--lp-on-agent)]'
                    : 'bg-[var(--lp-raised)] text-[var(--lp-muted)]'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] focus-within:border-[var(--lp-agent)] transition-colors duration-150 w-full md:w-72">
            <span className="material-symbols-outlined text-[var(--lp-muted)] text-[16px]">search</span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks…"
              className="w-full bg-transparent border-0 font-body-sm text-xs text-[var(--lp-ink)] placeholder:text-[var(--lp-muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[var(--lp-muted)] hover:text-[var(--lp-ink)] cursor-pointer"
                title="Clear search"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. HONEST EMPTY STATE */}
        <div className="flex-1 bg-[var(--lp-raised)] border border-[var(--lp-line)] rounded-2xl overflow-y-auto flex flex-col items-center justify-center p-6 text-center shadow-xs">
          <div className="lp-rv-card max-w-md w-full p-8 rounded-2xl border space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--lp-agent-soft)] border border-[var(--lp-agent)]/30 text-[var(--lp-agent)] flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[28px]">task_alt</span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-[var(--lp-ink)] font-[family-name:var(--lp-font-display)] tracking-tight">
                {searchQuery ? 'No matching tasks' : 'No tasks yet'}
              </h2>
              <p className="text-xs text-[var(--lp-muted)] max-w-sm mx-auto leading-relaxed">
                {searchQuery
                  ? `No tasks match "${searchQuery}". Tasks backend is not connected yet.`
                  : 'Engineering tasks, human sign-off gates, and pull request proposals will appear here once connected.'}
              </p>
            </div>

            <div className="px-3.5 py-2 rounded-full bg-[var(--lp-raised)] border border-dashed border-[var(--lp-line-2)] text-[11px] font-code-sm text-[var(--lp-muted)] inline-flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[15px]">cloud_off</span>
              <span>Task service status: Not connected yet</span>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold shadow-xs transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] whitespace-nowrap"
                >
                  Clear Filter
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Tasks backend is not connected yet"
                  className="px-4 py-2 rounded-xl bg-[var(--lp-raised)] border border-[var(--lp-line)] text-[var(--lp-muted)]/60 text-xs font-medium inline-flex items-center gap-2 cursor-not-allowed whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  <span className="whitespace-nowrap">Create Task (Not connected)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
