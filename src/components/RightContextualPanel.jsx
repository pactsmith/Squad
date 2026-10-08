import React from 'react';
import { ALL_AGENTS, getAgentVisualIdentity } from '../data/agentRegistry';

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
  const [rightDrawerWidth, setRightDrawerWidth] = React.useState(380);
  const [isDraggingRight, setIsDraggingRight] = React.useState(false);

  React.useEffect(() => {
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
        {/* Drawer Header with 3 Core Tabs */}
        <div className="p-3 border-b border-surface-container-low flex items-center justify-between bg-surface-container-lowest sticky top-0 z-10">
          <div className="flex items-center gap-1 bg-surface-container p-0.5 rounded-lg overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('info')}
              className={`px-2.5 py-1 rounded-md font-label-md text-label-md transition-all flex items-center gap-1 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                activeTab === 'info'
                  ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">group</span>
              <span>Squad Info</span>
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`px-2.5 py-1 rounded-md font-label-md text-label-md transition-all flex items-center gap-1 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                activeTab === 'activity'
                  ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[15px] text-primary">insights</span>
              <span>AI Activity</span>
            </button>
            <button
              onClick={() => setActiveTab('agents')}
              className={`px-2.5 py-1 rounded-md font-label-md text-label-md transition-all flex items-center gap-1 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${
                activeTab === 'agents'
                  ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[15px] text-secondary">smart_toy</span>
              <span>Agents</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
            title="Close panel"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* TAB 1: SQUAD INFO & MEMBERS */}
        {activeTab === 'info' && (
          <div className="p-space-md space-y-space-lg flex-1">
            {/* Squad Overview */}
            <div className="flex flex-col items-center text-center pb-space-sm border-b border-surface-container">
              <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-on-primary shadow-xs mb-2">
                <span className="material-symbols-outlined text-[30px]">{chat.icon}</span>
              </div>
              <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                {chat.title}
              </h3>
              <p className="font-code-sm text-[11px] text-on-surface-variant mt-0.5">
                {chat.type === 'group'
                  ? `Created by ${chat.createdBy} · ${chat.createdAt}`
                  : 'Direct Conversation'}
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

            {/* HUMAN MEMBERS SECTION */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold">
                  Human Members ({chat.humans.length})
                </h4>
                {chat.type === 'group' && onAddHumanMember && (
                  <button
                    onClick={onAddHumanMember}
                    className="text-primary hover:underline font-label-sm text-label-sm font-medium flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[15px]">person_add</span>
                    <span>Add Member</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {chat.humans.map((member) => (
                  <div
                    key={member.id}
                    className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container/70 flex items-center justify-between gap-2"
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
                          {member.isAdmin && (
                            <span className="px-1.5 py-0.2 rounded bg-surface-container-high text-primary font-code-sm text-[9px] font-semibold">
                              Admin
                            </span>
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
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                        title={`Call ${member.name}`}
                      >
                        <span className="material-symbols-outlined text-[16px]">call</span>
                      </button>
                      <button
                        onClick={() => onStartCall('video', [member.name])}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                        title={`Video call ${member.name}`}
                      >
                        <span className="material-symbols-outlined text-[16px]">videocam</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* WORKSPACE MCP CAPABILITIES & CONNECTIONS */}
            {connectedTools.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold">
                    Connections & Capabilities ({connectedTools.length})
                  </h4>
                  <span className="font-code-sm text-[10px] text-on-surface-variant">MCP Protocols</span>
                </div>
                <div className="space-y-2">
                  {connectedTools.map((tool) => (
                    <div
                      key={tool.id}
                      className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-7 h-7 rounded bg-surface-container-lowest flex items-center justify-center text-primary shadow-xs">
                            <span className="material-symbols-outlined text-[16px]">{tool.icon}</span>
                          </div>
                          <p className="font-medium text-body-sm text-on-surface truncate">
                            {tool.name}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px] font-semibold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          <span>Connected</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-code-sm text-[10px] text-on-surface-variant pt-1 border-t border-surface-container/60">
                        <span>{tool.desc}</span>
                        <span className="text-outline">Read-only Scope</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AI ACTIVITY & ORCHESTRATION TIMELINE */}
        {activeTab === 'activity' && (
          <div className="p-space-md space-y-space-md flex-1">
            {/* Orchestration Status Banner */}
            <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-headline-sm text-body-sm font-semibold text-on-surface flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  <span>Workspace Router</span>
                </span>
                <span className="font-code-sm text-[10px] text-primary bg-primary-container/10 px-2 py-0.5 rounded-full font-medium">
                  Autonomous · Standby
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant text-[11px] leading-relaxed">
                Background orchestration layer. Evaluates user intent, coordinates permanent agents, and activates temporary specialists when needed.
              </p>
            </div>

            {/* Activity Timeline */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider">
                  AI Activity Timeline
                </h4>
                <span className="font-code-sm text-[10px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                  Operational Log
                </span>
              </div>

              {activities.length === 0 ? (
                <div className="p-4 rounded-xl bg-surface-container-low text-center text-body-sm text-on-surface-variant text-[12px] italic">
                  No orchestration activity recorded yet. Send a message to initiate background analysis.
                </div>
              ) : (
                <div className="space-y-2 relative before:absolute before:top-2 before:bottom-2 before:left-3.5 before:w-0.5 before:bg-surface-container">
                  {activities.map((act) => {
                    const identity = getAgentVisualIdentity(
                      act.agentId,
                      act.agentId === 'workspace-router' ? 'router' : 'permanent'
                    );

                    return (
                      <div key={act.id} className="flex items-start gap-2.5 relative">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 z-10 text-xs shadow-xs"
                          style={{
                            backgroundColor: identity.avatarBg,
                            color: identity.avatarText
                          }}
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            {act.type === 'router_analyze'
                              ? 'alt_route'
                              : act.type === 'tool_use'
                              ? 'extension'
                              : act.type === 'task_complete'
                              ? 'task_alt'
                              : act.type === 'session_end'
                              ? 'check_circle'
                              : identity.icon}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 bg-surface-container-low p-2 rounded-lg border border-surface-container text-body-sm">
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span
                              className="font-semibold text-[12px] truncate"
                              style={{ color: identity.nameColor }}
                            >
                              {act.agentName || identity.name}
                            </span>
                            <span className="font-code-sm text-[10px] text-on-surface-variant/70 flex-shrink-0">
                              {act.time}
                            </span>
                          </div>
                          <p className="text-on-surface text-[11px] leading-relaxed">
                            {act.summary}
                          </p>
                          {act.toolName && (
                            <span className="inline-flex items-center gap-1 font-code-sm text-[9px] text-secondary mt-1 bg-surface-container px-1.5 py-0.5 rounded">
                              <span className="material-symbols-outlined text-[11px]">bolt</span>
                              <span>{act.toolName}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Connected Tools Available to Agents */}
            <div className="pt-2 border-t border-surface-container">
              <h4 className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider mb-2">
                Connected Tools (MCP)
              </h4>
              <p className="font-body-sm text-[11px] text-on-surface-variant mb-2">
                Tools operate autonomously in the background when invoked by agents.
              </p>
              <div className="space-y-1.5">
                {connectedTools.map((tool) => (
                  <div
                    key={tool.id}
                    className="p-2 rounded-lg bg-surface-container-low border border-surface-container flex items-center justify-between text-body-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[17px]">
                        {tool.icon}
                      </span>
                      <span className="font-medium text-on-surface text-[12px]">{tool.name}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px] font-semibold">
                      Connected
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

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
                <div className="w-10 h-10 rounded-xl bg-surface-container-high text-on-surface flex items-center justify-center flex-shrink-0 shadow-xs border border-surface-container">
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
                    Selected Workspace Agents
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
                          className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 shadow-xs"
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
                          SELECTED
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
                className="w-full mt-2 py-2 px-3 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md flex items-center justify-center gap-1.5 transition-colors border border-surface-container-high focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
              >
                <span className="material-symbols-outlined text-[17px]">settings</span>
                <span>Manage Agent Pool →</span>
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
                              className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 shadow-xs"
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
    </>
  );
}
