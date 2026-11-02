import { useState } from 'react';
import { ALL_AGENTS, getAgentVisualIdentity } from '../data/agentRegistry';
import { useChatStore } from '../data/chatStore';

export default function ManageAgentPoolModal({ chat, onClose, onSave }) {
  const store = useChatStore();
  const userRole = chat?.id ? store.getUserRole(chat.id) : null;
  const isOwner = userRole === 'owner';
  const isAdmin = userRole === 'admin';
  const isAdminOrOwner = isOwner || isAdmin;

  const currentPermanentIds = chat?.permanentAgentIds || [];
  const [selectedIds, setSelectedIds] = useState([...currentPermanentIds]);

  if (!chat || chat.type === 'direct') return null;

  const toggleAgent = (agentId) => {
    if (!isAdminOrOwner) return;
    setSelectedIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  };

  // Filter all known agents except router
  const allCandidateAgents = Object.values(ALL_AGENTS).filter(
    (agent) => agent?.id && agent.id !== 'workspace-router'
  );

  const permanentList = allCandidateAgents.filter((agent) => agent && selectedIds.includes(agent.id));
  const availableList = allCandidateAgents.filter((agent) => agent && !selectedIds.includes(agent.id));

  const handleSave = () => {
    if (!isAdminOrOwner) return;
    onSave(selectedIds);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-2xl border border-surface-container-high space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-surface-container pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[20px]">manage_accounts</span>
            </div>
            <div>
              <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                Manage Workspace Agents
              </h3>
              <p className="font-code-sm text-[11px] text-on-surface-variant">
                {chat.title} · Router Workforce Selection
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* Informative Guidance */}
        {!isAdminOrOwner ? (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <span className="material-symbols-outlined text-[18px] text-amber-600 flex-shrink-0">shield</span>
            <p>
              <strong>Read-Only Mode:</strong> Autonomous agent workforce routing is restricted to Squad Admins and the Squad Owner.
            </p>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex items-start gap-2.5 text-body-sm">
            <span className="material-symbols-outlined text-primary text-[18px] mt-0.5">info</span>
            <p className="text-on-surface-variant text-[12px] leading-relaxed">
              Selected workspace agents receive priority when the Workspace Router needs their capability. Selected agents remain Available in the workspace pool until a task is dispatched; selection does not imply continuous background execution.
            </p>
          </div>
        )}

        {/* Content lists */}
        <div className="max-h-[380px] overflow-y-auto space-y-4 pr-1">
          {/* Permanent Agents (Checked) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider">
                Selected Agents ({permanentList.length})
              </span>
              <span className="font-code-sm text-[11px] text-primary bg-primary-container/10 px-2 py-0.5 rounded-full font-medium">
                Selected · Router Pool
              </span>
            </div>

            {permanentList.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant text-[12px] p-3 rounded-xl bg-surface-container-low text-center italic">
                No permanent agents configured. Select from available agents below.
              </p>
            ) : (
              <div className="space-y-2">
                {permanentList.map((agent) => {
                  const identity = getAgentVisualIdentity(agent.id, 'permanent');
                  return (
                    <div
                      key={agent.id}
                      onClick={() => toggleAgent(agent.id)}
                      className="p-3 rounded-xl bg-surface-container-low/70 border border-primary/30 flex items-center justify-between gap-3 cursor-pointer hover:bg-surface-container transition-all"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-xl glass-icon-badge flex items-center justify-center flex-shrink-0 shadow-xs"
                          style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
                        >
                          <span className="material-symbols-outlined text-[17px]">{agent.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">
                              {agent.name}
                            </span>
                            <span
                              className="px-1.5 py-0.2 rounded text-[9px] font-semibold"
                              style={{ backgroundColor: identity.badgeBg, color: identity.badgeText }}
                            >
                              SELECTED
                            </span>
                          </div>
                          <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                            {agent.role} · <span className="text-primary font-medium">Available</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="w-5 h-5 rounded-md bg-primary text-on-primary flex items-center justify-center text-xs shadow-xs">
                          <span className="material-symbols-outlined text-[15px]">check</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Available Candidate Agents (Unchecked) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-headline-sm text-label-md text-on-surface-variant font-semibold uppercase tracking-wider">
                Available Candidate Agents ({availableList.length})
              </span>
              <span className="font-code-sm text-[10px] text-on-surface-variant">
                Click to add to pool
              </span>
            </div>

            <div className="space-y-2">
              {availableList.map((agent) => {
                const identity = getAgentVisualIdentity(agent.id, 'permanent');
                return (
                  <div
                    key={agent.id}
                    onClick={() => toggleAgent(agent.id)}
                    className="p-3 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low border border-surface-container flex items-center justify-between gap-3 cursor-pointer transition-all opacity-85 hover:opacity-100"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl glass-icon-badge flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
                      >
                        <span className="material-symbols-outlined text-[17px]">{agent.icon}</span>
                      </div>
                      <div className="min-w-0">
                        <span className="font-headline-sm text-body-sm font-medium text-on-surface truncate block">
                          {agent.name}
                        </span>
                        <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                          {agent.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="w-5 h-5 rounded-md border border-surface-container-high text-on-surface-variant/40 flex items-center justify-center text-xs">
                        <span className="material-symbols-outlined text-[14px]">add</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer controls */}
        <div className="flex items-center justify-between pt-3 border-t border-surface-container">
          <span className="font-code-sm text-[11px] text-on-surface-variant">
            {selectedIds.length} agents selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-surface-container text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
            >
              {isAdminOrOwner ? 'Cancel' : 'Close'}
            </button>
            {isAdminOrOwner && (
              <button
                onClick={handleSave}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
              >
                Save Changes
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
