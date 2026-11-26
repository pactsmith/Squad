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
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* 1. TOP HEADER POD */}
        <header className="flex-shrink-0 plum-pod rounded-3xl px-5 py-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-bold tracking-tight">
                Workspaces &amp; Projects
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/[0.08] text-on-surface-variant font-code-sm text-[11px] font-semibold">
                {projectSquads.length} Active {projectSquads.length === 1 ? 'Project' : 'Projects'}
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              Collaborative team workspaces, AI agent rosters, and connected tool hubs.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-full bg-primary text-on-primary font-label-md text-label-md font-semibold hover:bg-white shadow-sm flex items-center gap-1.5 self-start sm:self-auto transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>New Project Squad</span>
          </button>
        </header>

        {/* 2. SUBHEADER FILTERS & SEARCH */}
        <div className="flex-shrink-0 px-1 py-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: 'all', label: 'All Projects' },
              { id: 'owner', label: 'My Projects (Owner)' },
              { id: 'member', label: 'Collaborations' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${filterTab === tab.id
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'bg-white/[0.06] text-on-surface-variant border border-white/[0.07] hover:bg-white/[0.12] hover:text-on-surface'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[16px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="w-full pl-9 pr-3.5 py-1.5 rounded-full bg-black/20 text-xs text-on-surface placeholder:text-outline border border-white/[0.08] focus:border-primary/40 focus:bg-black/30 focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* 3. PROJECTS GRID */}
        <div className="flex-1 overflow-y-auto pr-1">
          {projectSquads.length === 0 ? (
            <div className="plum-pod rounded-3xl py-16 px-6 text-center space-y-4 max-w-md mx-auto mt-8">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.06] border border-dashed border-white/15 text-on-surface-variant flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[32px]">folder_off</span>
              </div>
              <div>
                <h3 className="font-headline-md text-base font-semibold text-on-surface">
                  {searchQuery ? `No projects matching "${searchQuery}"` : 'No Project Workspaces Found'}
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  {searchQuery
                    ? 'Try searching with a different name or clear the search query.'
                    : 'Create a dedicated project squad to start collaborating with human teammates and autonomous AI specialists.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold shadow-xs hover:bg-white transition-all inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Create Project Squad</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-2">
              {projectSquads.map((project) => {
                const humans = Array.isArray(project.humans) ? project.humans : [];
                const agentIds = Array.isArray(project.permanentAgentIds) ? project.permanentAgentIds : [];
                const tools = Array.isArray(project.connectedTools) ? project.connectedTools : [];
                const isOwner = project.ownerId === currentUid || project.userRole === 'owner';

                return (
                  <div
                    key={project.id}
                    className="plum-pod rounded-3xl p-5 hover:border-white/20 transition-all flex flex-col justify-between space-y-4 group"
                  >
                    {/* Card Header */}
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-surface-dim/90 border border-white/[0.08] text-primary flex items-center justify-center flex-shrink-0 font-bold text-xs">
                            {project.icon ? (
                              <span className="material-symbols-outlined text-[20px]">{project.icon}</span>
                            ) : (
                              (project.title || 'SQ').slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-headline-md text-sm font-bold text-on-surface truncate group-hover:text-primary transition-colors">
                              {project.title}
                            </h3>
                            <p className="text-[11px] text-on-surface-variant/80 font-code-sm truncate">
                              ID: {project.id}
                            </p>
                          </div>
                        </div>

                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex-shrink-0 flex items-center gap-1 ${isOwner
                            ? 'bg-secondary/20 text-secondary border border-secondary/35'
                            : 'bg-white/[0.07] text-on-surface-variant border border-white/[0.08]'
                          }`}>
                          {isOwner ? '👑 Owner' : 'Member'}
                        </span>
                      </div>

                      <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
                        {project.description || 'Collaborative engineering squad workspace with autonomous AI background agents.'}
                      </p>
                    </div>

                    {/* Agents & Tools Badges */}
                    <div className="space-y-2 pt-2 text-[11px]">
                      {/* Agents */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-on-surface-variant/80 text-[10px] font-semibold uppercase tracking-wider mr-0.5">
                          Agents
                        </span>
                        {agentIds.length > 0 ? (
                          agentIds.slice(0, 3).map((agentId) => {
                            const info = ALL_AGENTS[agentId] || { name: agentId, icon: 'smart_toy' };
                            return (
                              <span
                                key={agentId}
                                className="px-2.5 py-0.5 rounded-full bg-surface-dim/80 text-on-surface text-[11px] flex items-center gap-1 font-medium border border-white/[0.07]"
                              >
                                <span>{info.name}</span>
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-[10px] text-on-surface-variant/70 italic">None assigned</span>
                        )}
                        {agentIds.length > 3 && (
                          <span className="text-[10px] font-code-sm text-on-surface-variant">
                            +{agentIds.length - 3} more
                          </span>
                        )}
                      </div>

                      {/* Tools */}
                      {tools.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-on-surface-variant/80 text-[10px] font-semibold uppercase tracking-wider mr-0.5">
                            Tools
                          </span>
                          {tools.slice(0, 2).map((tool, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-0.5 rounded-full bg-surface-dim/80 text-on-surface text-[10px] flex items-center gap-1 border border-white/[0.07] font-code-sm"
                            >
                              <span className="material-symbols-outlined text-[12px] text-status-active">
                                extension
                              </span>
                              <span>{tool.name || tool.provider || 'Tool'}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Card Footer: Members & Open Button */}
                    <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
                      {/* Human Members Avatars */}
                      <div className="flex items-center -space-x-1.5 overflow-hidden">
                        {humans.slice(0, 4).map((m, i) => (
                          <div
                            key={m.id || i}
                            title={m.name || 'Member'}
                            className="w-7 h-7 rounded-full bg-surface-card-hover text-primary border-2 border-surface-canvas flex items-center justify-center font-headline-sm text-[10px] font-bold"
                          >
                            {m.avatar || (m.name || 'M').slice(0, 2).toUpperCase()}
                          </div>
                        ))}
                        {humans.length > 4 && (
                          <div className="w-7 h-7 rounded-full bg-primary text-on-primary border-2 border-surface-canvas flex items-center justify-center text-[10px] font-bold">
                            +{humans.length - 4}
                          </div>
                        )}
                      </div>

                      {/* Open Button */}
                      <button
                        type="button"
                        onClick={() => onOpenProjectChat?.(project.id)}
                        className="px-3.5 py-1.5 rounded-full bg-primary hover:bg-white text-on-primary text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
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
