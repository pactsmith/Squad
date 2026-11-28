import { useEffect, useState } from 'react';
import { ALL_AGENTS, EXECUTABLE_AGENTS, isExecutableAgent, getAgentVisualIdentity } from '../data/agentRegistry';
import { apiService } from '../data/apiService';
import { useChatStore } from '../data/chatStore';

export const LIVE_ORCHESTRATION_AGENT_IDS = ['tech-lead', 'qa-agent', 'product-mgr'];
export const CHATTINESS_LEVELS = ['silent', 'balanced', 'proactive'];

function buildInitialSettingsMap(rows = []) {
  const map = {};
  for (const id of LIVE_ORCHESTRATION_AGENT_IDS) {
    map[id] = { agent_id: id, enabled: true, chattiness: 'balanced' };
  }
  for (const row of rows || []) {
    if (row?.agent_id && map[row.agent_id]) {
      map[row.agent_id] = {
        agent_id: row.agent_id,
        enabled: Boolean(row.enabled),
        chattiness: CHATTINESS_LEVELS.includes(row.chattiness) ? row.chattiness : 'balanced'
      };
    }
  }
  return map;
}

export default function ManageAgentPoolModal({
  chat,
  onClose,
  onSave,
  currentUser = null,
  isAdminOrOwner: propIsAdminOrOwner = null,
  initialOrchestrationSettings = null,
  initialSettingsMissing = false,
  initialSettingsError = null
}) {
  const store = useChatStore();
  const effectiveUserId = currentUser?.id || store.getActiveUser()?.id;
  const userRole = chat?.id ? store.getUserRole(chat.id, effectiveUserId) : null;
  const isOwner = userRole === 'owner';
  const isAdmin = userRole === 'admin';
  const isAdminOrOwner = propIsAdminOrOwner !== null
    ? propIsAdminOrOwner
    : (isOwner || isAdmin || (chat?.humans || []).length <= 1 || chat?.governance?.allowMemberAgentInvoking !== false);

  const currentPermanentIds = chat?.permanentAgentIds || [];
  const [selectedIds, setSelectedIds] = useState([...currentPermanentIds]);
  const [orchestrationSettings, setOrchestrationSettings] = useState(() =>
    buildInitialSettingsMap(initialOrchestrationSettings || [])
  );
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsTableMissing, setSettingsTableMissing] = useState(Boolean(initialSettingsMissing));
  const [settingsError, setSettingsError] = useState(initialSettingsError);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!chat?.id || chat.type === 'direct' || initialOrchestrationSettings !== null) return;
    let isMounted = true;
    setIsLoadingSettings(true);
    setSettingsError(null);
    setSettingsTableMissing(false);

    apiService.agents
      ?.getSquadAgentSettings?.(chat.id)
      ?.then(({ data, error, tableMissing }) => {
        if (!isMounted) return;
        setIsLoadingSettings(false);
        if (tableMissing) {
          setSettingsTableMissing(true);
          return;
        }
        if (error) {
          setSettingsError(error);
          return;
        }
        setOrchestrationSettings(buildInitialSettingsMap(data || []));
      })
      ?.catch((err) => {
        if (!isMounted) return;
        setIsLoadingSettings(false);
        setSettingsError(err?.message || 'Unable to load squad agent settings');
      });

    return () => {
      isMounted = false;
    };
  }, [chat?.id, chat?.type, initialOrchestrationSettings]);

  if (!chat || chat.type === 'direct') return null;

  const toggleAgent = (agentId) => {
    setSelectedIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  };

  const updateOrchestrationSetting = (agentId, patch) => {
    if (!isAdminOrOwner || settingsTableMissing || isSavingSettings) return;
    setSettingsDirty(true);
    setSettingsError(null);
    setOrchestrationSettings((prev) => ({
      ...prev,
      [agentId]: {
        ...(prev[agentId] || { agent_id: agentId, enabled: true, chattiness: 'balanced' }),
        ...patch
      }
    }));
  };

  // Only executable agents with backend runners can be added to the squad pool
  const allCandidateAgents = EXECUTABLE_AGENTS;

  const permanentList = allCandidateAgents.filter((agent) => agent && selectedIds.includes(agent.id));
  const availableList = allCandidateAgents.filter((agent) => agent && !selectedIds.includes(agent.id));

  const handleSave = async () => {
    if (isSavingSettings) return;
    setSettingsError(null);

    if (!settingsTableMissing && settingsDirty && apiService.agents?.upsertSquadAgentSettings) {
      setIsSavingSettings(true);
      const list = LIVE_ORCHESTRATION_AGENT_IDS.map((id) => orchestrationSettings[id]);
      const { error, tableMissing } = await apiService.agents.upsertSquadAgentSettings(chat.id, list);
      setIsSavingSettings(false);
      if (tableMissing) {
        setSettingsTableMissing(true);
      }
      if (error && !tableMissing) {
        setSettingsError(error);
      }
    }

    const validSelectedIds = selectedIds.filter(isExecutableAgent);
    onSave(validSelectedIds);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="lp-rv-card rounded-2xl max-w-lg w-full p-space-lg border border-[var(--rv-rim)] space-y-4"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--lp-line)] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl glass-icon-badge text-[var(--lp-agent)] flex items-center justify-center shadow-xs" aria-hidden="true">
              <span className="material-symbols-outlined text-[20px]">manage_accounts</span>
            </span>
            <div>
              <h3 className="font-headline-md text-base text-[var(--lp-ink)] font-semibold">
                Manage Workspace Agents
              </h3>
              <p className="text-[11px] text-[var(--lp-muted)]">
                {chat.title} · Orchestration Settings &amp; Display Templates
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Manage Workspace Agents modal"
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:outline-none"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* Informative Guidance */}
        <div className="p-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] flex items-start gap-2.5 text-xs">
          <span className="material-symbols-outlined text-[var(--lp-agent)] text-[18px] mt-0.5">smart_toy</span>
          <p className="text-[var(--lp-muted)] text-[12px] leading-relaxed">
            Select specialists to include in this squad’s orchestration pool. Active agents automatically participate when addressed with mentions or matching relevant domain problems.
          </p>
        </div>

        {/* Content lists */}
        <div className="max-h-[400px] overflow-y-auto space-y-4 pr-1">
          {/* Orchestration Settings (squad_agent_settings) */}
          <div className="space-y-2 pb-3 border-b border-[var(--lp-line)]">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--lp-ink)] font-semibold">
                Squad Agent Settings
              </span>
              <span className="text-[10px] text-[var(--lp-muted)]">
                {isLoadingSettings ? 'Loading…' : settingsTableMissing ? 'Table missing' : 'Owners/Admins only'}
              </span>
            </div>

            {settingsTableMissing && (
              <div className="p-2.5 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[11px] text-[var(--lp-muted)]">
                The <code>squad_agent_settings</code> table is not deployed on this database yet. Apply proposed migrations 013 and 014 to persist settings.
              </div>
            )}

            {settingsError && (
              <div className="p-2.5 rounded-xl bg-[var(--lp-danger-soft)] border border-[var(--lp-danger)]/30 text-[11px] text-[var(--lp-danger)]">
                {settingsError}
              </div>
            )}

            <div className="space-y-2">
              {LIVE_ORCHESTRATION_AGENT_IDS.map((agentId) => {
                const agent = ALL_AGENTS[agentId];
                const identity = getAgentVisualIdentity(agentId, 'permanent');
                const setting = orchestrationSettings[agentId] || {
                  agent_id: agentId,
                  enabled: true,
                  chattiness: 'balanced'
                };
                const disabledControls = !isAdminOrOwner || settingsTableMissing || isSavingSettings;

                return (
                  <div
                    key={agentId}
                    className="p-2.5 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl glass-icon-badge flex items-center justify-center flex-shrink-0 shadow-xs"
                        style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          {agent?.icon || identity.icon}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="font-headline-sm text-xs font-semibold text-[var(--lp-ink)] truncate block">
                          {agent?.name || agentId}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--lp-muted)]">
                          {agentId}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--lp-ink-2)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(setting.enabled)}
                          disabled={disabledControls}
                          aria-label={`Enable ${agent?.name || agentId}`}
                          onChange={(e) =>
                            updateOrchestrationSetting(agentId, { enabled: e.target.checked })
                          }
                          className="w-4 h-4 rounded accent-[var(--lp-agent)] focus:ring-[var(--lp-agent)] disabled:opacity-50"
                        />
                        <span>Enabled</span>
                      </label>

                      <select
                        value={setting.chattiness}
                        disabled={disabledControls}
                        aria-label={`Chattiness for ${agent?.name || agentId}`}
                        onChange={(e) =>
                          updateOrchestrationSetting(agentId, { chattiness: e.target.value })
                        }
                        className="px-2 py-1 rounded-lg bg-[var(--lp-raised)] border border-[var(--lp-line-2)] text-[11px] text-[var(--lp-ink)] font-medium focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)]/40 disabled:opacity-50"
                      >
                        {CHATTINESS_LEVELS.map((level) => (
                          <option key={level} value={level}>
                            {level}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Permanent Agents (Checked) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[var(--lp-ink)] font-semibold">
                Selected Templates ({permanentList.length})
              </span>
              <span className="text-[11px] text-[var(--lp-muted)] bg-[var(--lp-sunken)] border border-[var(--lp-line)] px-2 py-0.5 rounded-full font-medium">
                Template roster
              </span>
            </div>

            {permanentList.length === 0 ? (
              <p className="text-[var(--lp-muted)] text-[12px] p-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-center italic">
                No agent templates selected. Pick display templates below if desired.
              </p>
            ) : (
              <div className="space-y-2">
                {permanentList.map((agent) => {
                  const identity = getAgentVisualIdentity(agent.id, 'permanent');
                  return (
                    <div
                      key={agent.id}
                      onClick={() => toggleAgent(agent.id)}
                      className="p-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-agent)]/40 flex items-center justify-between gap-3 cursor-pointer hover:bg-[var(--lp-raised-2)] transition-colors duration-150"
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
                            <span className="font-headline-sm text-xs font-semibold text-[var(--lp-ink)] truncate">
                              {agent.name}
                            </span>
                            <span
                              className="px-1.5 py-0.2 rounded text-[9px] font-semibold"
                              style={{ backgroundColor: identity.badgeBg, color: identity.badgeText }}
                            >
                              TEMPLATE
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--lp-muted)] truncate">
                            {agent.role}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="w-5 h-5 rounded-md bg-[var(--lp-agent)] text-[var(--lp-on-agent)] flex items-center justify-center text-xs shadow-xs">
                          <span className="material-symbols-outlined text-[15px]">check</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Template Agents (Unchecked) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[var(--lp-muted)] font-semibold">
                Agent Templates ({availableList.length})
              </span>
              <span className="text-[10px] text-[var(--lp-muted)]">
                Display-only templates
              </span>
            </div>

            <div className="space-y-2">
              {availableList.map((agent) => {
                const identity = getAgentVisualIdentity(agent.id, 'permanent');
                return (
                  <div
                    key={agent.id}
                    onClick={() => toggleAgent(agent.id)}
                    className="p-3 rounded-xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] border border-[var(--lp-line)] flex items-center justify-between gap-3 cursor-pointer transition-colors duration-150 opacity-85 hover:opacity-100"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl glass-icon-badge flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
                      >
                        <span className="material-symbols-outlined text-[17px]">{agent.icon}</span>
                      </div>
                      <div className="min-w-0">
                        <span className="font-headline-sm text-xs font-medium text-[var(--lp-ink)] truncate block">
                          {agent.name}
                        </span>
                        <p className="text-[11px] text-[var(--lp-muted)] truncate">
                          {agent.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="w-5 h-5 rounded-md border border-[var(--lp-line-2)] text-[var(--lp-muted)] flex items-center justify-center text-xs">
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
        <div className="flex items-center justify-between pt-3 border-t border-[var(--lp-line)]">
          <span className="text-[11px] text-[var(--lp-muted)]">
            {selectedIds.length} templates selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] border border-[var(--lp-line-2)] text-[var(--lp-ink)] text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:outline-none"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSavingSettings}
              className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] text-[var(--lp-on-agent)] text-xs font-semibold shadow-xs hover:bg-[var(--lp-agent-2)] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:outline-none disabled:opacity-50"
            >
              {isSavingSettings ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
