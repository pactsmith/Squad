import { useState } from 'react';
import { ALL_AGENTS, getAgentVisualIdentity } from '../data/agentRegistry.js';
import { useChatStore } from '../data/chatStore.js';

export default function ManageAgentPoolModal({ chat, onClose, onSave }) {
  if (!chat || chat.type === 'direct') return null;
  const store = useChatStore();
  const userRole = store.getUserRole(chat.id);
  const isOwner = userRole === 'owner';
  const isAdmin = userRole === 'admin';
  const isAdminOrOwner = isOwner || isAdmin;

  const [activeTab, setActiveTab] = useState('permanent'); // 'permanent' | 'specialists'
  const currentPermanentIds = chat.permanentAgentIds || [];
  const [selectedIds, setSelectedIds] = useState([...currentPermanentIds]);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [showToast, setShowToast] = useState(false);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2400);
  };

  // Toggle agent in permanent pool selection
  const toggleAgent = (agentId) => {
    if (!isAdminOrOwner) {
      triggerToast('Permission Denied: Only Admins can modify the permanent pool.');
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  };

  // Filter candidate agents
  const allCandidateAgents = Object.values(ALL_AGENTS).filter(
    (agent) => agent.id !== 'workspace-router'
  );

  // Separate into candidates for permanent pool vs dedicated specialists
  const permanentCandidates = allCandidateAgents.filter(
    (agent) => agent.type === 'permanent' || selectedIds.includes(agent.id)
  );

  const standbySpecialists = allCandidateAgents.filter(
    (agent) => agent.type === 'temporary' || !selectedIds.includes(agent.id)
  );

  const activeTemporaryIds = (chat.temporaryAgents || []).map((a) => a.id);

  const handleSave = () => {
    if (!isAdminOrOwner) return;
    const success = store.updatePermanentPool ? store.updatePermanentPool(chat.id, selectedIds) : true;
    if (onSave) onSave(selectedIds);
    if (success !== false) {
      triggerToast('Permanent Agent Pool updated successfully.');
      setTimeout(onClose, 300);
    }
  };

  const handleSummonSpecialist = (specialistId) => {
    if (!isAdminOrOwner) {
      triggerToast('Permission Denied: Only Admins can manually invoke specialists.');
      return;
    }
    const success = store.summonTemporarySpecialist(chat.id, specialistId, 'Ad-hoc admin consultation');
    if (success) {
      triggerToast(`Invoked ${ALL_AGENTS[specialistId]?.name || specialistId} on-demand.`);
    }
  };

  const handleDismissSpecialist = (specialistId) => {
    if (!isAdminOrOwner) {
      triggerToast('Permission Denied: Only Admins can dismiss specialists.');
      return;
    }
    const success = store.dismissSpecialist(chat.id, specialistId);
    if (success) {
      triggerToast(`Terminated ${ALL_AGENTS[specialistId]?.name || specialistId} session.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-surface-container-lowest rounded-2xl max-w-xl w-full p-space-md sm:p-space-lg shadow-2xl border border-surface-container-high space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-surface-container pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[22px]">smart_toy</span>
            </div>
            <div>
              <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold flex items-center gap-2">
                <span>Manage AI Team</span>
                <span className="font-code-sm text-[10px] px-2 py-0.5 rounded-full bg-surface-container font-medium text-on-surface-variant">
                  {isAdminOrOwner ? (isOwner ? '👑 Owner' : '🛡️ Admin') : '🔒 Read-Only'}
                </span>
              </h3>
              <p className="font-code-sm text-[11px] text-on-surface-variant">
                {chat.title} · Router Workforce Roster & Standby Specialists
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
            title="Close modal"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* Informative Guidance & RBAC Guard Banner */}
        {!isAdminOrOwner ? (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <span className="material-symbols-outlined text-[18px] text-amber-600 flex-shrink-0">shield</span>
            <p>
              <strong>Read-Only Mode:</strong> Autonomous agent workforce configuration is strictly restricted to Squad Admins and the Squad Owner.
            </p>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex items-start gap-2.5 text-body-sm">
            <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 flex-shrink-0">info</span>
            <p className="text-on-surface-variant text-[12px] leading-relaxed">
              <strong>Permanent</strong> describes workspace membership and routing priority—not a continuously running process. Configured agents remain on standby until invoked by the Router.
            </p>
          </div>
        )}

        {/* Tab Switcher & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 border-b border-surface-container pb-2">
          <div className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('permanent')}
              className={`px-3 py-1.5 rounded-lg font-label-md text-label-sm font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'permanent'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">verified</span>
              <span>Permanent Pool ({selectedIds.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('specialists')}
              className={`px-3 py-1.5 rounded-lg font-label-md text-label-sm font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'specialists'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">schema</span>
              <span>Specialist Catalog ({standbySpecialists.length})</span>
            </button>
          </div>

          <div className="relative">
            <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[16px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search agent capabilities..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-surface-container-low border border-surface-container font-body-sm text-[12px] text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-1 focus:ring-primary w-full sm:w-48"
            />
          </div>
        </div>

        {/* Tab 1: Permanent Agent Pool */}
        {activeTab === 'permanent' && (
          <div className="max-h-[340px] overflow-y-auto space-y-2 pr-1">
            {permanentCandidates
              .filter((agent) =>
                agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                agent.role.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((agent) => {
                const isSelected = selectedIds.includes(agent.id);
                const identity = getAgentVisualIdentity(agent.id, 'permanent');

                return (
                  <div
                    key={agent.id}
                    onClick={() => toggleAgent(agent.id)}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                      isAdminOrOwner ? 'cursor-pointer' : 'cursor-default'
                    } ${
                      isSelected
                        ? 'bg-surface-container-low/80 border-primary/40 shadow-xs'
                        : 'bg-surface-container-lowest hover:bg-surface-container-low/40 border-surface-container opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl glass-icon-badge flex items-center justify-center flex-shrink-0 shadow-xs"
                        style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
                      >
                        <span className="material-symbols-outlined text-[18px]">{agent.icon}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">
                            {agent.name}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[9px] font-semibold flex items-center gap-1"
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
                        </div>
                        <p className="font-body-sm text-[11px] text-on-surface-variant truncate mt-0.5">
                          {agent.role}
                        </p>
                        {agent.supportedTools && (
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            {agent.supportedTools.map((tool) => (
                              <span
                                key={tool}
                                className="font-code-sm text-[9px] px-1.5 py-0.2 rounded bg-surface-container text-on-surface-variant font-medium"
                              >
                                {tool}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={!isAdminOrOwner}
                        onChange={() => toggleAgent(agent.id)}
                        className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer disabled:opacity-40"
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {/* Tab 2: Standby Specialist Catalog */}
        {activeTab === 'specialists' && (
          <div className="max-h-[340px] overflow-y-auto space-y-2.5 pr-1">
            <div className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container text-body-sm text-[11px] text-on-surface-variant">
              💡 <strong>On-Demand Specialist Policy:</strong> Specialists are invoked automatically by the Router when the permanent pool lacks a capability. They send a single verified response with a <code className="font-code-sm text-primary">SPECIALIST</code> badge and automatically leave the session.
            </div>

            {standbySpecialists
              .filter((specialist) =>
                specialist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                specialist.role.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((specialist) => {
                const isActive = activeTemporaryIds.includes(specialist.id);
                const identity = getAgentVisualIdentity(specialist.id, 'temporary');

                return (
                  <div
                    key={specialist.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                      isActive
                        ? 'bg-teal-500/10 border-teal-500/30'
                        : 'bg-surface-container-lowest border-surface-container'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl glass-icon-badge flex items-center justify-center flex-shrink-0 shadow-xs"
                        style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
                      >
                        <span className="material-symbols-outlined text-[18px]">{specialist.icon}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">
                            {specialist.name}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[9px] font-semibold flex items-center gap-1"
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
                          {isActive && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-100 text-emerald-800 font-bold uppercase tracking-wider">
                              Active in Session
                            </span>
                          )}
                        </div>
                        <p className="font-body-sm text-[11px] text-on-surface-variant truncate mt-0.5">
                          {specialist.role}
                        </p>
                        <p className="font-body-sm text-[10px] text-on-surface-variant/80 line-clamp-1 mt-0.5">
                          {specialist.description}
                        </p>
                      </div>
                    </div>

                    {isAdminOrOwner && (
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isActive ? (
                          <button
                            onClick={() => handleDismissSpecialist(specialist.id)}
                            className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-label-md text-[11px] font-semibold transition-all"
                            title="End temporary session"
                          >
                            Dismiss
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSummonSpecialist(specialist.id)}
                            className="px-2.5 py-1 rounded-lg glass-icon-btn text-primary font-label-md text-[11px] font-semibold flex items-center gap-1 transition-all"
                            title="Invoke specialist for consultation"
                          >
                            <span className="material-symbols-outlined text-[14px]">bolt</span>
                            <span>Summon</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}

        {/* Footer controls */}
        <div className="flex items-center justify-between pt-3 border-t border-surface-container">
          <div className="font-code-sm text-[11px] text-on-surface-variant">
            <span>{selectedIds.length} permanent agents</span>
            <span className="mx-1.5">·</span>
            <span>{standbySpecialists.length} available specialists</span>
          </div>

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
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">save</span>
                <span>Save Roster</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Floating Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#18181b] text-zinc-100 px-4 py-2 rounded-xl shadow-2xl border border-zinc-700/80 text-xs font-medium flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <span className="material-symbols-outlined text-[16px] text-emerald-400">info</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
