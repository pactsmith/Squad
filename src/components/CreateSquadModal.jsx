import { useState } from 'react';
import { useChatStore } from '../data/chatStore';
import {
  ALL_AGENTS,
  DEFAULT_SQUAD_AGENT_IDS,
  EXECUTABLE_PIPELINE_AGENT_IDS,
  filterExecutableAgentIds,
  isExecutablePipelineAgent
} from '../data/agentRegistry';

export default function CreateSquadModal({ isOpen, onClose, onSquadCreated }) {
  const store = useChatStore();
  const currentUser = store.getActiveUser();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('hub');
  const [tags, setTags] = useState(['Engineering']);
  const [tagInput, setTagInput] = useState('');
  const [selectedAgentIds, setSelectedAgentIds] = useState(() => [...DEFAULT_SQUAD_AGENT_IDS]);
  const [governance, setGovernance] = useState({
    membersCanInvite: true,
    adminOnlyMessaging: false,
    requireAdminApprovalForTasks: true,
    aiRecordingConsentRequired: true,
    allowMemberAgentInvoking: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const AVAILABLE_ICONS = [
    { id: 'hub', label: 'Hub' },
    { id: 'groups', label: 'Squad' },
    { id: 'terminal', label: 'Terminal' },
    { id: 'e911_emergency', label: 'Emergency' },
    { id: 'bolt', label: 'Telemetry' },
    { id: 'shield', label: 'Sentinel' },
    { id: 'precision_manufacturing', label: 'Robotics' },
    { id: 'neurology', label: 'Neural AI' },
    { id: 'dataset', label: 'Data Lake' },
    { id: 'rocket_launch', label: 'Deploy' },
    { id: 'security', label: 'Security' },
    { id: 'memory', label: 'Compute' }
  ];

  const candidateAgents = EXECUTABLE_PIPELINE_AGENT_IDS
    .map((id) => ALL_AGENTS[id])
    .filter(Boolean);
  const displayTemplates = Object.values(ALL_AGENTS)
    .filter((a) => a && a.id !== 'workspace-router' && !isExecutablePipelineAgent(a.id))
    .slice(0, 3);

  const handleAddTag = (e) => {
    e?.preventDefault();
    const clean = tagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (t) => {
    setTags(tags.filter((item) => item !== t));
  };

  const toggleAgent = (id) => {
    if (!isExecutablePipelineAgent(id)) return;
    setSelectedAgentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please give your squad a name.');
      return;
    }

    setIsSubmitting(true);
    const created = store.createSquad({
      title: title.trim(),
      description: description.trim() || 'Collaborative engineering squad.',
      icon,
      tags,
      permanentAgentIds: filterExecutableAgentIds(selectedAgentIds),
      governance
    });

    setIsSubmitting(false);
    if (created?.id) {
      onSquadCreated?.(created.id);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-surface-container-lowest rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-surface-container-high space-y-5 my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-surface-container pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[22px]">add_moderator</span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                Create New Squad
              </h2>
              <p className="font-code-sm text-[11px] text-on-surface-variant">
                You will be assigned as <span className="text-amber-800 font-semibold">👑 Squad Owner</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <span className="material-symbols-outlined text-[17px]">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-4">
          {/* Squad Name & Description */}
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Squad Name *
            </label>
            <input
              type="text"
              data-squad-name-input="true"
              required
              value={title}
              onChange={(e) => { setTitle(e.target.value); setErrorMsg(''); }}
              placeholder="e.g. Telematics Edge ML War Room"
              className="w-full px-3.5 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Mission / Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What goal or project is this squad collaborating on?"
              className="w-full px-3.5 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all resize-none"
            />
          </div>

          {/* 12-Icon Vector Avatar Picker */}
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1.5">
              Squad Avatar Icon
            </label>
            <div className="grid grid-cols-6 gap-2">
              {AVAILABLE_ICONS.map((item) => {
                const isSelected = icon === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIcon(item.id)}
                    title={item.label}
                    className={`h-11 rounded-xl flex flex-col items-center justify-center transition-all ${
                      isSelected
                        ? 'bg-primary text-on-primary shadow-xs ring-2 ring-primary/40'
                        : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{item.id}</span>
                    <span className="text-[9px] mt-0.5 truncate max-w-[48px]">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Tags Manager */}
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1.5">
              Topic Tags
            </label>
            <div className="flex flex-wrap items-center gap-1.5 p-2 bg-surface-container-low rounded-xl border border-surface-container-high">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-surface-container-lowest border border-surface-container text-primary font-code-sm text-[11px]"
                >
                  <span>#{t}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(t)}
                    className="hover:text-red-600 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[13px]">close</span>
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Type tag & press Enter..."
                className="flex-1 min-w-[130px] bg-transparent text-xs text-on-surface focus:outline-none px-1"
              />
            </div>
          </div>

          {/* Permanent Squad Agents Selection */}
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1.5">
              Pipeline Agents ({selectedAgentIds.length} Selected)
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
              {candidateAgents.map((ag) => {
                const isSelected = selectedAgentIds.includes(ag.id);
                return (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => toggleAgent(ag.id)}
                    className={`p-2 rounded-xl border text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? 'border-primary/40 bg-primary/5 text-primary'
                        : 'border-surface-container-high bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold leading-tight">{ag.name}</p>
                      <p className="text-[10px] text-on-surface-variant">{ag.role}</p>
                    </div>
                    <span className="material-symbols-outlined text-[16px]">
                      {isSelected ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                  </button>
                );
              })}
            </div>
            {displayTemplates.length > 0 && (
              <p className="mt-1.5 text-[10px] text-on-surface-variant">
                Display-only templates ({displayTemplates.map((t) => t.name).join(', ')}) are not executable in the current pipeline.
              </p>
            )}
          </div>

          {/* Initial Governance Toggles */}
          <div className="p-3 bg-surface-container-low rounded-xl border border-surface-container-high space-y-2">
            <p className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-primary">policy</span>
              <span>Initial Squad Policies</span>
            </p>
            <div className="space-y-1.5">
              <label className="flex items-center justify-between text-xs text-on-surface cursor-pointer">
                <span>Allow regular members to invite colleagues</span>
                <input
                  type="checkbox"
                  checked={governance.membersCanInvite}
                  onChange={(e) => setGovernance({ ...governance, membersCanInvite: e.target.checked })}
                  className="rounded text-primary focus:ring-primary/30"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-on-surface cursor-pointer">
                <span>Require Admin approval for high-risk tasks</span>
                <input
                  type="checkbox"
                  checked={governance.requireAdminApprovalForTasks}
                  onChange={(e) => setGovernance({ ...governance, requireAdminApprovalForTasks: e.target.checked })}
                  className="rounded text-primary focus:ring-primary/30"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-on-surface cursor-pointer">
                <span>Broadcast Mode (Only Admins/Owner can post messages)</span>
                <input
                  type="checkbox"
                  checked={governance.adminOnlyMessaging}
                  onChange={(e) => setGovernance({ ...governance, adminOnlyMessaging: e.target.checked })}
                  className="rounded text-primary focus:ring-primary/30"
                />
              </label>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-surface-container">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-create-squad-submit="true"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold rounded-xl bg-primary text-on-primary shadow-md hover:bg-primary/95 transition-all flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                  <span>Creating Squad...</span>
                </>
              ) : (
                <>
                  <span>Create Squad (👑 Become Owner)</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

