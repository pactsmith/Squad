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
      {/* 1. TOP HEADER */}
      <header className="flex-shrink-0 bg-surface-container-lowest px-4 sm:px-space-md py-space-sm border-b border-surface-container-high/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-semibold tracking-tight">
              Workspaces &amp; Projects
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-code-sm text-[11px] font-bold">
              {projectSquads.length} Active {projectSquads.length === 1 ? 'Project' : 'Projects'}
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Collaborative team workspaces, AI agent rosters, and connected tool hubs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="px-3.5 py-1.5 rounded-xl bg-primary text-white font-label-md text-label-md font-semibold hover:bg-primary/95 shadow-xs flex items-center gap-1.5 self-start sm:self-auto transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>New Project Squad</span>
        </button>
      </header>

      {/* 2. SUBHEADER FILTERS & SEARCH */}
      <div className="flex-shrink-0 bg-surface-container-lowest/80 px-4 sm:px-space-md py-2.5 border-b border-surface-container-high/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'All Projects' },
            { id: 'owner', label: 'My Projects (Owner)' },
            { id: 'member', label: 'Collaborations' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                filterTab === tab.id
                  ? 'bg-primary text-white shadow-2xs font-semibold'
                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[16px]">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-surface-container text-xs text-on-surface placeholder:text-on-surface-variant/70 border border-transparent focus:border-primary/20 focus:bg-surface-container-lowest focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* 3. PROJECTS GRID */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-surface">
        {projectSquads.length === 0 ? (
          <div className="py-16 text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-3xl bg-surface-container text-on-surface-variant/50 flex items-center justify-center mx-auto shadow-xs">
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
              className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold shadow-xs hover:bg-primary/95 transition-all inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Create Project Squad</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {projectSquads.map((project) => {
              const humans = Array.isArray(project.humans) ? project.humans : [];
              const agentIds = Array.isArray(project.permanentAgentIds) ? project.permanentAgentIds : [];
              const tools = Array.isArray(project.connectedTools) ? project.connectedTools : [];
              const isOwner = project.ownerId === currentUid || project.userRole === 'owner';
              const lastMsg = project.messages?.[project.messages.length - 1];

              return (
                <div
                  key={project.id}
                  className="bg-surface-container-lowest rounded-2xl border border-surface-container-high/80 p-4 shadow-2xs hover:shadow-md hover:border-primary/30 transition-all flex flex-col justify-between space-y-4 group"
                >
                  {/* Card Header */}
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                          <span className="material-symbols-outlined text-[22px]">
                            {project.icon || 'hub'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-headline-md text-sm font-semibold text-on-surface truncate group-hover:text-primary transition-colors">
                            {project.title}
                          </h3>
                          <p className="text-[10px] text-on-surface-variant font-code-sm truncate">
                            ID: {project.id}
                          </p>
                        </div>
                      </div>

                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-code-sm flex-shrink-0 ${
                        isOwner
                          ? 'bg-amber-100 text-amber-900 border border-amber-200/80'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}>
                        {isOwner ? '👑 Owner' : 'Member'}
                      </span>
                    </div>

                    <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
                      {project.description || 'Collaborative engineering squad workspace with autonomous AI background agents.'}
                    </p>
                  </div>

                  {/* Agents & Tools Badges */}
                  <div className="space-y-2 pt-2 border-t border-surface-container-high/50 text-[11px]">
                    {/* Agents */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-on-surface-variant text-[10px] font-semibold uppercase tracking-wider">
                        Agents:
                      </span>
                      {agentIds.length > 0 ? (
                        agentIds.slice(0, 3).map((agentId) => {
                          const info = ALL_AGENTS[agentId] || { name: agentId, icon: 'smart_toy' };
                          return (
                            <span
                              key={agentId}
                              className="px-2 py-0.5 rounded-lg bg-surface-container-low text-on-surface text-[10px] flex items-center gap-1 font-medium border border-surface-container-high"
                            >
                              <span className="material-symbols-outlined text-[12px] text-primary">
                                {info.icon}
                              </span>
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
                        <span className="text-on-surface-variant text-[10px] font-semibold uppercase tracking-wider">
                          Tools:
                        </span>
                        {tools.slice(0, 2).map((tool, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-lg bg-surface-container-low text-on-surface text-[10px] flex items-center gap-1 border border-surface-container-high font-code-sm"
                          >
                            <span className="material-symbols-outlined text-[12px] text-emerald-600">
                              extension
                            </span>
                            <span>{tool.name || tool.provider || 'Tool'}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card Footer: Members & Open Button */}
                  <div className="pt-2 border-t border-surface-container-high/50 flex items-center justify-between gap-3">
                    {/* Human Members Avatars */}
                    <div className="flex items-center -space-x-1.5 overflow-hidden">
                      {humans.slice(0, 4).map((m, i) => (
                        <div
                          key={m.id || i}
                          title={m.name || 'Member'}
                          className="w-6 h-6 rounded-full bg-primary/20 text-primary border-2 border-surface-container-lowest flex items-center justify-center font-headline-sm text-[9px] font-bold"
                        >
                          {m.avatar || (m.name || 'M').slice(0, 2).toUpperCase()}
                        </div>
                      ))}
                      {humans.length > 4 && (
                        <div className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface border-2 border-surface-container-lowest flex items-center justify-center text-[9px] font-bold">
                          +{humans.length - 4}
                        </div>
                      )}
                    </div>

                    {/* Open Button */}
                    <button
                      type="button"
                      onClick={() => onOpenProjectChat?.(project.id)}
                      className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-primary hover:text-white text-primary text-xs font-semibold border border-surface-container-high transition-all flex items-center gap-1 cursor-pointer group-hover:bg-primary group-hover:text-white"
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
