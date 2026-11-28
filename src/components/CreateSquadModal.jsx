import { useState, useEffect } from 'react';
import { useChatStore } from '../data/chatStore';
import { ALL_AGENTS } from '../data/agentRegistry';

export default function CreateSquadModal({ isOpen, onClose, onSquadCreated }) {
  const store = useChatStore();
  const currentUser = store.getActiveUser();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('hub');
  const [tags, setTags] = useState(['Engineering']);
  const [tagInput, setTagInput] = useState('');
  const [selectedAgentIds, setSelectedAgentIds] = useState([]);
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

  const candidateAgents = Object.values(ALL_AGENTS)
    .filter((a) => a && a.id !== 'workspace-router')
    .slice(0, 6);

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
      permanentAgentIds: selectedAgentIds,
      governance
    });

    setIsSubmitting(false);
    if (created?.id) {
      onSquadCreated?.(created.id);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="lp-rv-card rounded-3xl max-w-xl w-full p-6 border border-[var(--rv-rim)] space-y-5 my-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--lp-line)] pb-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl glass-icon-badge text-[var(--lp-agent)] flex items-center justify-center shadow-xs" aria-hidden="true">
              <span className="material-symbols-outlined text-[22px]">add_moderator</span>
            </span>
            <div>
              <h2 className="font-headline-md text-base text-[var(--lp-ink)] font-semibold">
                Create New Squad
              </h2>
              <p className="text-[11px] text-[var(--lp-muted)]">
                You will be assigned as <span className="text-[var(--lp-warn)] font-semibold">Squad Owner</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Create Squad modal"
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-[var(--lp-danger-soft)] border border-[var(--lp-danger)]/30 text-[var(--lp-danger)] text-xs rounded-xl flex items-center gap-2">
            <span className="material-symbols-outlined text-[17px]">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-4">
          {/* Squad Name & Description */}
          <div>
            <label className="block text-xs font-semibold text-[var(--lp-ink)] mb-1">
              Squad Name *
            </label>
            <input
              type="text"
              data-squad-name-input="true"
              required
              value={title}
              onChange={(e) => { setTitle(e.target.value); setErrorMsg(''); }}
              placeholder="e.g. Telematics Edge ML War Room"
              className="w-full px-3.5 py-2 text-xs bg-[var(--lp-sunken)] text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] rounded-xl border border-[var(--lp-line-2)] focus:bg-[var(--lp-bg)] focus:ring-2 focus:ring-[var(--lp-agent)]/30 focus:outline-none transition-colors duration-150"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--lp-ink)] mb-1">
              Mission / Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What goal or project is this squad collaborating on?"
              className="w-full px-3.5 py-2 text-xs bg-[var(--lp-sunken)] text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] rounded-xl border border-[var(--lp-line-2)] focus:bg-[var(--lp-bg)] focus:ring-2 focus:ring-[var(--lp-agent)]/30 focus:outline-none transition-colors duration-150 resize-none"
            />
          </div>

          {/* 12-Icon Vector Avatar Picker */}
          <div>
            <label className="block text-xs font-semibold text-[var(--lp-ink)] mb-1.5">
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
                    className={`h-11 rounded-xl flex flex-col items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                      isSelected
                        ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                        : 'bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised-2)]'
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
            <label className="block text-xs font-semibold text-[var(--lp-ink)] mb-1.5">
              Topic Tags
            </label>
            <div className="flex flex-wrap items-center gap-1.5 p-2 bg-[var(--lp-sunken)] rounded-xl border border-[var(--lp-line-2)]">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--lp-raised)] border border-[var(--lp-line-2)] text-[var(--lp-agent)] font-code-sm text-[11px]"
                >
                  <span>#{t}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(t)}
                    className="hover:text-[var(--lp-danger)] transition-colors duration-150"
                    aria-label={`Remove ${t}`}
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
                placeholder="Type tag & press Enter…"
                className="flex-1 min-w-[130px] bg-transparent text-xs text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] focus:outline-none px-1"
              />
            </div>
          </div>

          {/* Permanent Squad Agents Selection */}
          <div>
            <label className="block text-xs font-semibold text-[var(--lp-ink)] mb-1.5">
              Optional Agent Templates ({selectedAgentIds.length} Selected · Not connected yet)
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
              {candidateAgents.map((ag) => {
                const isSelected = selectedAgentIds.includes(ag.id);
                return (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => toggleAgent(ag.id)}
                    className={`p-2 rounded-xl border text-left flex items-center justify-between transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                      isSelected
                        ? 'border-[var(--lp-agent)]/50 bg-[var(--lp-agent-soft)] text-[var(--lp-ink)]'
                        : 'border-[var(--lp-line)] bg-[var(--lp-sunken)] text-[var(--lp-muted)] hover:bg-[var(--lp-raised-2)] hover:text-[var(--lp-ink)]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold leading-tight">{ag.name}</p>
                      <p className="text-[10px] text-[var(--lp-muted)]">{ag.role}</p>
                    </div>
                    <span className="material-symbols-outlined text-[16px]">
                      {isSelected ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Initial Governance Toggles */}
          <div className="p-3 bg-[var(--lp-sunken)] rounded-xl border border-[var(--lp-line)] space-y-2">
            <p className="text-xs font-semibold text-[var(--lp-ink)] flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-[var(--lp-agent)]">policy</span>
              <span>Initial Squad Policies</span>
            </p>
            <div className="space-y-1.5">
              <label className="flex items-center justify-between text-xs text-[var(--lp-ink-2)] cursor-pointer">
                <span>Allow regular members to invite colleagues</span>
                <input
                  type="checkbox"
                  checked={governance.membersCanInvite}
                  onChange={(e) => setGovernance({ ...governance, membersCanInvite: e.target.checked })}
                  className="rounded accent-[var(--lp-agent)] focus:ring-[var(--lp-agent)]/30"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-[var(--lp-ink-2)] cursor-pointer">
                <span>Require Admin approval for high-risk tasks</span>
                <input
                  type="checkbox"
                  checked={governance.requireAdminApprovalForTasks}
                  onChange={(e) => setGovernance({ ...governance, requireAdminApprovalForTasks: e.target.checked })}
                  className="rounded accent-[var(--lp-agent)] focus:ring-[var(--lp-agent)]/30"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-[var(--lp-ink-2)] cursor-pointer">
                <span>Broadcast Mode (Only Admins/Owner can post messages)</span>
                <input
                  type="checkbox"
                  checked={governance.adminOnlyMessaging}
                  onChange={(e) => setGovernance({ ...governance, adminOnlyMessaging: e.target.checked })}
                  className="rounded accent-[var(--lp-agent)] focus:ring-[var(--lp-agent)]/30"
                />
              </label>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--lp-line)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-create-squad-submit="true"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold rounded-xl bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-md hover:bg-[var(--lp-agent-2)] transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined text-[16px] animate-spin motion-reduce:animate-none">progress_activity</span>
                  <span>Creating Squad…</span>
                </>
              ) : (
                <>
                  <span>Create Squad (Become Owner)</span>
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

