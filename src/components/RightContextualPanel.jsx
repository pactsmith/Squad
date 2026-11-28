import { useState, useEffect } from 'react';
import { ALL_AGENTS, EXECUTABLE_AGENTS, getAgentVisualIdentity, isExecutableAgent } from '../data/agentRegistry';
import { useChatStore } from '../data/chatStore';
import SquadGovernanceModal from './SquadGovernanceModal';
import ConnectMcpPlatformModal from './ConnectMcpPlatformModal';
import ConfirmModal from './ConfirmModal';
import { formatLastSeen } from '../data/timeUtils';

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
  const currentRole = chat?.type === 'group' && chat?.id ? store.getUserRole(chat.id) : null;
  const isOwner = currentRole === 'owner';
  const isAdminOrOwner = isOwner || currentRole === 'admin';

  const [rightDrawerWidth, setRightDrawerWidth] = useState(380);
  const [isDraggingRight, setIsDraggingRight] = useState(false);
  const [showGovernanceModal, setShowGovernanceModal] = useState(false);
  const [showConnectMcpModal, setShowConnectMcpModal] = useState(false);
  const [activeMemberMenuId, setActiveMemberMenuId] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    isDanger: false,
    onConfirm: null
  });

  // Auto-switch to 'info' if direct chat is active
  useEffect(() => {
    if (chat?.type === 'direct' && activeTab !== 'info') {
      setActiveTab('info');
    }
  }, [chat?.id, chat?.type, activeTab, setActiveTab]);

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

  if (!isOpen || !chat) return null;

  const assignedAgentIds = (chat.permanentAgentIds || []).filter(isExecutableAgent);
  const permanentAgents = assignedAgentIds.map((id) => {
    return ALL_AGENTS[id] || { id, name: id, role: 'Autonomous Specialist', icon: 'smart_toy', status: 'Online' };
  });

  const candidateAgents = EXECUTABLE_AGENTS.filter(
    (a) => a && !assignedAgentIds.includes(a.id)
  );

  const templateOnlyAgents = Object.values(ALL_AGENTS).filter(
    (a) => a && a.id !== 'workspace-router' && !isExecutableAgent(a.id)
  );

  const temporaryAgents = chat.temporaryAgents || [];
  const activities = chat.activities || [];
  const connectedTools = chat.connectedTools || chat.tools || [];

  return (
    <>
      {/* Backdrop on smaller screens */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/20 z-30 xl:hidden"
        aria-hidden="true"
      />

      <aside
        style={{ width: `${rightDrawerWidth}px` }}
        className="relative max-w-[calc(100vw-88px)] flex-shrink-0 bg-[var(--lp-bg)] border border-[var(--lp-line)] rounded-3xl h-full overflow-y-auto flex flex-col shadow-xl xl:shadow-none z-40 fixed xl:relative right-0 top-0 bottom-0 select-none"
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
        <div className="p-3 border-b border-[var(--lp-line)] flex items-center justify-between bg-[var(--lp-bg)] sticky top-0 z-10">
          <div className="flex items-center gap-1.5 p-0.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('info')}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-md transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${activeTab === 'info'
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
                  className={`px-3 py-1.5 rounded-xl font-label-md text-label-md transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${activeTab === 'activity'
                    ? 'glass-icon-btn-active font-semibold shadow-xs'
                    : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                    }`}
                >
                  <span className="material-symbols-outlined text-[16px]">insights</span>
                  <span>AI Activity</span>
                </button>
                <button
                  onClick={() => setActiveTab('agents')}
                  className={`px-3 py-1.5 rounded-xl font-label-md text-label-md transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none ${activeTab === 'agents'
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
                  : (chat.online ? 'Direct Conversation · Active Now' : `Direct Conversation · ${formatLastSeen(chat.lastSeenAt)}`)}
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 max-w-xs">
                {chat.description}
              </p>

              {chat.type === 'group' && (
                <div className="grid grid-cols-3 gap-2 w-full mt-3 pt-3 border-t border-surface-container">
                  <div className="bg-surface-container-low p-2 rounded-lg text-center">
                    <span className="font-code-md text-label-md text-primary font-bold">
                      {(chat.humans || []).length + permanentAgents.length + temporaryAgents.length}
                    </span>
                    <p className="font-code-sm text-[10px] text-on-surface-variant">Total Members</p>
                  </div>
                  <div className="bg-surface-container-low p-2 rounded-lg text-center">
                    <span className="font-code-md text-label-md text-secondary font-bold">
                      {(chat.humans || []).length}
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
                  <h4 className="font-headline-sm text-xs text-[var(--lp-ink)] font-semibold">
                    {chat.type === 'group' ? `Human Members (${(chat.humans || []).length})` : `Participants (${(chat.humans || []).length})`}
                  </h4>
                  {chat.type === 'group' && chat.governance?.adminOnlyMessaging && (
                    <span className="px-1.5 py-0.5 rounded bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border border-[var(--lp-warn)]/30 text-[9px] font-semibold">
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
                {(chat.humans || []).filter(Boolean).map((member) => {
                  const isMemberOwner = member?.id === chat.ownerId || member?.isOwner || member?.name === chat.createdBy;
                  return (
                    <div
                      key={member?.id || member?.name}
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
                                <span className="px-1.5 py-0.2 rounded bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 text-[var(--lp-warn)] text-[10px] font-medium flex items-center gap-0.5">
                                  <span className="material-symbols-outlined text-[12px]">workspace_premium</span>
                                  <span>Owner</span>
                                </span>
                              ) : member.isAdmin ? (
                                <span className="px-1.5 py-0.2 rounded bg-[var(--lp-agent-soft)] border border-[var(--lp-agent)]/30 text-[var(--lp-agent)] text-[10px] font-medium flex items-center gap-0.5">
                                  <span className="material-symbols-outlined text-[12px]">shield</span>
                                  <span>Admin</span>
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.2 rounded bg-surface-container/70 text-on-surface-variant font-code-sm text-[9px]">
                                  Member
                                </span>
                              )
                            )}
                          </div>
                          <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                            {chat.type === 'direct'
                              ? (member.online ? (
                                <span className="text-primary font-medium">Active now</span>
                              ) : (
                                formatLastSeen(member.lastSeenAt)
                              ))
                              : member.role}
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

                        {/* Self Member Action: Leave Squad (Non-owner members only) */}
                        {chat.type === 'group' && member.isSelf && !isMemberOwner && (
                          <button
                            onClick={() => {
                              setConfirmDialog({
                                isOpen: true,
                                title: 'Leave Squad',
                                message: `Are you sure you want to leave "${chat.title}"?`,
                                confirmLabel: 'Leave Squad',
                                isDanger: true,
                                onConfirm: () => {
                                  if (chat?.id) {
                                    store.removeHumanMember(chat.id, member?.id || member?.dbId);
                                  }
                                  setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
                                  onClose?.();
                                }
                              });
                            }}
                            className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-error transition-colors"
                            title="Leave squad"
                          >
                            <span className="material-symbols-outlined text-[15px]">logout</span>
                          </button>
                        )}

                        {/* Member Action Options Menu (Admins & Owner only): Strictly for group squads */}
                        {chat.type === 'group' && isAdminOrOwner && !member.isSelf && (
                          <div className="relative">
                            <button
                              onClick={() => setActiveMemberMenuId(activeMemberMenuId === member?.id ? null : member?.id)}
                              className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                              title="Member management options"
                            >
                              <span className="material-symbols-outlined text-[16px]">more_vert</span>
                            </button>

                            {activeMemberMenuId === member?.id && (
                              <div
                                className="absolute right-0 top-8 z-30 w-48 bg-[var(--lp-raised-2)] rounded-xl shadow-md border border-[var(--lp-line-2)] p-1 text-body-sm font-label-md space-y-0.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {!isMemberOwner && (
                                  <button
                                    onClick={() => {
                                      if (chat?.id) {
                                        store.setMemberAdmin(chat.id, member?.id || member?.dbId, !member?.isAdmin);
                                      }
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
                                      setActiveMemberMenuId(null);
                                      setConfirmDialog({
                                        isOpen: true,
                                        title: 'Transfer Squad Ownership',
                                        message: `Are you sure you want to transfer squad ownership of "${chat.title}" to ${member.name}? You will step down to Squad Admin.`,
                                        confirmLabel: 'Transfer Ownership',
                                        isDanger: false,
                                        onConfirm: () => {
                                          if (chat?.id) {
                                            store.transferOwnership(chat.id, member?.id || member?.dbId);
                                          }
                                          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
                                        }
                                      });
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--lp-raised)] text-[var(--lp-warn)] text-[12px] flex items-center gap-2"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
                                    <span className="whitespace-nowrap">Transfer Ownership</span>
                                  </button>
                                )}

                                {!isMemberOwner && (
                                  <button
                                    onClick={() => {
                                      setActiveMemberMenuId(null);
                                      setConfirmDialog({
                                        isOpen: true,
                                        title: 'Remove Squad Member',
                                        message: `Are you sure you want to remove ${member.name} from "${chat.title}"?`,
                                        confirmLabel: 'Remove Member',
                                        isDanger: true,
                                        onConfirm: () => {
                                          if (chat?.id) {
                                            store.removeHumanMember(chat.id, member?.id || member?.dbId);
                                          }
                                          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
                                        }
                                      });
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-error-container/40 text-error text-[12px] flex items-center gap-2 border-t border-surface-container-low"
                                  >
                                    <span className="material-symbols-outlined text-[16px]">person_remove</span>
                                    <span className="whitespace-nowrap">Remove from Squad</span>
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

            {/* WORKSPACE MCP CAPABILITIES & CONNECTIONS */}
            {chat.type === 'group' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-headline-sm text-xs text-[var(--lp-ink)] font-semibold">
                    MCP Gateways ({connectedTools.length})
                  </h4>
                  <button
                    onClick={() => setShowConnectMcpModal(true)}
                    className="glass-icon-btn px-2.5 py-1 rounded-xl text-[var(--lp-agent)] text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                    title="Connect MCP Platform"
                  >
                    <span className="material-symbols-outlined text-[15px]">add_link</span>
                    <span>Connect MCP</span>
                  </button>
                </div>

                {connectedTools.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-[var(--lp-raised)] border border-[var(--lp-line-2)] text-center space-y-2">
                    <div className="w-8 h-8 rounded-xl glass-icon-badge mx-auto text-primary flex items-center justify-center shadow-xs">
                      <span className="material-symbols-outlined text-[18px]">extension</span>
                    </div>
                    <div>
                      <p className="font-headline-sm text-body-sm font-semibold text-on-surface text-[12px]">
                        No MCP Gateways Connected
                      </p>
                      <p className="font-body-sm text-[11px] text-on-surface-variant mt-0.5">
                        Connect external tools (GitHub, PostgreSQL, Slack, etc.) for autonomous agents.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowConnectMcpModal(true)}
                      className="px-3 py-1.5 rounded-xl glass-icon-btn-active text-on-primary font-label-md text-label-sm font-semibold flex items-center gap-1.5 mx-auto shadow-xs"
                    >
                      <span className="material-symbols-outlined text-[15px]">add_link</span>
                      <span>Connect MCP</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {connectedTools.filter(Boolean).map((tool) => (
                      <div
                        key={tool.id || tool.name}
                        className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-lg glass-icon-badge flex items-center justify-center text-primary shadow-xs">
                              <span className="material-symbols-outlined text-[16px]">{tool.icon || 'extension'}</span>
                            </div>
                            <p className="font-medium text-body-sm text-on-surface truncate">
                              {tool.name}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-surface-container border border-surface-container-high text-on-surface-variant font-code-sm text-[10px] font-semibold flex items-center gap-1">
                              <span>Not connected</span>
                            </span>
                            {isAdminOrOwner && (
                              <button
                                onClick={() => store.disconnectMcpTool(chat.id, tool.id)}
                                className="w-6 h-6 rounded-md glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-error transition-colors"
                                title={`Disconnect ${tool.name}`}
                              >
                                <span className="material-symbols-outlined text-[14px]">close</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-code-sm text-[10px] text-on-surface-variant pt-1 border-t border-surface-container/60">
                          <span className="truncate">{tool.desc || tool.description}</span>
                          <span className="text-outline flex-shrink-0">{tool.scope || 'MCP Protocol'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AI ACTIVITY & ORCHESTRATION TIMELINE */}
        {activeTab === 'activity' && (
          <div className="p-space-md space-y-space-md flex-1">
            {/* Orchestration Status Banner */}
            {(() => {
              const sysHealth = store.getSystemHealth ? store.getSystemHealth() : { status: 'unknown', orchestratorStatus: 'unknown' };
              const lastRouting = chat?.lastRoutingResult;

              let dotClass = 'bg-[var(--lp-muted)]';
              let badgeText = 'Checking…';
              let descText = 'Checking AI agent orchestration connectivity…';

              if (sysHealth.status === 'unavailable' || sysHealth.orchestratorStatus === 'unavailable') {
                dotClass = 'bg-[var(--lp-danger)]';
                badgeText = 'Unavailable';
                descText = 'AI agent orchestration backend is currently unreachable. Autonomous agent responses and routing are temporarily unavailable.';
              } else if (sysHealth.status === 'healthy') {
                dotClass = 'bg-[var(--lp-ok)]';
                badgeText = 'Online · Active';
                if (lastRouting?.routingStatus === 'routed' && lastRouting?.selectedAgentIds?.length > 0) {
                  descText = `Last message routed to ${lastRouting.selectedAgentIds.join(', ')}. Intent: ${lastRouting.classification?.intent || 'query'}.`;
                } else if (lastRouting?.routingStatus === 'silenced' || lastRouting?.silenced) {
                  descText = 'Last message evaluated and silenced (reason: human conversation or no agent trigger).';
                } else if (lastRouting?.routingStatus === 'error' || lastRouting?.processingStatus === 'failed') {
                  descText = `Last routing encountered an error: ${lastRouting.errorCode || 'pipeline error'}.`;
                } else {
                  descText = `AI agent orchestration backend is connected and ready. Supported agents: ${(sysHealth.supportedAgents || ['tech-lead', 'qa-agent', 'product-mgr']).join(', ')}.`;
                }
              }

              return (
                <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-headline-sm text-body-sm font-semibold text-on-surface flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${dotClass}`} />
                      <span>Workspace Router</span>
                    </span>
                    <span className="font-code-sm text-[10px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full font-medium">
                      {badgeText}
                    </span>
                  </div>
                  <p className="text-body-sm text-on-surface-variant text-[11px] leading-relaxed">
                    {descText}
                  </p>
                </div>
              );
            })()}

            {/* Activity Timeline */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-headline-sm text-xs text-[var(--lp-ink)] font-semibold">
                  AI Activity Timeline
                </h4>
                {(() => {
                  const sysHealth = store.getSystemHealth ? store.getSystemHealth() : { status: 'unknown' };
                  const badge = sysHealth.status === 'healthy' ? 'Online' : sysHealth.status === 'unavailable' ? 'Unavailable' : 'Checking...';
                  return (
                    <span className="font-code-sm text-[10px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                      {badge}
                    </span>
                  );
                })()}
              </div>

              {activities.length === 0 ? (
                <div className="p-4 rounded-xl bg-surface-container-low text-center text-body-sm text-on-surface-variant text-[12px]">
                  {(() => {
                    const sysHealth = store.getSystemHealth ? store.getSystemHealth() : { status: 'unknown' };
                    if (sysHealth.status === 'unavailable') {
                      return 'AI orchestrator backend is unavailable. No orchestration activity can be recorded.';
                    }
                    if (sysHealth.status === 'healthy') {
                      return 'No orchestration activity recorded yet in this channel. Send a message or @mention an agent to see live deliberation events.';
                    }
                    return 'Checking AI orchestration status...';
                  })()}
                </div>
              ) : (
                <div className="space-y-2 relative before:absolute before:top-2 before:bottom-2 before:left-3.5 before:w-0.5 before:bg-surface-container">
                  {activities.filter(Boolean).map((act) => {
                    const actAgentId = act.agentId || 'workspace-router';
                    const identity = getAgentVisualIdentity(
                      actAgentId,
                      actAgentId === 'workspace-router' ? 'router' : 'permanent'
                    );

                    return (
                      <div key={act.id || Math.random()} className="flex items-start gap-2.5 relative">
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
              <div className="flex items-center justify-between mb-1.5">
                <h4 className="font-headline-sm text-xs text-[var(--lp-ink)] font-semibold">
                  Connected Tools (MCP)
                </h4>
                <button
                  onClick={() => setShowConnectMcpModal(true)}
                  className="font-code-sm text-[11px] text-primary hover:underline flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[13px]">add</span>
                  <span>Connect</span>
                </button>
              </div>
              <p className="font-body-sm text-[11px] text-on-surface-variant mb-2">
                Tools operate autonomously in the background when invoked by agents.
              </p>
              {connectedTools.length === 0 ? (
                <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container text-center space-y-1.5">
                  <p className="font-body-sm text-[11px] text-on-surface-variant">
                    No MCP tools connected yet for agents in this squad.
                  </p>
                  <button
                    onClick={() => setShowConnectMcpModal(true)}
                    className="px-2.5 py-1 rounded-lg glass-icon-btn-active text-on-primary text-[11px] font-semibold inline-flex items-center gap-1 shadow-xs"
                  >
                    <span className="material-symbols-outlined text-[13px]">add_link</span>
                    <span>Connect MCP</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {connectedTools.filter(Boolean).map((tool) => (
                    <div
                      key={tool.id || tool.name}
                      className="p-2 rounded-lg bg-surface-container-low border border-surface-container flex items-center justify-between text-body-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[17px]">
                          {tool.icon || 'extension'}
                        </span>
                        <span className="font-medium text-on-surface text-[12px]">{tool.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-code-sm text-[10px] font-semibold">
                        Not connected
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: AGENTS (ACTIVE AGENTS & ORCHESTRATION POOL) */}
        {activeTab === 'agents' && (
          <div className="p-space-md space-y-space-md flex-1 overflow-y-auto">
            {/* AI TEAM Header & Workspace Router Summary */}
            {(() => {
              const sysHealth = store.getSystemHealth ? store.getSystemHealth() : { status: 'unknown', orchestratorStatus: 'unknown' };
              const isHealthy = sysHealth.status === 'healthy' || sysHealth.orchestratorStatus === 'online';
              const isUnavail = sysHealth.status === 'unavailable' || sysHealth.orchestratorStatus === 'unavailable';

              const teamDot = isHealthy ? 'bg-[var(--lp-ok)] motion-safe:animate-pulse' : isUnavail ? 'bg-[var(--lp-danger)]' : 'bg-[var(--lp-warn)]';
              const teamStatus = isHealthy ? 'AI Online · Active' : isUnavail ? 'AI Unavailable' : 'Connecting…';

              return (
                <div className="p-3.5 rounded-2xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--lp-muted)] font-semibold">
                      AI AGENTS &amp; Orchestration
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--lp-raised)] text-[var(--lp-muted)] font-code-sm text-[10px] font-semibold flex items-center gap-1.5 border border-[var(--lp-line-2)]">
                      <span className={`w-1.5 h-1.5 rounded-full ${teamDot}`} />
                      <span>{teamStatus}</span>
                    </span>
                  </div>

                  {/* Workspace Router Card */}
                  <div className="flex items-start gap-3 pt-1">
                    <div className="w-10 h-10 rounded-xl bg-[var(--lp-raised)] border border-[var(--lp-line-2)] text-[var(--lp-agent)] flex items-center justify-center flex-shrink-0 shadow-xs">
                      <span className="material-symbols-outlined text-[22px]">hub</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-headline-sm text-xs font-semibold text-[var(--lp-ink)]">
                          Workspace Router
                        </h4>
                        <span className={`px-1.5 py-0.5 rounded font-code-sm text-[9px] font-semibold ${isHealthy ? 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border border-[var(--lp-ok)]/30' : 'bg-[var(--lp-raised)] text-[var(--lp-muted)] border border-[var(--lp-line)]'
                          }`}>
                          {isHealthy ? 'ROUTER · ONLINE' : 'ROUTER'}
                        </span>
                      </div>
                      <p className="font-body-sm text-[11px] text-[var(--lp-muted)] mt-0.5">
                        {isHealthy
                          ? 'Autonomous turn-taking orchestrator routes messages to specialists.'
                          : isUnavail
                            ? 'AI agent orchestration backend is currently unreachable.'
                            : 'Checking orchestrator connectivity…'}
                      </p>
                      <p className="font-code-sm text-[10px] text-[var(--lp-muted)] mt-1 font-medium">
                        {permanentAgents.length} agent{permanentAgents.length === 1 ? '' : 's'} assigned to this squad
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* SECTION 1: PERMANENT AGENT POOL */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-headline-sm text-xs text-[var(--lp-ink)] font-semibold">
                    Assigned Agents
                  </h4>
                  <p className="text-[11px] text-[var(--lp-muted)]">
                    Specialists participating in squad orchestration
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-code-sm text-[11px] text-on-surface-variant font-semibold">
                    {permanentAgents.length} active
                  </span>
                  <button
                    type="button"
                    onClick={onOpenManagePool}
                    className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary font-label-sm text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Manage agent pool"
                  >
                    <span className="material-symbols-outlined text-[14px]">add</span>
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {permanentAgents.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container text-center space-y-2">
                  <p className="font-medium text-body-sm text-on-surface text-[12px]">
                    No agents assigned to this squad yet.
                  </p>
                  <p className="text-body-sm text-on-surface-variant text-[11px]">
                    Add agents like Tech Lead, QA Agent, or Product Manager to enable automated team collaboration.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenManagePool}
                    className="px-3 py-1.5 rounded-xl bg-primary text-on-primary font-label-md text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs hover:bg-primary-container transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">add</span>
                    <span>Assign Agents</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {permanentAgents.filter(Boolean).map((agent) => {
                    const agentId = agent?.id || 'backend-eng';
                    const identity = getAgentVisualIdentity(agentId, 'permanent');
                    const sysHealth = store.getSystemHealth ? store.getSystemHealth() : { status: 'unknown' };
                    const isHealthy = sysHealth.status === 'healthy' || sysHealth.orchestratorStatus === 'online';
                    const isExecutable = isExecutableAgent(agentId) || (sysHealth.supportedAgents || []).includes(agentId);
                    const isLiveOnline = isHealthy && isExecutable;

                    return (
                      <div
                        key={agentId}
                        className="p-2.5 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] flex items-center justify-between gap-2.5 transition-colors duration-150"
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
                              {agent?.icon || identity.icon}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h5
                                className="font-headline-sm text-body-sm font-semibold truncate"
                                style={{ color: identity.nameColor }}
                              >
                                {agent?.name || identity.name}
                              </h5>
                            </div>
                            <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                              {agent?.role || 'Autonomous Specialist'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <div className="flex flex-col items-end gap-0.5">
                            {isLiveOnline ? (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold flex items-center gap-1 bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border border-[var(--lp-ok)]/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-ok)] animate-pulse motion-reduce:animate-none" />
                                <span>ONLINE</span>
                              </span>
                            ) : sysHealth.status === 'unavailable' || sysHealth.orchestratorStatus === 'unavailable' ? (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold flex items-center gap-1 bg-[var(--lp-danger-soft)] text-[var(--lp-danger)] border border-[var(--lp-danger)]/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-danger)]" />
                                <span>OFFLINE</span>
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold flex items-center gap-1 bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border border-[var(--lp-warn)]/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-warn)] animate-pulse motion-reduce:animate-none" />
                                <span>STANDBY</span>
                              </span>
                            )}
                            <span className="font-code-sm text-[10px] text-on-surface-variant">
                              {isLiveOnline ? 'Ready to respond' : sysHealth.status === 'unavailable' ? 'Unavailable' : 'Connecting...'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDialog({
                                isOpen: true,
                                title: 'Remove Agent',
                                message: `Remove ${agent?.name || identity.name} from "${chat.title}"?`,
                                confirmLabel: 'Remove',
                                isDanger: true,
                                onConfirm: () => {
                                  store.removePermanentAgent(chat.id, agentId);
                                  setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
                                }
                              });
                            }}
                            className="w-7 h-7 rounded-lg glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-error transition-colors cursor-pointer"
                            title={`Remove ${agent?.name || identity.name}`}
                          >
                            <span className="material-symbols-outlined text-[16px]">close</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Administrative action: Manage Agent Pool */}
              <button
                onClick={onOpenManagePool}
                className="w-full mt-2 py-2 px-3 rounded-xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-agent)] border border-[var(--lp-line-2)] font-medium text-xs flex items-center justify-center gap-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">settings</span>
                <span className="whitespace-nowrap">Manage Agent Pool &amp; Settings</span>
              </button>
            </div>

            {/* SECTION 2: AVAILABLE AGENTS TO ADD DIRECTLY */}
            {candidateAgents.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-surface-container">
                <div className="flex items-center justify-between">
                  <h4 className="font-headline-sm text-xs text-[var(--lp-muted)] font-semibold">
                    Available Agents to Add ({candidateAgents.length})
                  </h4>
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {candidateAgents.map((agent) => {
                    const identity = getAgentVisualIdentity(agent.id, 'permanent');
                    const sysHealth = store.getSystemHealth ? store.getSystemHealth() : { status: 'unknown' };
                    const isHealthy = sysHealth.status === 'healthy' || sysHealth.orchestratorStatus === 'online';
                    const isExec = isExecutableAgent(agent.id) || (sysHealth.supportedAgents || []).includes(agent.id);

                    return (
                      <div
                        key={agent.id}
                        className="p-2 rounded-xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] border border-[var(--lp-line)] flex items-center justify-between gap-2 transition-colors duration-150"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-7 h-7 rounded-lg glass-icon-badge flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
                          >
                            <span className="material-symbols-outlined text-[15px]">{agent.icon}</span>
                          </div>
                          <div className="min-w-0">
                            <span className="font-headline-sm text-xs font-semibold text-on-surface truncate block">
                              {agent.name}
                            </span>
                            <span className="font-code-sm text-[10px] text-on-surface-variant truncate block">
                              {isExec && isHealthy ? '● Executable Runner' : agent.role}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => store.addPermanentAgent(chat.id, agent.id)}
                          className="px-2 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary font-label-sm text-[11px] font-semibold flex items-center gap-1 transition-colors flex-shrink-0 cursor-pointer"
                          title={`Add ${agent.name} to this squad`}
                        >
                          <span className="material-symbols-outlined text-[13px]">add</span>
                          <span>Add</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SECTION 2b: TEMPLATE CATALOG (PREVIEW ONLY) */}
            {templateOnlyAgents.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-surface-container">
                <div className="flex items-center justify-between">
                  <h4 className="font-headline-sm text-xs text-[var(--lp-muted)] font-semibold">
                    Catalog Templates ({templateOnlyAgents.length})
                  </h4>
                  <span className="text-[10px] text-on-surface-variant/80">Preview only</span>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {templateOnlyAgents.map((agent) => {
                    const identity = getAgentVisualIdentity(agent.id, 'permanent');
                    return (
                      <div
                        key={agent.id}
                        className="p-2 rounded-xl bg-surface-container-lowest/60 border border-surface-container/40 flex items-center justify-between gap-2 opacity-75"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-7 h-7 rounded-lg glass-icon-badge flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
                          >
                            <span className="material-symbols-outlined text-[15px]">{agent.icon}</span>
                          </div>
                          <div className="min-w-0">
                            <span className="font-headline-sm text-xs font-semibold text-on-surface truncate block">
                              {agent.name}
                            </span>
                            <span className="font-code-sm text-[10px] text-on-surface-variant truncate block">
                              {agent.role}
                            </span>
                          </div>
                        </div>

                        <span className="px-2 py-0.5 rounded text-[9px] font-medium bg-surface-container text-on-surface-variant border border-surface-container-high flex-shrink-0">
                          Template
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SECTION 3: TEMPORARY SPECIALISTS */}
            <div className="space-y-2 pt-2 border-t border-surface-container">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-headline-sm text-xs text-[var(--lp-ink)] font-semibold">
                    Specialists
                  </h4>
                  <p className="text-[11px] text-[var(--lp-muted)]">
                    On-demand specialists invoked during deliberation
                  </p>
                </div>
              </div>

              {temporaryAgents.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-center space-y-1">
                  <p className="font-medium text-[var(--lp-ink)] text-[12px]">
                    No temporary specialists currently attached.
                  </p>
                  <p className="text-[var(--lp-muted)] text-[11px]">
                    Specialists can be invoked on-demand via mentions or workflow steps.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {temporaryAgents.filter(Boolean).map((spec) => {
                    const specId = spec?.id || 'specialist';
                    const identity = getAgentVisualIdentity(specId, 'temporary');
                    return (
                      <div
                        key={specId}
                        className="p-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line-2)] shadow-xs space-y-2"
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
                                {spec?.icon || identity.icon}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <h5
                                className="font-headline-sm text-body-sm font-semibold truncate"
                                style={{ color: identity.nameColor }}
                              >
                                {spec?.name || identity.name}
                              </h5>
                              <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                                {spec?.role || 'Specialist'}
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
                          <span className="text-[var(--lp-muted)] flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-ok)]" />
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

      {/* CONNECT MCP PLATFORM MODAL (Squad groups only) */}
      {showConnectMcpModal && chat.type === 'group' && (
        <ConnectMcpPlatformModal
          chat={chat}
          onClose={() => setShowConnectMcpModal(false)}
        />
      )}

      {/* SQUAD GOVERNANCE & POLICIES MODAL (Squad groups only) */}
      {showGovernanceModal && chat.type === 'group' && (
        <SquadGovernanceModal
          chat={chat}
          onClose={() => setShowGovernanceModal(false)}
        />
      )}

      {/* IN-APP CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        isDanger={confirmDialog.isDanger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />
    </>
  );
}
