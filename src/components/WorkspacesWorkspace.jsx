import { useState, useMemo } from 'react';
import { useChatStore } from '../data/chatStore';
import { useAuthStore } from '../data/authStore';
import CreateSquadModal from './CreateSquadModal';
import { ALL_AGENTS } from '../data/agentRegistry';

export default function WorkspacesWorkspace({ onOpenProjectChat }) {
  const store = useChatStore();
  const auth = useAuthStore();
  const currentUser = auth.getCurrentUser() || store.getActiveUser() || {};
  const currentUid = currentUser?.id || currentUser?.dbId;
  const chatsMap = currentUid ? store.getChats(currentUid) : {};

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'owner' | 'member'
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Extract all project / group squads
  const projectSquads = useMemo(() => {
    return Object.values(chatsMap)
      .filter((c) => c && !c.isArchived && (c.type === 'group' || c.type === 'project' || (c.tags && c.tags.includes('Project'))))
      .filter((c) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return (c.title?.toLowerCase() || '').includes(q) || (c.description?.toLowerCase() || '').includes(q);
      })
      .filter((c) => {
        if (filterTab === 'owner') return c.ownerId === currentUid || c.userRole === 'owner';
        if (filterTab === 'member') return c.ownerId !== currentUid && c.userRole !== 'owner';
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.lastActivity || a.updated_at || a.created_at || 0).getTime();
        const timeB = new Date(b.lastActivity || b.updated_at || b.created_at || 0).getTime();
        return timeB - timeA;
      });
  }, [chatsMap, searchQuery, filterTab, currentUid]);

  return (
    <div className="flex h-full w-full bg-[var(--lp-bg)] overflow-hidden flex-col">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* 1. TOP HEADER */}
        <header className="flex-shrink-0 bg-[var(--lp-raised)] border border-[var(--lp-line-2)] rounded-2xl px-5 py-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-[family-name:var(--lp-font-display)] text-xl sm:text-2xl text-[var(--lp-ink)] font-bold tracking-tight">
                Workspaces &amp; Projects
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)] font-code-sm text-[11px] font-semibold">
                {projectSquads.length} Active {projectSquads.length === 1 ? 'Project' : 'Projects'}
              </span>
            </div>
            <p className="font-body-sm text-xs text-[var(--lp-muted)] mt-1">
              Collaborative team workspaces, AI agent rosters, and connected tool hubs.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] font-semibold text-xs flex items-center gap-1.5 self-start sm:self-auto transition-colors duration-150 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[17px]">add</span>
            <span>New Project Squad</span>
          </button>
        </header>

        {/* 2. SUBHEADER FILTERS & SEARCH */}
        <div className="flex-shrink-0 px-1 py-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Filter Tabs */}
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: 'all', label: 'All Projects' },
              { id: 'owner', label: 'My Projects' },
              { id: 'member', label: 'Collaborations' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${filterTab === tab.id
                  ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                  : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised)] hover:text-[var(--lp-ink)]'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--lp-muted)] text-[16px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects…"
              className="w-full pl-9 pr-3.5 py-1.5 rounded-xl bg-[var(--lp-sunken)] text-xs text-[var(--lp-ink)] placeholder:text-[var(--lp-muted)] border border-[var(--lp-line)] focus:border-[var(--lp-agent)] focus:outline-none transition-colors duration-150"
            />
          </div>
        </div>

        {/* 3. PROJECTS GRID (Responsive minmax(0, 1fr) Card Grid) */}
        <div className="flex-1 overflow-y-auto pr-1">
          {projectSquads.length === 0 ? (
            <div className="lp-rv-card border rounded-2xl py-14 px-6 text-center space-y-4 max-w-md mx-auto mt-8">
              <div className="w-14 h-14 rounded-2xl bg-[var(--lp-sunken)] border border-dashed border-[var(--lp-line-2)] text-[var(--lp-muted)] flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[28px]">folder_off</span>
              </div>
              <div>
                <h3 className="font-[family-name:var(--lp-font-display)] text-base font-semibold text-[var(--lp-ink)]">
                  {searchQuery ? `No projects matching "${searchQuery}"` : 'No Project Workspaces Found'}
                </h3>
                <p className="text-xs text-[var(--lp-muted)] mt-1 leading-relaxed">
                  {searchQuery
                    ? 'Try searching with a different name or clear the search query.'
                    : 'Create a dedicated project squad to start collaborating with human teammates and autonomous AI specialists.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold shadow-xs transition-colors duration-150 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Create Project Squad</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4 pb-4">
              {projectSquads.map((project) => {
                const humans = Array.isArray(project.humans) ? project.humans : [];
                const agentIds = Array.isArray(project.permanentAgentIds) ? project.permanentAgentIds : [];
                const tools = Array.isArray(project.connectedTools) ? project.connectedTools : [];
                const isOwner = project.ownerId === currentUid || project.userRole === 'owner';

                return (
                  <div
                    key={project.id}
                    className="lp-rv-card border rounded-2xl p-5 flex flex-col justify-between space-y-4 group"
                  >
                    {/* Card Header */}
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-agent)] flex items-center justify-center flex-shrink-0 font-bold text-xs">
                            {project.icon ? (
                              <span className="material-symbols-outlined text-[20px]">{project.icon}</span>
                            ) : (
                              (project.title || 'SQ').slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-[family-name:var(--lp-font-display)] text-sm font-bold text-[var(--lp-ink)] truncate group-hover:text-[var(--lp-agent)] transition-colors duration-150">
                              {project.title}
                            </h3>
                            <p className="text-[11px] text-[var(--lp-muted)] font-code-sm truncate">
                              ID: {project.id}
                            </p>
                          </div>
                        </div>

                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex-shrink-0 flex items-center gap-1 ${isOwner
                          ? 'bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border border-[var(--lp-warn)]/30'
                          : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)]'
                          }`}>
                          {isOwner ? (
                            <>
                              <span className="material-symbols-outlined text-[13px]">workspace_premium</span>
                              <span>Owner</span>
                            </>
                          ) : (
                            <span>Member</span>
                          )}
                        </span>
                      </div>

                      <p className="text-xs text-[var(--lp-muted)] line-clamp-2 leading-relaxed">
                        {project.description || 'Collaborative engineering squad workspace with autonomous AI background agents.'}
                      </p>
                    </div>

                    {/* Agents & Tools Badges */}
                    <div className="space-y-2 pt-2 text-[11px]">
                      {/* Agents */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[var(--lp-muted)] text-[11px] font-medium mr-1">
                          Agents:
                        </span>
                        {agentIds.length > 0 ? (
                          agentIds.slice(0, 3).map((agentId) => {
                            const info = ALL_AGENTS[agentId] || { name: agentId, icon: 'smart_toy' };
                            return (
                              <span
                                key={agentId}
                                className="px-2.5 py-0.5 rounded-lg bg-[var(--lp-sunken)] text-[var(--lp-ink)] text-[11px] flex items-center gap-1 font-medium border border-[var(--lp-line)]"
                              >
                                <span>{info.name}</span>
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-[11px] text-[var(--lp-muted)] italic">None assigned</span>
                        )}
                        {agentIds.length > 3 && (
                          <span className="text-[11px] font-code-sm text-[var(--lp-muted)]">
                            +{agentIds.length - 3} more
                          </span>
                        )}
                      </div>

                      {/* Tools */}
                      {tools.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[var(--lp-muted)] text-[11px] font-medium mr-1">
                            Tools:
                          </span>
                          {tools.slice(0, 2).map((tool, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-0.5 rounded-lg bg-[var(--lp-agent-soft)] text-[var(--lp-agent)] text-[10px] flex items-center gap-1 border border-[var(--lp-agent)]/30 font-code-sm"
                            >
                              <span className="material-symbols-outlined text-[12px]">
                                extension
                              </span>
                              <span>{tool.name || tool.provider || 'Tool'}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Card Footer: Members & Open Button */}
                    <div className="pt-3 border-t border-[var(--lp-line)] flex items-center justify-between gap-3">
                      {/* Human Members Avatars */}
                      <div className="flex items-center -space-x-1.5 overflow-hidden">
                        {humans.slice(0, 4).map((m, i) => (
                          <div
                            key={m.id || i}
                            title={m.name || 'Member'}
                            className="w-7 h-7 rounded-full bg-[var(--lp-sunken)] text-[var(--lp-agent)] border-2 border-[var(--lp-raised)] flex items-center justify-center font-headline-sm text-[10px] font-bold"
                          >
                            {m.avatar || (m.name || 'M').slice(0, 2).toUpperCase()}
                          </div>
                        ))}
                        {humans.length > 4 && (
                          <div className="w-7 h-7 rounded-full bg-[var(--lp-agent)] text-[var(--lp-on-agent)] border-2 border-[var(--lp-raised)] flex items-center justify-center text-[10px] font-bold">
                            +{humans.length - 4}
                          </div>
                        )}
                      </div>

                      {/* Open Button */}
                      <button
                        type="button"
                        onClick={() => onOpenProjectChat?.(project.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] whitespace-nowrap"
                      >
                        <span>Open Chat</span>
                        <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* CREATE SQUAD MODAL */}
      {showCreateModal && (
        <CreateSquadModal
          onClose={() => setShowCreateModal(false)}
          onSquadCreated={(newId) => {
            setShowCreateModal(false);
            onOpenProjectChat?.(newId);
          }}
        />
      )}
    </div>
  );
}
