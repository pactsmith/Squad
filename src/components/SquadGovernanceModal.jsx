import { useState } from 'react';
import { useChatStore } from '../data/chatStore';
import ConfirmModal from './ConfirmModal';

export default function SquadGovernanceModal({ chat, onClose }) {
  const store = useChatStore();
  const currentRole = chat?.id ? store.getUserRole(chat.id) : null;
  const isOwner = currentRole === 'owner';
  const isAdminOrOwner = isOwner || currentRole === 'admin';

  const [activeTab, setActiveTab] = useState('permissions'); // 'permissions' | 'general' | 'danger'
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    isDanger: false,
    onConfirm: null
  });
  
  // General details
  const [title, setTitle] = useState(chat?.title || '');
  const [description, setDescription] = useState(chat?.description || '');
  const [icon, setIcon] = useState(chat?.icon || 'e911_emergency');
  const [tags, setTags] = useState(chat?.tags || ['Telematics', 'Edge-ML', 'High-Priority']);
  const [newTagInput, setNewTagInput] = useState('');

  if (!chat || chat.type === 'direct') return null;

  const AVAILABLE_ICONS = [
    { id: 'e911_emergency', label: 'Emergency' },
    { id: 'hub', label: 'Hub' },
    { id: 'groups', label: 'Squad' },
    { id: 'terminal', label: 'Terminal' },
    { id: 'bolt', label: 'Telemetry' },
    { id: 'shield', label: 'Sentinel' },
    { id: 'precision_manufacturing', label: 'Robotics' },
    { id: 'neurology', label: 'Neural AI' },
    { id: 'dataset', label: 'Data Lake' },
    { id: 'rocket_launch', label: 'Deploy' },
    { id: 'security', label: 'Security' },
    { id: 'memory', label: 'Compute' }
  ];

  const handleAddTag = (e) => {
    e?.preventDefault();
    const clean = newTagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Governance settings
  const [governance, setGovernance] = useState({
    membersCanInvite: chat.governance?.membersCanInvite ?? true,
    adminOnlyMessaging: chat.governance?.adminOnlyMessaging ?? false,
    requireAdminApprovalForTasks: chat.governance?.requireAdminApprovalForTasks ?? true,
    aiRecordingConsentRequired: chat.governance?.aiRecordingConsentRequired ?? true,
    allowMemberAgentInvoking: chat.governance?.allowMemberAgentInvoking ?? true
  });

  // Transfer ownership selection
  const otherMembers = (chat.humans || []).filter(Boolean).filter((h) => !h?.isOwner && h?.name !== chat.createdBy);
  const [selectedNewOwner, setSelectedNewOwner] = useState(otherMembers[0]?.id || '');

  const handleToggle = (key) => {
    if (!isAdminOrOwner) return;
    setGovernance((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = () => {
    if (!isAdminOrOwner) return;
    store.updateSquadDetails(chat.id, { title, description, icon, tags });
    store.updateSquadGovernance(chat.id, governance);
    onClose();
  };

  const handleTransferOwnership = () => {
    if (!isOwner || !selectedNewOwner) return;
    const targetMember = (chat.humans || []).filter(Boolean).find((h) => h?.id === selectedNewOwner);
    setConfirmDialog({
      isOpen: true,
      title: 'Transfer Squad Ownership',
      message: `Are you sure you want to transfer ownership of "${chat.title}" to ${targetMember?.name}? You will step down to Squad Admin.`,
      confirmLabel: 'Transfer Ownership',
      isDanger: false,
      onConfirm: () => {
        store.transferOwnership(chat.id, selectedNewOwner);
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        onClose();
      }
    });
  };

  const handleDissolveSquad = () => {
    if (!isOwner) return;
    setConfirmDialog({
      isOpen: true,
      title: 'Dissolve Squad',
      message: `CRITICAL ACTION: Are you sure you want to dissolve "${chat.title}"? All multi-agent pipelines will be terminated.`,
      confirmLabel: 'Dissolve Squad',
      isDanger: true,
      onConfirm: () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        onClose();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-2xl border border-surface-container-high space-y-4 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-surface-container pb-3 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[22px]">policy</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Squad Governance
                </h3>
                {isOwner ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-900 font-code-sm text-[10px] font-bold flex items-center gap-1">
                    <span>👑</span> Owner Access
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary font-code-sm text-[10px] font-bold flex items-center gap-1">
                    <span>🛡️</span> Admin Access
                  </span>
                )}
              </div>
              <p className="font-code-sm text-[11px] text-on-surface-variant">
                {chat.title} · Permission Matrix & Policies
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-container-low flex-shrink-0">
          <button
            onClick={() => setActiveTab('permissions')}
            className={`flex-1 py-1.5 px-3 rounded-lg font-label-md text-label-sm transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'permissions'
                ? 'glass-icon-btn-active text-on-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">tune</span>
            <span>Permissions</span>
          </button>
          <button
            onClick={() => setActiveTab('general')}
            className={`flex-1 py-1.5 px-3 rounded-lg font-label-md text-label-sm transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'general'
                ? 'glass-icon-btn-active text-on-primary font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">edit_note</span>
            <span>Squad Identity</span>
          </button>
          {isOwner && (
            <button
              onClick={() => setActiveTab('danger')}
              className={`flex-1 py-1.5 px-3 rounded-lg font-label-md text-label-sm transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'danger'
                  ? 'bg-error text-on-error font-semibold shadow-xs'
                  : 'text-error hover:bg-error-container/30'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">security</span>
              <span>Ownership</span>
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {/* TAB 1: PERMISSIONS & POLICIES */}
          {activeTab === 'permissions' && (
            <div className="space-y-3">
              {/* Broadcast Mode (Admin-only messaging) */}
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-headline-sm text-body-sm font-semibold text-on-surface">
                      Broadcast / Admin-Only Messaging
                    </span>
                    {governance.adminOnlyMessaging && (
                      <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-900 font-code-sm text-[9px] font-bold">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="font-body-sm text-[11px] text-on-surface-variant">
                    When enabled, only Squad Admins and the Owner can send messages. Regular members have read-only and reaction access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('adminOnlyMessaging')}
                  className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                    governance.adminOnlyMessaging ? 'bg-primary' : 'bg-surface-variant'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      governance.adminOnlyMessaging ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* CI/CD & Task Approval Policy */}
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-headline-sm text-body-sm font-semibold text-on-surface">
                      Mandatory Task Approval Enforcement
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-900 font-code-sm text-[9px] font-bold">
                      Safety Guard
                    </span>
                  </div>
                  <p className="font-body-sm text-[11px] text-on-surface-variant">
                    Requires explicit sign-off from an Admin before any AI agent can execute GitHub pull requests or database schema migrations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('requireAdminApprovalForTasks')}
                  className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                    governance.requireAdminApprovalForTasks ? 'bg-primary' : 'bg-surface-variant'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      governance.requireAdminApprovalForTasks ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Member Invitations */}
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="font-headline-sm text-body-sm font-semibold text-on-surface">
                    Members Can Invite Colleagues
                  </span>
                  <p className="font-body-sm text-[11px] text-on-surface-variant">
                    If disabled, only Admins and the Owner can generate invite links and add new human engineers to the squad.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('membersCanInvite')}
                  className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                    governance.membersCanInvite ? 'bg-primary' : 'bg-surface-variant'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      governance.membersCanInvite ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Call Intelligence Consent */}
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="font-headline-sm text-body-sm font-semibold text-on-surface">
                    Automated Call Intelligence & Recording
                  </span>
                  <p className="font-body-sm text-[11px] text-on-surface-variant">
                    Permits live multi-agent transcription and real-time meeting notes during group video bridge sessions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle('aiRecordingConsentRequired')}
                  className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                    governance.aiRecordingConsentRequired ? 'bg-primary' : 'bg-surface-variant'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      governance.aiRecordingConsentRequired ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: GENERAL SQUAD IDENTITY */}
          {activeTab === 'general' && (
            <div className="space-y-4">
              {/* Live Preview Card */}
              <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl glass-icon-btn-active text-on-primary flex items-center justify-center shadow-xs flex-shrink-0">
                  <span className="material-symbols-outlined text-[24px]">{icon}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-headline-sm text-body-md font-semibold text-on-surface truncate">
                      {title || 'Untitled Squad'}
                    </h4>
                    <span className="px-1.5 py-0.2 rounded-full bg-primary/10 text-primary font-code-sm text-[10px] font-semibold">
                      Live Preview
                    </span>
                  </div>
                  <p className="font-body-sm text-[11px] text-on-surface-variant line-clamp-1 mt-0.5">
                    {description || 'No mission description provided.'}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                    {tags.map((t) => (
                      <span key={t} className="px-1.5 py-0.2 rounded bg-surface-container text-on-surface-variant font-code-sm text-[9px]">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Avatar Icon Selector Grid */}
              <div>
                <label className="block font-headline-sm text-label-md text-on-surface font-semibold mb-1.5">
                  Squad Avatar Icon
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {AVAILABLE_ICONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setIcon(item.id)}
                      className={`h-10 rounded-xl flex items-center justify-center transition-all ${
                        icon === item.id
                          ? 'glass-icon-btn-active text-on-primary ring-2 ring-primary ring-offset-2 ring-offset-surface'
                          : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                      }`}
                      title={item.label}
                    >
                      <span className="material-symbols-outlined text-[20px]">{item.id}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Squad Display Name */}
              <div>
                <label className="block font-headline-sm text-label-md text-on-surface font-semibold mb-1">
                  Squad Display Name
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Enter Squad name..."
                />
              </div>

              {/* Squad Mission & Description */}
              <div>
                <label className="block font-headline-sm text-label-md text-on-surface font-semibold mb-1">
                  Squad Mission & Telemetry Scope
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-surface-container text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                  placeholder="Describe the operational goals and multi-agent directives..."
                />
              </div>

              {/* Squad Tags Editor */}
              <div>
                <label className="block font-headline-sm text-label-md text-on-surface font-semibold mb-1.5">
                  Squad Topic Tags
                </label>
                <div className="flex items-center gap-1.5 flex-wrap mb-2">
                  {tags.map((tag) => (
                    <span 
                      key={tag} 
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-on-surface font-code-sm text-[11px] border border-surface-container-high"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="w-3.5 h-3.5 rounded-full hover:bg-error-container hover:text-error flex items-center justify-center text-[11px] transition-colors"
                        title={`Remove tag ${tag}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  {tags.length === 0 && (
                    <span className="text-body-sm text-[11px] text-on-surface-variant italic">
                      No tags configured yet.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Add a new tag (e.g. Telemetry, Edge-ML, Radar)..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-surface-container-low border border-surface-container text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    disabled={!newTagInput.trim()}
                    className="px-3.5 py-1.5 rounded-xl glass-icon-btn text-primary font-label-md text-label-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add Tag
                  </button>
                </div>
              </div>

              {/* Meta details footer */}
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container text-body-sm text-on-surface-variant flex items-center justify-between">
                <div>
                  <p className="font-semibold text-on-surface text-label-md">Created by</p>
                  <p className="text-[11px] font-code-sm">{chat.createdBy} on {chat.createdAt}</p>
                </div>
                <span className="px-2 py-1 rounded bg-surface-container text-primary font-code-sm text-xs font-semibold">
                  E2EE Protected
                </span>
              </div>
            </div>
          )}

          {/* TAB 3: DANGER ZONE (OWNER ONLY) */}
          {activeTab === 'danger' && isOwner && (
            <div className="space-y-4">
              {/* Transfer Ownership Card */}
              <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-3">
                <div className="flex items-center gap-2 text-amber-900 font-semibold text-body-sm">
                  <span className="material-symbols-outlined text-[20px]">swap_horiz</span>
                  <span>Transfer Squad Ownership</span>
                </div>
                <p className="text-body-sm text-[11px] text-on-surface-variant">
                  Transfer primary ownership of this squad to another engineer. You will retain Squad Admin status with operational permissions.
                </p>

                {otherMembers.length > 0 ? (
                  <div className="space-y-2">
                    <select
                      value={selectedNewOwner}
                      onChange={(e) => setSelectedNewOwner(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface-container-lowest border border-surface-container text-body-sm text-on-surface focus:outline-none"
                    >
                      {otherMembers.filter(Boolean).map((m) => (
                        <option key={m?.id || m?.name} value={m?.id}>
                          {m.name} ({m.role}) {m.isAdmin ? '· Admin' : ''}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleTransferOwnership}
                      className="w-full py-2 px-3 rounded-xl glass-icon-btn-secondary text-white font-label-md text-label-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <span>Transfer Squad Ownership</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-on-surface-variant italic">
                    Add at least one other human member to enable ownership transfer.
                  </p>
                )}
              </div>

              {/* Archive / Dissolve Squad */}
              <div className="p-3.5 rounded-xl border border-error/30 bg-error/5 space-y-3">
                <div className="flex items-center gap-2 text-error font-semibold text-body-sm">
                  <span className="material-symbols-outlined text-[20px]">warning</span>
                  <span>Dissolve Squad Infrastructure</span>
                </div>
                <p className="text-body-sm text-[11px] text-on-surface-variant">
                  Permanently archives all messages, deletes connected MCP credentials, and terminates autonomous agent nodes.
                </p>
                <button
                  type="button"
                  onClick={handleDissolveSquad}
                  className="w-full py-2 px-3 rounded-xl bg-error text-on-error font-label-md text-label-sm font-semibold hover:bg-error/90 transition-colors shadow-xs"
                >
                  Dissolve Squad
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-container flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl glass-icon-btn text-on-surface font-label-md text-label-sm font-medium"
          >
            Cancel
          </button>
          {isAdminOrOwner && (
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl glass-icon-btn-active text-on-primary font-label-md text-label-sm font-semibold shadow-xs"
            >
              Save Policies
            </button>
          )}
        </div>
      </div>

      {/* In-app Confirmation Dialog */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        isDanger={confirmDialog.isDanger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
