import { useState, useEffect } from 'react';
import { ALL_AGENTS, getAgentVisualIdentity } from '../data/agentRegistry';
import { useChatStore } from '../data/chatStore';
import SquadGovernanceModal from './SquadGovernanceModal';

export default function RightContextualPanel({
  chat,
  isOpen,
  onClose,
  activeTab,
  setActiveTab,
  onOpenManagePool,
  onAddHumanMember,
  onStartCall
}) {
  const store = useChatStore();
  const currentRole = chat.type === 'group' ? store.getUserRole(chat.id) : null;
  const isOwner = currentRole === 'owner';
  const isAdminOrOwner = isOwner || currentRole === 'admin';

  const [rightDrawerWidth, setRightDrawerWidth] = useState(380);
  const [isDraggingRight, setIsDraggingRight] = useState(false);
  const [showGovernanceModal, setShowGovernanceModal] = useState(false);
  const [activeMemberMenuId, setActiveMemberMenuId] = useState(null);

  // AI Activity Drawer Filters
  const [activityTypeFilter, setActivityTypeFilter] = useState('all');
  const [selectedAgentFilter, setSelectedAgentFilter] = useState('all');
  const [activitySearchQuery, setActivitySearchQuery] = useState('');

  // MCP Tool Execution & Testing State
  const [executingToolId, setExecutingToolId] = useState(null);
  const [toolFeedback, setToolFeedback] = useState(null);

  const handleToggleToolStatus = (tool) => {
    const nextStatus = tool.status === 'Connected' ? 'Idle' : 'Connected';
    store.updateToolStatus(chat.id, tool.id, nextStatus);
    setToolFeedback({
      toolId: tool.id,
      message: `Status set to: ${nextStatus}`,
      type: 'info'
    });
    setTimeout(() => setToolFeedback(null), 3000);
  };

  const handleToggleToolPermissions = (tool) => {
    const nextPermissions = tool.permissions === 'Read-Only'
      ? 'Read/Write with Approval Gate'
      : 'Read-Only';
    store.updateToolPermissions(chat.id, tool.id, nextPermissions);
    setToolFeedback({
      toolId: tool.id,
      message: `Permissions: ${nextPermissions}`,
      type: 'info'
    });
    setTimeout(() => setToolFeedback(null), 3000);
  };

  const handleExecuteMcpQuery = async (tool) => {
    setExecutingToolId(tool.id);
    try {
      const res = await store.executeMcpTool(chat.id, {
        toolId: tool.id,
        toolName: tool.name,
        agentId: 'workspace-router',
        agentName: 'Workspace Router',
        params: {
          connector: tool.name,
          permissions: tool.permissions || 'Read-Only',
          pingAt: new Date().toISOString()
        }
      });
      setToolFeedback({
        toolId: tool.id,
        message: `Executed in ${res.latency} (200 OK · Logged to Activity)`,
        type: 'success'
      });
    } catch (err) {
      console.error('MCP execution error:', err);
    } finally {
      setExecutingToolId(null);
      setTimeout(() => setToolFeedback(null), 3500);
    }
  };

  // Auto-switch to 'info' if direct chat is active
  useEffect(() => {
    if (chat.type === 'direct' && activeTab !== 'info') {
      setActiveTab('info');
    }
  }, [chat.id, chat.type, activeTab, setActiveTab]);

  useEffect(() => {
    if (!isDraggingRight) return;

    const handleMouseMove = (e) => {
      const newWidth = Math.min(Math.max(window.innerWidth - e.clientX, 280), 600);
      setRightDrawerWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsDraggingRight(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingRight]);

  if (!isOpen) return null;

  const permanentAgents = (chat.permanentAgentIds || []).map((id) => {
    return ALL_AGENTS[id] || { id, name: id, role: 'Autonomous Agent', icon: 'smart_toy', status: 'Available' };
  });

  const temporaryAgents = chat.temporaryAgents || [];
  const activities = chat.activities || [];
  const connectedTools = chat.connectedTools || chat.tools || [];

  return (
    <>
      {/* Backdrop on smaller screens */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/20 z-30 xl:hidden pl-[68px]"
        aria-hidden="true"
      />

      <aside
        style={{ width: `${rightDrawerWidth}px` }}
        className="relative max-w-[calc(100vw-68px)] flex-shrink-0 bg-surface-container-lowest h-full overflow-y-auto flex flex-col border-l border-surface-container-high/60 shadow-xl xl:shadow-none z-40 fixed xl:relative right-0 top-0 bottom-0 select-none"
      >
        {/* Resize Handle (Left Border) */}
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setIsDraggingRight(true);
          }}
          className="absolute top-0 -left-1 w-2.5 h-full cursor-col-resize hover:bg-primary/20 active:bg-primary/40 transition-colors z-50 group flex items-center justify-center"
          title="Drag to resize panel"
        >
          <div className={`w-0.5 h-10 rounded-full transition-colors ${isDraggingRight ? 'bg-primary' : 'bg-outline/20 group-hover:bg-primary/80'}`} />
        </div>
        {/* Drawer Header with Core Tabs (Contact Info for direct, Squad tabs for groups) */}
        <div className="p-3 border-b border-surface-container-low flex items-center justify-between bg-surface-container-lowest sticky top-0 z-10">
          <div className="flex items-center gap-1.5 p-0.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('info')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md transition-all flex items-center gap-1.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                activeTab === 'info'
                  ? 'glass-icon-btn-active font-semibold shadow-xs'
                  : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{chat.type === 'direct' ? 'person' : 'group'}</span>
              <span>{chat.type === 'direct' ? 'Contact Info' : 'Squad Info'}</span>
            </button>
            {chat.type === 'group' && (
              <>
                <button
                  onClick={() => setActiveTab('activity')}
                  className={`px-3 py-1.5 rounded-xl font-label-md text-label-md transition-all flex items-center gap-1.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                    activeTab === 'activity'
                      ? 'glass-icon-btn-active font-semibold shadow-xs'
                      : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">insights</span>
                  <span>AI Activity</span>
                </button>
                <button
                  onClick={() => setActiveTab('agents')}
                  className={`px-3 py-1.5 rounded-xl font-label-md text-label-md transition-all flex items-center gap-1.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                    activeTab === 'agents'
                      ? 'glass-icon-btn-active font-semibold shadow-xs'
                      : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">smart_toy</span>
                  <span>Agents</span>
                </button>
              </>
            )}
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
            title="Close panel"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* TAB 1: SQUAD INFO & MEMBERS / CONTACT PROFILE */}
        {activeTab === 'info' && (
          <div className="p-space-md space-y-space-lg flex-1">
            {/* Squad / Contact Overview */}
            <div className="flex flex-col items-center text-center pb-space-sm border-b border-surface-container">
              <div className="w-16 h-16 rounded-full glass-icon-btn-active flex items-center justify-center text-on-primary shadow-md mb-2">
                <span className="material-symbols-outlined text-[30px]">{chat.icon}</span>
              </div>
              <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                {chat.title}
              </h3>
              <p className="font-code-sm text-[11px] text-on-surface-variant mt-0.5">
                {chat.type === 'group'
                  ? `Created by ${chat.createdBy} · ${chat.createdAt}`
                  : (chat.online ? 'Direct Conversation · Active Now' : 'Direct Conversation · Offline')}
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 max-w-xs">
                {chat.description}
              </p>

              {chat.type === 'group' && (
                <div className="grid grid-cols-3 gap-2 w-full mt-3 pt-3 border-t border-surface-container">
                  <div className="bg-surface-container-low p-2 rounded-lg text-center">
                    <span className="font-code-md text-label-md text-primary font-bold">
                      {chat.humans.length + permanentAgents.length + temporaryAgents.length}
                    </span>
                    <p className="font-code-sm text-[10px] text-on-surface-variant">Total Members</p>
                  </div>
                  <div className="bg-surface-container-low p-2 rounded-lg text-center">
                    <span className="font-code-md text-label-md text-secondary font-bold">
                      {chat.humans.length}
                    </span>
                    <p className="font-code-sm text-[10px] text-on-surface-variant">Humans</p>
                  </div>
                  <div className="bg-surface-container-low p-2 rounded-lg text-center">
                    <span className="font-code-md text-label-md text-tertiary font-bold">
                      {permanentAgents.length + temporaryAgents.length}
                    </span>
                    <p className="font-code-sm text-[10px] text-on-surface-variant">AI Team</p>
                  </div>
                </div>
              )}
            </div>

            {/* HUMAN MEMBERS / PARTICIPANTS SECTION */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold">
                    {chat.type === 'group' ? `Human Members (${chat.humans.length})` : `Participants (${chat.humans.length})`}
                  </h4>
                  {chat.type === 'group' && chat.governance?.adminOnlyMessaging && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-900 font-code-sm text-[9px] font-bold">
                      Broadcast
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {chat.type === 'group' && isAdminOrOwner && (
                    <button
                      onClick={() => setShowGovernanceModal(true)}
                      className="glass-icon-btn px-2 py-1 rounded-xl text-primary font-label-sm text-label-sm font-medium flex items-center gap-1"
                      title="Squad Governance & Permission Policies"
                    >
                      <span className="material-symbols-outlined text-[16px]">tune</span>
                      <span>Policies</span>
                    </button>
                  )}
                  {chat.type === 'group' && onAddHumanMember && (chat.governance?.membersCanInvite !== false || isAdminOrOwner) && (
                    <button
                      onClick={onAddHumanMember}
                      className="glass-icon-btn px-2.5 py-1 rounded-xl text-primary font-label-sm text-label-sm font-medium flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[15px]">person_add</span>
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {chat.humans.map((member) => {
                  const isMemberOwner = member.id === chat.ownerId || member.isOwner || member.name === chat.createdBy;
                  return (
                    <div
                      key={member.id}
                      className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container/70 flex items-center justify-between gap-2 relative"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative flex-shrink-0">
                          <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-headline-sm text-xs font-semibold">
                            {member.avatar}
                          </div>
                          {member.online && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-container-lowest" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">
                              {member.name}
                            </span>
                            {member.isSelf && (
                              <span className="font-body-sm text-[10px] text-on-surface-variant/80 font-normal">
                                (You)
                              </span>
                            )}
                            {/* Role badge: Strictly for group squads. Hidden in direct chats. */}
                            {chat.type === 'group' && (
                              isMemberOwner ? (
                                <span className="px-1.5 py-0.2 rounded bg-amber-500/15 border border-amber-500/30 text-amber-900 font-code-sm text-[9px] font-bold flex items-center gap-0.5">
                                  <span>👑</span> Owner
                                </span>
                              ) : member.isAdmin ? (
                                <span className="px-1.5 py-0.2 rounded bg-surface-container-high text-primary font-code-sm text-[9px] font-semibold flex items-center gap-0.5">
                                  <span>🛡️</span> Admin
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.2 rounded bg-surface-container/70 text-on-surface-variant font-code-sm text-[9px]">
                                  Member
                                </span>
                              )
                            )}
                          </div>
                          <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                            {member.role}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => onStartCall('voice', [member.name])}
                          className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                          title={`Call ${member.name}`}
                        >
                          <span className="material-symbols-outlined text-[16px]">call</span>
                        </button>
                        <button
                          onClick={() => onStartCall('video', [member.name])}
                          className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-secondary transition-colors"
                          title={`Video call ${member.name}`}
                        >
                          <span className="material-symbols-outlined text-[16px]">videocam</span>
                        </button>

                        {/* Member Action Options Menu (Admins & Owner only): Strictly for group squads */}
                        {chat.type === 'group' && isAdminOrOwner && !member.isSelf && (
                          <div className="relative">
                            <button
                              onClick={() => setActiveMemberMenuId(activeMemberMenuId === member.id ? null : member.id)}
                              className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                              title="Member management options"
                            >
                              <span className="material-symbols-outlined text-[16px]">more_vert</span>
                            </button>

                            {activeMemberMenuId === member.id && (
                              <div
                                className="absolute right-0 top-8 z-30 w-48 bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container-high p-1 text-body-sm font-label-md space-y-0.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {!isMemberOwner && (
                                  <button
                                    onClick={() => {
                                      store.setMemberAdmin(chat.id, member.id, !member.isAdmin);
                                      setActiveMemberMenuId(null);
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-container text-on-surface text-[12px] flex items-center gap-2"
                                  >
                                    <span className="material-symbols-outlined text-[16px] text-primary">
                                      {member.isAdmin ? 'remove_moderator' : 'shield_person'}
                                    </span>
                                    <span>{member.isAdmin ? 'Demote to Member' : 'Promote to Admin'}</span>
                                  </button>
                                )}

                                {isOwner && !isMemberOwner && (
                                  <button
                                    onClick={() => {
                                      const confirmTransfer = window.confirm(`Transfer squad ownership to ${member.name}?`);
                                      if (confirmTransfer) {
                                        store.transferOwnership(chat.id, member.id);
                                      }
                                      setActiveMemberMenuId(null);
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-surface-container text-amber-900 text-[12px] flex items-center gap-2"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
                                    <span>Transfer Ownership</span>
                                  </button>
                                )}

                                {!isMemberOwner && (
                                  <button
                                    onClick={() => {
                                      const confirmRemove = window.confirm(`Remove ${member.name} from the squad?`);
                                      if (confirmRemove) {
                                        store.removeHumanMember(chat.id, member.id);
                                      }
                                      setActiveMemberMenuId(null);
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-error-container/40 text-error text-[12px] flex items-center gap-2 border-t border-surface-container-low"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">person_remove</span>
                                    <span>Remove from Squad</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            
            {/* WORKSPACE-LEVEL CONNECTED TOOLS (MCP) */}
            {connectedTools.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold flex items-center gap-1.5">
                    <span>Connected Tools (MCP)</span>
                    <span className="font-code-sm text-[10px] text-on-surface-variant font-normal">
                      ({connectedTools.filter((t) => t.status === 'Connected').length} Connected)
                    </span>
                  </h4>
                  <span className="font-code-sm text-[10px] text-primary bg-primary-container/10 px-2 py-0.5 rounded-full font-semibold border border-primary/20">
                    Workspace Level
                  </span>
                </div>

                <p className="font-body-sm text-[11px] text-on-surface-variant leading-relaxed">
                  Workspace-level Model Context Protocol capabilities available autonomously to squad agents without per-prompt configuration.
                </p>

                <div className="space-y-2">
                  {connectedTools.map((tool) => {
                    const isConnected = tool.status === 'Connected';
                    const isGated = tool.permissions === 'Read/Write with Approval Gate';
                    const isRunning = executingToolId === tool.id;
                    const feedback = toolFeedback?.toolId === tool.id ? toolFeedback : null;

                    return (
                      <div
                        key={tool.id}
                        className="p-3 rounded-2xl bg-surface-container-low border border-surface-container shadow-xs transition-all hover:shadow-sm space-y-2"
                      >
                        {/* Top Row: Icon, Tool Name, Status Badge */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center text-primary shadow-xs flex-shrink-0">
                              <span className="material-symbols-outlined text-[18px]">{tool.icon}</span>
                            </div>
                            <div className="min-w-0">
                              <p className="font-headline-sm font-semibold text-body-sm text-on-surface truncate">
                                {tool.name}
                              </p>
                              {tool.endpoint && (
                                <p className="font-code-sm text-[9px] text-on-surface-variant/70 truncate">
                                  {tool.endpoint}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Status Badge ('Connected' / 'Idle') - Interactive Toggle */}
                          <button
                            type="button"
                            onClick={() => handleToggleToolStatus(tool)}
                            className={`px-2.5 py-0.5 rounded-full font-code-sm text-[10px] font-semibold flex items-center gap-1.5 border transition-all flex-shrink-0 ${
                              isConnected
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30 hover:bg-slate-500/20'
                            }`}
                            title="Click to toggle status between Connected and Idle"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                              }`}
                            />
                            <span>{isConnected ? 'Connected' : 'Idle'}</span>
                          </button>
                        </div>

                        {/* Description */}
                        <p className="font-body-sm text-[11px] text-on-surface-variant leading-normal pl-0.5">
                          {tool.desc}
                        </p>

                        {/* Bottom Row: Permissions Badge, Latency, Run Query Action */}
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-surface-container/60 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Permissions Badge ('Read-Only' or 'Read/Write with Approval Gate') */}
                            <button
                              type="button"
                              onClick={() => handleToggleToolPermissions(tool)}
                              className={`px-2 py-0.5 rounded-lg font-code-sm text-[9px] font-semibold flex items-center gap-1 border transition-all ${
                                isGated
                                  ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25 hover:bg-amber-500/20'
                                  : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25 hover:bg-blue-500/20'
                              }`}
                              title="Click to toggle permission mode"
                            >
                              <span className="material-symbols-outlined text-[11px]">
                                {isGated ? 'gavel' : 'visibility'}
                              </span>
                              <span>{tool.permissions || 'Read-Only'}</span>
                            </button>

                            {/* Ping / Latency Indicator */}
                            {tool.latency && (
                              <span className="font-code-sm text-[9px] text-on-surface-variant bg-surface-container px-1.5 py-0.5 rounded border border-surface-container-high flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[10px] text-amber-600">bolt</span>
                                <span>{tool.latency}</span>
                              </span>
                            )}
                          </div>

                          {/* Mock Execution Runner Button */}
                          <button
                            type="button"
                            disabled={isRunning}
                            onClick={() => handleExecuteMcpQuery(tool)}
                            className="px-2.5 py-1 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-code-sm text-[10px] font-semibold flex items-center gap-1 transition-all border border-surface-container-high/80 disabled:opacity-50 shadow-2xs hover:shadow-xs"
                            title="Execute simulated MCP request/response cycle and log to AI Activity"
                          >
                            <span className={`material-symbols-outlined text-[12px] text-primary ${isRunning ? 'animate-spin' : ''}`}>
                              {isRunning ? 'sync' : 'play_arrow'}
                            </span>
                            <span>{isRunning ? 'Running...' : 'Run Query'}</span>
                          </button>
                        </div>

                        {/* Inline Execution Feedback */}
                        {feedback && (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-[10px] font-medium border border-emerald-500/20 animate-in fade-in duration-150">
                            <span className="material-symbols-outlined text-[13px] text-emerald-600">check_circle</span>
                            <span>{feedback.message}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AI ACTIVITY & ORCHESTRATION TIMELINE */}
        {activeTab === 'activity' && (() => {
          // Operational event counts for filter chips
          const totalEventsCount = activities.length;
          const routerEventsCount = activities.filter((a) => a.type === 'router_analyze').length;
          const toolEventsCount = activities.filter((a) => a.type === 'tool_use' || !!a.toolName).length;
          const invokeEventsCount = activities.filter((a) => a.type === 'invoke' || a.type === 'temporary_invoke' || a.type === 'handoff').length;
          const completeEventsCount = activities.filter((a) => a.type === 'task_complete' || a.type === 'session_end' || a.type === 'pool_update').length;

          // Unique agents extracted from activity history
          const agentOptions = Array.from(
            new Set(activities.map((a) => a.agentId).filter(Boolean))
          ).map((agentId) => {
            const def = ALL_AGENTS[agentId];
            return {
              id: agentId,
              name: agentId === 'workspace-router' ? 'Workspace Router' : (def?.name || agentId)
            };
          });

          // Filtered operational timeline
          const filteredActivities = activities.filter((act) => {
            if (activityTypeFilter === 'router' && act.type !== 'router_analyze') return false;
            if (activityTypeFilter === 'tools' && !(act.type === 'tool_use' || act.toolName)) return false;
            if (activityTypeFilter === 'invocations' && !(act.type === 'invoke' || act.type === 'temporary_invoke' || act.type === 'handoff')) return false;
            if (activityTypeFilter === 'completions' && !(act.type === 'task_complete' || act.type === 'session_end' || act.type === 'pool_update')) return false;

            if (selectedAgentFilter !== 'all' && act.agentId !== selectedAgentFilter) return false;

            if (activitySearchQuery.trim()) {
              const q = activitySearchQuery.toLowerCase();
              const matchSummary = (act.summary || '').toLowerCase().includes(q);
              const matchTool = (act.toolName || '').toLowerCase().includes(q);
              const matchAgent = (act.agentName || '').toLowerCase().includes(q);
              const matchMode = (act.mode || '').toLowerCase().includes(q);
              if (!matchSummary && !matchTool && !matchAgent && !matchMode) return false;
            }

            return true;
          });

          return (
            <div className="p-space-md space-y-3.5 flex-1 overflow-y-auto">
              {/* Orchestration Status Banner & Privacy Zero-Retention Enclave */}
              <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-headline-sm text-body-sm font-semibold text-on-surface flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 animate-pulse" />
                    <span>Workspace Router</span>
                  </span>
                  <span className="font-code-sm text-[10px] text-primary bg-primary-container/10 px-2 py-0.5 rounded-full font-semibold border border-primary/20">
                    Autonomous · Standby
                  </span>
                </div>

                <p className="text-body-sm text-on-surface-variant text-[11px] leading-relaxed">
                  Autonomous background intelligence. Monitors incoming messages, matches requirements to the permanent roster, and summons temporary specialists without exposing chain-of-thought to the main stream.
                </p>

                {/* Operational Stats Grid */}
                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-surface-container/60">
                  <div className="bg-surface-container-lowest/80 p-2 rounded-xl border border-surface-container text-center">
                    <div className="font-headline-sm text-[13px] font-bold text-on-surface">{totalEventsCount}</div>
                    <div className="font-code-sm text-[9px] uppercase tracking-wider text-on-surface-variant">Traces</div>
                  </div>
                  <div className="bg-surface-container-lowest/80 p-2 rounded-xl border border-surface-container text-center">
                    <div className="font-headline-sm text-[13px] font-bold text-primary">{routerEventsCount}</div>
                    <div className="font-code-sm text-[9px] uppercase tracking-wider text-on-surface-variant">Decisions</div>
                  </div>
                  <div className="bg-surface-container-lowest/80 p-2 rounded-xl border border-surface-container text-center">
                    <div className="font-headline-sm text-[13px] font-bold text-tertiary">{toolEventsCount}</div>
                    <div className="font-code-sm text-[9px] uppercase tracking-wider text-on-surface-variant">MCP Calls</div>
                  </div>
                </div>

                {/* Privacy Guarantee Enclave Tag */}
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface-container-lowest/90 border border-emerald-600/20 text-emerald-700 dark:text-emerald-400 text-[10px] font-medium">
                  <span className="material-symbols-outlined text-[14px] text-emerald-600 flex-shrink-0">verified_user</span>
                  <span className="leading-tight">Zero-retention enclave: prompt tokens & internal reasoning traces purged post-execution.</span>
                </div>
              </div>

              {/* Filter Controls Toolbar */}
              <div className="space-y-2">
                {/* Search Bar & Agent Dropdown */}
                <div className="space-y-1.5">
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[16px]">
                      search
                    </span>
                    <input
                      type="text"
                      value={activitySearchQuery}
                      onChange={(e) => setActivitySearchQuery(e.target.value)}
                      placeholder="Search operational events, tools, modes..."
                      className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-surface-container-low border border-surface-container text-body-sm text-[11px] placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary transition-all"
                    />
                    {activitySearchQuery && (
                      <button
                        onClick={() => setActivitySearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface text-[14px]"
                      >
                        <span className="material-symbols-outlined text-[14px]">cancel</span>
                      </button>
                    )}
                  </div>

                  {/* Agent Selector Dropdown */}
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px] text-on-surface-variant/70 flex-shrink-0">
                      filter_list
                    </span>
                    <select
                      value={selectedAgentFilter}
                      onChange={(e) => setSelectedAgentFilter(e.target.value)}
                      className="w-full px-2 py-1 rounded-lg bg-surface-container-low border border-surface-container font-code-sm text-[11px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/40"
                    >
                      <option value="all">Filter by Agent: All Agents ({totalEventsCount})</option>
                      {agentOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Horizontal Pill Filters */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
                  {[
                    { id: 'all', label: 'All', count: totalEventsCount },
                    { id: 'router', label: 'Router', count: routerEventsCount },
                    { id: 'tools', label: 'MCP Tools', count: toolEventsCount },
                    { id: 'invocations', label: 'Invocations', count: invokeEventsCount },
                    { id: 'completions', label: 'Completions', count: completeEventsCount }
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setActivityTypeFilter(f.id)}
                      className={`px-2.5 py-1 rounded-lg font-code-sm text-[10px] whitespace-nowrap transition-all flex items-center gap-1 border ${
                        activityTypeFilter === f.id
                          ? 'bg-primary text-on-primary border-primary font-semibold shadow-xs'
                          : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface border-surface-container hover:bg-surface-container'
                      }`}
                    >
                      <span>{f.label}</span>
                      <span
                        className={`px-1 py-0.2 rounded-full text-[9px] ${
                          activityTypeFilter === f.id
                            ? 'bg-on-primary/20 text-on-primary'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {f.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Activity Timeline List (Reverse-Chronological) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <span>Operational Timeline</span>
                    <span className="font-code-sm text-[10px] text-on-surface-variant font-normal">
                      ({filteredActivities.length} {filteredActivities.length === 1 ? 'event' : 'events'})
                    </span>
                  </h4>
                  {(activityTypeFilter !== 'all' || selectedAgentFilter !== 'all' || activitySearchQuery) && (
                    <button
                      onClick={() => {
                        setActivityTypeFilter('all');
                        setSelectedAgentFilter('all');
                        setActivitySearchQuery('');
                      }}
                      className="text-primary hover:underline font-code-sm text-[10px] font-semibold"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>

                {filteredActivities.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-surface-container-low border border-surface-container text-center space-y-2">
                    <span className="material-symbols-outlined text-[28px] text-on-surface-variant/40">filter_alt_off</span>
                    <p className="text-body-sm text-on-surface-variant text-[12px]">
                      No operational events match your filter criteria.
                    </p>
                    <button
                      onClick={() => {
                        setActivityTypeFilter('all');
                        setSelectedAgentFilter('all');
                        setActivitySearchQuery('');
                      }}
                      className="px-3 py-1 rounded-xl bg-surface-container text-on-surface font-code-sm text-[11px] font-semibold hover:bg-surface-container-high transition-colors"
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 relative before:absolute before:top-2 before:bottom-2 before:left-3.5 before:w-0.5 before:bg-surface-container/70">
                    {filteredActivities.map((act) => {
                      const isRouter = act.agentId === 'workspace-router';
                      const isSpecialist =
                        act.type === 'temporary_invoke' ||
                        act.type === 'session_end' ||
                        (chat.temporaryAgents || []).some((t) => t.id === act.agentId);

                      const identity = getAgentVisualIdentity(
                        act.agentId,
                        isRouter ? 'router' : isSpecialist ? 'temporary' : 'permanent'
                      );

                      return (
                        <div key={act.id} className="flex items-start gap-2.5 relative group">
                          {/* Geometric / Agent Icon Badge */}
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 z-10 text-xs shadow-xs transition-transform group-hover:scale-105"
                            style={{
                              backgroundColor: identity.avatarBg,
                              color: identity.avatarText
                            }}
                            title={identity.name}
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              {act.type === 'router_analyze'
                                ? 'alt_route'
                                : act.type === 'tool_use'
                                ? 'bolt'
                                : act.type === 'task_complete'
                                ? 'task_alt'
                                : act.type === 'session_end'
                                ? 'check_circle'
                                : act.type === 'pool_update'
                                ? 'manage_accounts'
                                : act.type === 'temporary_invoke'
                                ? 'hourglass_top'
                                : identity.icon}
                            </span>
                          </div>

                          {/* Event Card with Left-Accent Border */}
                          <div
                            className="min-w-0 flex-1 bg-surface-container-low p-2.5 rounded-xl border border-surface-container text-body-sm shadow-xs transition-shadow hover:shadow-sm"
                            style={{
                              borderLeftWidth: '3px',
                              borderLeftColor: identity.accentColor
                            }}
                          >
                            {/* Event Header: Name, Pill, Time */}
                            <div className="flex items-center justify-between gap-1.5 mb-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="font-semibold text-[12px] truncate"
                                  style={{ color: identity.nameColor }}
                                >
                                  {act.agentName || identity.name}
                                </span>
                                <span
                                  className="font-code-sm text-[9px] font-bold px-1.5 py-0.2 rounded uppercase tracking-wider"
                                  style={{
                                    backgroundColor: identity.badgeBg,
                                    color: identity.badgeText
                                  }}
                                >
                                  {isRouter ? 'ROUTER' : act.type === 'handoff' ? 'HANDOFF' : isSpecialist ? 'SPECIALIST' : 'PERMANENT'}
                                </span>
                              </div>

                              <span className="font-code-sm text-[10px] text-on-surface-variant/70 flex-shrink-0">
                                {act.time || act.timestamp}
                              </span>
                            </div>

                            {/* Metadata Tags Row: Latency, Mode, Tool */}
                            <div className="flex flex-wrap items-center gap-1 mb-1.5">
                              {act.latency && (
                                <span className="inline-flex items-center gap-0.5 font-code-sm text-[9px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                  <span className="material-symbols-outlined text-[10px]">bolt</span>
                                  <span>{act.latency}</span>
                                </span>
                              )}

                              {act.mode && (
                                <span className="inline-flex items-center gap-0.5 font-code-sm text-[9px] font-medium text-slate-700 dark:text-slate-300 bg-slate-200/50 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-300/40">
                                  <span>{act.mode}</span>
                                </span>
                              )}

                              {act.toolName && (
                                <span className="inline-flex items-center gap-1 font-code-sm text-[9px] font-semibold text-secondary bg-secondary-container/20 px-1.5 py-0.5 rounded border border-secondary/20">
                                  <span className="material-symbols-outlined text-[11px]">extension</span>
                                  <span>{act.toolName}</span>
                                </span>
                              )}
                            </div>

                            {/* Summary / Operational Description */}
                            <p className="text-on-surface text-[11px] leading-relaxed font-normal">
                              {act.summary}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              
            {/* WORKSPACE-LEVEL CONNECTED TOOLS (MCP) */}
            {connectedTools.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold flex items-center gap-1.5">
                    <span>Connected Tools (MCP)</span>
                    <span className="font-code-sm text-[10px] text-on-surface-variant font-normal">
                      ({connectedTools.filter((t) => t.status === 'Connected').length} Connected)
                    </span>
                  </h4>
                  <span className="font-code-sm text-[10px] text-primary bg-primary-container/10 px-2 py-0.5 rounded-full font-semibold border border-primary/20">
                    Workspace Level
                  </span>
                </div>

                <p className="font-body-sm text-[11px] text-on-surface-variant leading-relaxed">
                  Workspace-level Model Context Protocol capabilities available autonomously to squad agents without per-prompt configuration.
                </p>

                <div className="space-y-2">
                  {connectedTools.map((tool) => {
                    const isConnected = tool.status === 'Connected';
                    const isGated = tool.permissions === 'Read/Write with Approval Gate';
                    const isRunning = executingToolId === tool.id;
                    const feedback = toolFeedback?.toolId === tool.id ? toolFeedback : null;

                    return (
                      <div
                        key={tool.id}
                        className="p-3 rounded-2xl bg-surface-container-low border border-surface-container shadow-xs transition-all hover:shadow-sm space-y-2"
                      >
                        {/* Top Row: Icon, Tool Name, Status Badge */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center text-primary shadow-xs flex-shrink-0">
                              <span className="material-symbols-outlined text-[18px]">{tool.icon}</span>
                            </div>
                            <div className="min-w-0">
                              <p className="font-headline-sm font-semibold text-body-sm text-on-surface truncate">
                                {tool.name}
                              </p>
                              {tool.endpoint && (
                                <p className="font-code-sm text-[9px] text-on-surface-variant/70 truncate">
                                  {tool.endpoint}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Status Badge ('Connected' / 'Idle') - Interactive Toggle */}
                          <button
                            type="button"
                            onClick={() => handleToggleToolStatus(tool)}
                            className={`px-2.5 py-0.5 rounded-full font-code-sm text-[10px] font-semibold flex items-center gap-1.5 border transition-all flex-shrink-0 ${
                              isConnected
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30 hover:bg-slate-500/20'
                            }`}
                            title="Click to toggle status between Connected and Idle"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                              }`}
                            />
                            <span>{isConnected ? 'Connected' : 'Idle'}</span>
                          </button>
                        </div>

                        {/* Description */}
                        <p className="font-body-sm text-[11px] text-on-surface-variant leading-normal pl-0.5">
                          {tool.desc}
                        </p>

                        {/* Bottom Row: Permissions Badge, Latency, Run Query Action */}
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-surface-container/60 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Permissions Badge ('Read-Only' or 'Read/Write with Approval Gate') */}
                            <button
                              type="button"
                              onClick={() => handleToggleToolPermissions(tool)}
                              className={`px-2 py-0.5 rounded-lg font-code-sm text-[9px] font-semibold flex items-center gap-1 border transition-all ${
                                isGated
                                  ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25 hover:bg-amber-500/20'
                                  : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25 hover:bg-blue-500/20'
                              }`}
                              title="Click to toggle permission mode"
                            >
                              <span className="material-symbols-outlined text-[11px]">
                                {isGated ? 'gavel' : 'visibility'}
                              </span>
                              <span>{tool.permissions || 'Read-Only'}</span>
                            </button>

                            {/* Ping / Latency Indicator */}
                            {tool.latency && (
                              <span className="font-code-sm text-[9px] text-on-surface-variant bg-surface-container px-1.5 py-0.5 rounded border border-surface-container-high flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[10px] text-amber-600">bolt</span>
                                <span>{tool.latency}</span>
                              </span>
                            )}
                          </div>

                          {/* Mock Execution Runner Button */}
                          <button
                            type="button"
                            disabled={isRunning}
                            onClick={() => handleExecuteMcpQuery(tool)}
                            className="px-2.5 py-1 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-code-sm text-[10px] font-semibold flex items-center gap-1 transition-all border border-surface-container-high/80 disabled:opacity-50 shadow-2xs hover:shadow-xs"
                            title="Execute simulated MCP request/response cycle and log to AI Activity"
                          >
                            <span className={`material-symbols-outlined text-[12px] text-primary ${isRunning ? 'animate-spin' : ''}`}>
                              {isRunning ? 'sync' : 'play_arrow'}
                            </span>
                            <span>{isRunning ? 'Running...' : 'Run Query'}</span>
                          </button>
                        </div>

                        {/* Inline Execution Feedback */}
                        {feedback && (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-[10px] font-medium border border-emerald-500/20 animate-in fade-in duration-150">
                            <span className="material-symbols-outlined text-[13px] text-emerald-600">check_circle</span>
                            <span>{feedback.message}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            </div>
          );
        })()}
        
        {/* TAB 3: AGENTS (AI TEAM / PERMANENT POOL / TEMPORARY SPECIALISTS) */}
        {activeTab === 'agents' && (
          <div className="p-space-md space-y-space-md flex-1 overflow-y-auto">
            {/* AI TEAM Header & Workspace Router Summary */}
            <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline font-semibold">
                  AI TEAM
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-[10px] font-semibold flex items-center gap-1 border border-surface-container-high">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  <span>Router Standby</span>
                </span>
              </div>

              {/* Workspace Router Card */}
              <div className="flex items-start gap-3 pt-1">
                <div className="w-10 h-10 rounded-xl glass-icon-badge text-primary flex items-center justify-center flex-shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-[22px]">hub</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-headline-sm text-body-sm font-semibold text-on-surface">
                      Workspace Router
                    </h4>
                    <span className="px-1.5 py-0.2 rounded bg-surface-container text-on-surface-variant font-code-sm text-[9px] font-semibold">
                      ROUTER
                    </span>
                  </div>
                  <p className="font-body-sm text-[11px] text-on-surface-variant mt-0.5">
                    Background orchestration
                  </p>
                  <p className="font-code-sm text-[10px] text-primary mt-1 font-medium">
                    {permanentAgents.length} selected agents · {temporaryAgents.length} temporary specialist active
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 1: PERMANENT AGENT POOL */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider">
                    Permanent Agent Pool
                  </h4>
                  <p className="font-body-sm text-[11px] text-on-surface-variant">
                    Selected · Available to Router
                  </p>
                </div>
                <span className="font-code-sm text-[11px] text-primary font-semibold">
                  {permanentAgents.length} configured
                </span>
              </div>

              <div className="space-y-2">
                {permanentAgents.map((agent) => {
                  const identity = getAgentVisualIdentity(agent.id, 'permanent');
                  return (
                    <div
                      key={agent.id}
                      className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container/80 flex items-center justify-between gap-2.5 transition-all"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl glass-icon-badge flex items-center justify-center flex-shrink-0 shadow-xs"
                          style={{
                            backgroundColor: identity.avatarBg,
                            color: identity.avatarText
                          }}
                        >
                          <span className="material-symbols-outlined text-[19px]">
                            {agent.icon || identity.icon}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h5
                              className="font-headline-sm text-body-sm font-semibold truncate"
                              style={{ color: identity.nameColor }}
                            >
                              {agent.name}
                            </h5>
                          </div>
                          <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                            {agent.role}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-semibold flex items-center gap-1"
                          style={{
                            backgroundColor: identity.badgeBg,
                            color: identity.badgeText,
                            border: `1px solid ${identity.badgeBorder}`
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: identity.dotColor }}
                          />
                          PERMANENT
                        </span>
                        <span className="font-code-sm text-[10px] text-on-surface-variant">
                          ● Available
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Administrative action: Manage Agent Pool */}
              <button
                onClick={onOpenManagePool}
                className="w-full mt-2 py-2 px-3 rounded-xl glass-icon-btn text-primary font-label-md text-label-md flex items-center justify-center gap-1.5 transition-all focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
              >
                <span className="material-symbols-outlined text-[17px]">{isAdminOrOwner ? 'settings' : 'visibility'}</span>
                <span>{isAdminOrOwner ? 'Manage AI Team →' : 'View AI Team Roster →'}</span>
              </button>
            </div>

            {/* SECTION 2: ACTIVE TEMPORARY SPECIALISTS */}
            <div className="space-y-2 pt-2 border-t border-surface-container">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider">
                    Active Specialists
                  </h4>
                  <p className="font-body-sm text-[11px] text-on-surface-variant">
                    Temporarily invoked for specific tasks
                  </p>
                </div>
                {temporaryAgents.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-code-sm text-[10px] font-semibold">
                    {temporaryAgents.length} Active
                  </span>
                )}
              </div>

              {temporaryAgents.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container text-center space-y-1">
                  <p className="font-medium text-body-sm text-on-surface text-[12px]">
                    No temporary specialists active.
                  </p>
                  <p className="text-body-sm text-on-surface-variant text-[11px]">
                    The Router activates specialists automatically when required by complex tasks.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {temporaryAgents.map((spec) => {
                    const identity = getAgentVisualIdentity(spec.id, 'temporary');
                    return (
                      <div
                        key={spec.id}
                        className="p-3 rounded-xl bg-surface-container-low border border-teal-200/60 shadow-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-9 h-9 rounded-xl glass-icon-badge flex items-center justify-center flex-shrink-0 shadow-xs"
                              style={{
                                backgroundColor: identity.avatarBg,
                                color: identity.avatarText
                              }}
                            >
                              <span className="material-symbols-outlined text-[19px]">
                                {spec.icon || identity.icon}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <h5
                                className="font-headline-sm text-body-sm font-semibold truncate"
                                style={{ color: identity.nameColor }}
                              >
                                {spec.name}
                              </h5>
                              <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                                {spec.role}
                              </p>
                            </div>
                          </div>

                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-semibold flex items-center gap-1 flex-shrink-0"
                            style={{
                              backgroundColor: identity.badgeBg,
                              color: identity.badgeText,
                              border: `1px solid ${identity.badgeBorder}`
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: identity.dotColor }}
                            />
                            SPECIALIST
                          </span>
                        </div>

                        <div className="pt-2 border-t border-surface-container/60 flex items-center justify-between text-code-sm text-[10px]">
                          <span className="text-on-surface-variant flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
                            <span>● Invoked for this task</span>
                          </span>
                          <span className="text-primary font-medium">Invoked by Router</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* SQUAD GOVERNANCE & POLICIES MODAL (Squad groups only) */}
      {showGovernanceModal && chat.type === 'group' && (
        <SquadGovernanceModal
          chat={chat}
          onClose={() => setShowGovernanceModal(false)}
        />
      )}
    </>
  );
}
