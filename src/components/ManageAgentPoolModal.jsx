import { useEffect, useState } from 'react';
import {
  ALL_AGENTS,
  EXECUTABLE_PIPELINE_AGENT_IDS,
  SUPPORTED_CHATTINESS_LEVELS,
  filterExecutableAgentIds,
  getAgentVisualIdentity,
  isExecutablePipelineAgent
} from '../data/agentRegistry';
import { apiService } from '../data/apiService';
import { useChatStore } from '../data/chatStore';

export const LIVE_ORCHESTRATION_AGENT_IDS = EXECUTABLE_PIPELINE_AGENT_IDS;
export const CHATTINESS_LEVELS = SUPPORTED_CHATTINESS_LEVELS;

function buildInitialSettingsMap(rows = []) {
  const map = {};
  for (const id of LIVE_ORCHESTRATION_AGENT_IDS) {
    map[id] = { agent_id: id, enabled: true, chattiness: 'balanced' };
  }
  for (const row of rows || []) {
    if (row?.agent_id && map[row.agent_id]) {
      const chattiness = CHATTINESS_LEVELS.includes(row.chattiness)
        ? row.chattiness
        : row.chattiness === 'proactive'
          ? 'proactive'
          : 'balanced';
      map[row.agent_id] = {
        agent_id: row.agent_id,
        enabled: Boolean(row.enabled),
        chattiness
      };
    }
  }
  return map;
}

export default function ManageAgentPoolModal({
  chat,
  onClose,
  onSave,
  initialOrchestrationSettings = null,
  initialSettingsMissing = false,
  initialSettingsError = null
}) {
  const store = useChatStore();
  const userRole = chat?.id ? store.getUserRole(chat.id) : null;
  const isOwner = userRole === 'owner';
  const isAdmin = userRole === 'admin';
  const isAdminOrOwner = isOwner || isAdmin;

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
    if (!isAdminOrOwner || !isExecutablePipelineAgent(agentId)) return;
    setSelectedIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  };

  const updateOrchestrationSetting = (agentId, patch) => {
    if (!isAdminOrOwner || settingsTableMissing || isSavingSettings) return;
    if (patch?.chattiness && !CHATTINESS_LEVELS.includes(patch.chattiness)) {
      setSettingsError('Proactive chattiness is unsupported in the current pipeline.');
      return;
    }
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

  // Separate executable pipeline agents from display-only templates
  const executableAgents = LIVE_ORCHESTRATION_AGENT_IDS
    .map((id) => ALL_AGENTS[id])
    .filter(Boolean);
  const displayOnlyTemplates = Object.values(ALL_AGENTS).filter(
    (agent) => agent?.id && agent.id !== 'workspace-router' && !isExecutablePipelineAgent(agent.id)
  );

  const permanentList = executableAgents.filter((agent) => selectedIds.includes(agent.id));
  const availableList = executableAgents.filter((agent) => !selectedIds.includes(agent.id));

  const handleSave = async () => {
    if (!isAdminOrOwner || isSavingSettings) return;
    setSettingsError(null);

    const executableSelectedIds = filterExecutableAgentIds(selectedIds);

    if (!settingsTableMissing && settingsDirty && apiService.agents?.upsertSquadAgentSettings) {
      setIsSavingSettings(true);
      const list = LIVE_ORCHESTRATION_AGENT_IDS.map((id) => orchestrationSettings[id]);
      const { error, tableMissing } = await apiService.agents.upsertSquadAgentSettings(chat.id, list);
      setIsSavingSettings(false);
      if (tableMissing) {
        setSettingsTableMissing(true);
        setSettingsError('Agent settings table (squad_agent_settings) is not deployed yet.');
        return;
      }
      if (error) {
        setSettingsError(error);
        return;
      }
    }

    onSave(executableSelectedIds);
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
                {chat.title} · Orchestration Settings &amp; Display Templates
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
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2.5 text-xs text-amber-800">
            <span className="material-symbols-outlined text-[18px] text-amber-600 flex-shrink-0">shield</span>
            <p>
              <strong>Read-Only Mode:</strong> Agent settings and template configuration are restricted to Squad Admins and the Squad Owner (enforced in database RLS).
            </p>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-body-sm">
            <span className="material-symbols-outlined text-amber-700 text-[18px] mt-0.5">info</span>
            <p className="text-on-surface-variant text-[12px] leading-relaxed">
              Live agent replies require the Synapse agent service to be running against this database. Settings below configure per-squad agent behavior when connected.
            </p>
          </div>
        )}

        {/* Content lists */}
        <div className="max-h-[400px] overflow-y-auto space-y-4 pr-1">
          {/* Orchestration Settings (squad_agent_settings) */}
          <div className="space-y-2 pb-3 border-b border-surface-container">
            <div className="flex items-center justify-between">
              <span className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider">
                Squad Agent Settings
              </span>
              <span className="font-code-sm text-[10px] text-on-surface-variant">
                {isLoadingSettings ? 'Loading...' : settingsTableMissing ? 'Table missing' : 'Owners/Admins only'}
              </span>
            </div>

            {settingsTableMissing && (
              <div className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container text-[11px] text-on-surface-variant">
                The <code>squad_agent_settings</code> table is not deployed on this database yet. Apply proposed migrations 013–014 to persist settings.
              </div>
            )}

            {settingsError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-700">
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
                    className="p-2.5 rounded-xl bg-surface-container-low/70 border border-surface-container flex items-center justify-between gap-3"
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
                        <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate block">
                          {agent?.name || agentId}
                        </span>
                        <span className="font-code-sm text-[10px] text-on-surface-variant">
                          {agentId}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-on-surface cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(setting.enabled)}
                          disabled={disabledControls}
                          aria-label={`Enable ${agent?.name || agentId}`}
                          onChange={(e) =>
                            updateOrchestrationSetting(agentId, { enabled: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-primary focus:ring-primary disabled:opacity-50"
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
                        className="px-2 py-1 rounded-lg bg-surface-container-lowest border border-surface-container-high text-[11px] text-on-surface font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
                      >
                        {CHATTINESS_LEVELS.map((level) => (
                          <option key={level} value={level}>
                            {level}
                          </option>
                        ))}
                        {setting.chattiness === 'proactive' && (
                          <option value="proactive" disabled>
                            proactive (unsupported)
                          </option>
                        )}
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
              <span className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider">
                Selected Templates ({permanentList.length})
              </span>
              <span className="font-code-sm text-[11px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full font-medium">
                Template roster
              </span>
            </div>

            {permanentList.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant text-[12px] p-3 rounded-xl bg-surface-container-low text-center italic">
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
                              TEMPLATE
                            </span>
                          </div>
                          <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                            {agent.role}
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

          {/* Template Agents (Unchecked) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-headline-sm text-label-md text-on-surface-variant font-semibold uppercase tracking-wider">
                Agent Templates ({availableList.length})
              </span>
              <span className="font-code-sm text-[10px] text-on-surface-variant">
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
              {displayOnlyTemplates.map((agent) => {
                const identity = getAgentVisualIdentity(agent.id, 'permanent');
                return (
                  <div
                    key={agent.id}
                    aria-disabled="true"
                    className="p-3 rounded-xl bg-surface-container-lowest border border-surface-container flex items-center justify-between gap-3 opacity-60 cursor-not-allowed"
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

                    <span className="px-2 py-0.5 rounded-full bg-surface-container text-[10px] font-code-sm text-on-surface-variant flex-shrink-0">
                      Template only
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer controls */}
        <div className="flex items-center justify-between pt-3 border-t border-surface-container">
          <span className="font-code-sm text-[11px] text-on-surface-variant">
            {selectedIds.length} templates selected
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
                disabled={isSavingSettings}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:opacity-50"
              >
                {isSavingSettings ? 'Saving...' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
