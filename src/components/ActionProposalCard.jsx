/**
 * ActionProposalCard.jsx
 * Human-in-the-Loop Action Approval Gate Component
 *
 * Renders an interactive Action Proposal Card in the chat stream whenever an agent
 * proposes a high-impact, state-changing, or external side-effect action.
 * All external executions are BLOCKED until a human explicitly approves them.
 *
 * Specification:
 *  - Header: Tool/action type with icon and proposal reference number
 *  - Payload/Diff Box: Clean preview in JetBrains Mono
 *  - Risk badge: LOW / MEDIUM / CRITICAL
 *  - Three action buttons: [Approve & Execute] | [Edit Parameters] | [Reject]
 *  - On Approve: card transitions to confirmed state + activity event logged
 *  - On Reject:  execution aborted, cancellation recorded in activity drawer
 */

import { useState } from 'react';

// Risk level configuration
const RISK_CONFIGS = {
  LOW: {
    label: 'LOW RISK',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/25',
    text: 'text-emerald-700',
    icon: 'check_circle',
    headerBorder: 'border-l-emerald-500'
  },
  MEDIUM: {
    label: 'MEDIUM RISK',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/25',
    text: 'text-amber-700',
    icon: 'warning',
    headerBorder: 'border-l-amber-500'
  },
  CRITICAL: {
    label: 'CRITICAL RISK',
    bg: 'bg-rose-500/10',
    border: 'border-rose-600/30',
    text: 'text-rose-700',
    icon: 'error',
    headerBorder: 'border-l-rose-600'
  }
};

// Action type display configuration
const ACTION_TYPE_CONFIGS = {
  'github-issue': { label: 'GitHub MCP Proposal', icon: 'bug_report', color: 'text-indigo-600' },
  'github-pr': { label: 'GitHub MCP · Pull Request', icon: 'call_merge', color: 'text-indigo-600' },
  'github-commit': { label: 'GitHub MCP · Commit Push', icon: 'commit', color: 'text-indigo-600' },
  'db-migration': { label: 'PostgreSQL MCP · Schema Migration', icon: 'storage', color: 'text-teal-700' },
  'db-query': { label: 'PostgreSQL MCP · Write Query', icon: 'database', color: 'text-teal-700' },
  'deployment': { label: 'Kubernetes MCP · Deployment Trigger', icon: 'rocket_launch', color: 'text-violet-700' },
  'notion-write': { label: 'Notion MCP · Page Update', icon: 'description', color: 'text-orange-700' },
  'webhook': { label: 'External Webhook · POST', icon: 'webhook', color: 'text-slate-700' },
  'generic': { label: 'Agent Action Proposal', icon: 'smart_toy', color: 'text-primary' }
};

export default function ActionProposalCard({ msg, chatId, currentUser, onApprove, onReject, onEdit }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedPayload, setEditedPayload] = useState(msg.payload || '');

  const isApproved = msg.status === 'approved';
  const isRejected = msg.status === 'rejected';
  const isSettled = isApproved || isRejected;

  const risk = RISK_CONFIGS[msg.riskLevel] || RISK_CONFIGS.MEDIUM;
  const actionTypeCfg = ACTION_TYPE_CONFIGS[msg.actionType] || ACTION_TYPE_CONFIGS.generic;

  const handleApprove = () => {
    const finalPayload = isEditing ? editedPayload : (msg.payload || '');
    setIsEditing(false);
    onApprove?.(msg.id, finalPayload, currentUser);
  };

  const handleReject = () => {
    setIsEditing(false);
    onReject?.(msg.id, currentUser);
  };

  const handleEditToggle = () => {
    setIsEditing((prev) => !prev);
  };

  return (
    <section
      className={`max-w-xl sm:max-w-2xl mx-auto w-full rounded-2xl shadow-sm transition-all border border-surface-container-high/60 overflow-hidden ${
        isApproved
          ? 'bg-emerald-500/5 border-emerald-500/20'
          : isRejected
          ? 'bg-surface-container-low/60 opacity-70'
          : 'bg-surface-container-lowest'
      }`}
      style={isSettled ? {} : { borderLeftWidth: '4px', borderLeftColor: msg.riskLevel === 'CRITICAL' ? '#e11d48' : msg.riskLevel === 'LOW' ? '#10b981' : '#f59e0b' }}
    >
      {/* ── HEADER ─────────────────────────────────────────────────── */}
      <div className="px-4 pt-3.5 pb-2.5 border-b border-surface-container/60 flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Action type icon */}
          <div className="w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center flex-shrink-0 shadow-xs">
            <span className={`material-symbols-outlined text-[18px] ${actionTypeCfg.color}`}>
              {actionTypeCfg.icon}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-headline-sm text-label-md font-semibold text-on-surface">
                {actionTypeCfg.label}
              </h3>
              {msg.reference && (
                <span className="font-code-sm text-[10px] text-on-surface-variant bg-surface-container px-1.5 py-0.5 rounded border border-surface-container-high">
                  {msg.reference}
                </span>
              )}
            </div>
            <p className="font-code-sm text-[11px] text-on-surface-variant">
              Proposed by <span className="font-semibold text-on-surface">{msg.proposedBy || 'Agent'}</span>
              {msg.proposedRole && <span className="text-on-surface-variant/70"> · {msg.proposedRole}</span>}
            </p>
          </div>
        </div>

        {/* Risk badge */}
        <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border flex-shrink-0 ${risk.bg} ${risk.border} ${risk.text}`}>
          <span className="material-symbols-outlined text-[13px]">{risk.icon}</span>
          <span>{risk.label}</span>
        </div>
      </div>

      {/* ── PAYLOAD / DIFF PREVIEW BOX ──────────────────────────────── */}
      <div className="px-4 py-3">
        {msg.description && (
          <p className="text-body-sm text-[12px] text-on-surface-variant leading-relaxed mb-2.5">
            {msg.description}
          </p>
        )}

        {/* Code / Payload Preview */}
        {isEditing ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-700 uppercase tracking-wider">
              <span className="material-symbols-outlined text-[13px]">edit</span>
              <span>Editing Parameters</span>
            </div>
            <textarea
              value={editedPayload}
              onChange={(e) => setEditedPayload(e.target.value)}
              rows={Math.max(4, editedPayload.split('\n').length + 1)}
              className="w-full font-mono text-[11px] leading-relaxed bg-surface-container-low border border-amber-500/30 text-on-surface rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-400/40 resize-y"
              spellCheck={false}
            />
          </div>
        ) : (
          <div className="relative rounded-xl bg-surface-container-low border border-surface-container overflow-hidden">
            {/* Code header bar */}
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-surface-container/60 bg-surface-container/40">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/70" />
              </div>
              <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider">
                {msg.payloadLabel || 'Payload Preview'}
              </span>
              <div className="w-12" />
            </div>

            {/* Payload content */}
            <pre className="font-mono text-[11px] leading-relaxed text-on-surface p-3 overflow-x-auto whitespace-pre-wrap">
              {isApproved && msg.executedPayload
                ? msg.executedPayload
                : isEditing
                ? editedPayload
                : (msg.payload || 'No payload specified')}
            </pre>
          </div>
        )}

        {/* Impact summary */}
        {msg.impactSummary && (
          <div className="mt-2.5 flex items-start gap-2 px-2.5 py-2 rounded-xl bg-surface-container/40 border border-surface-container/60 text-[11px] text-on-surface-variant">
            <span className="material-symbols-outlined text-[14px] text-on-surface-variant/60 flex-shrink-0 mt-0.5">info</span>
            <span className="leading-relaxed">{msg.impactSummary}</span>
          </div>
        )}
      </div>

      {/* ── FOOTER: STATE-DEPENDENT CONTROLS ───────────────────────── */}
      <div className="px-4 pb-3.5 flex items-center justify-between gap-3 flex-wrap">

        {/* Left side: Status label or meta info */}
        <div className="flex items-center gap-1.5 min-w-0">
          {isApproved ? (
            <div className="flex items-center gap-1.5 text-emerald-700 text-[11px] font-semibold">
              <span className="material-symbols-outlined text-[16px] text-emerald-600">verified</span>
              <span>
                Approved &amp; executed by{' '}
                <span className="font-bold">{msg.approvedBy || currentUser?.name || 'You'}</span>
              </span>
              {msg.executedAt && (
                <span className="text-on-surface-variant font-normal">· {msg.executedAt}</span>
              )}
            </div>
          ) : isRejected ? (
            <div className="flex items-center gap-1.5 text-on-surface-variant text-[11px]">
              <span className="material-symbols-outlined text-[15px] text-outline">cancel</span>
              <span>
                Rejected by{' '}
                <span className="font-semibold">{msg.rejectedBy || currentUser?.name || 'You'}</span>
              </span>
              {msg.rejectedAt && (
                <span className="text-on-surface-variant/70">· {msg.rejectedAt}</span>
              )}
            </div>
          ) : (
            <span className="font-body-sm text-[11px] text-on-surface-variant italic">
              Awaiting human sign-off before execution
            </span>
          )}
        </div>

        {/* Right side: Action Buttons (only while pending) */}
        {!isSettled && (
          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
            {/* Reject */}
            <button
              onClick={handleReject}
              className="px-3 py-1.5 rounded-xl text-on-surface-variant hover:text-rose-700 hover:bg-rose-500/10 font-label-md text-label-sm transition-all border border-transparent hover:border-rose-500/20 flex items-center gap-1.5"
              title="Abort this action — execution will be cancelled"
            >
              <span className="material-symbols-outlined text-[15px]">cancel</span>
              <span>Reject</span>
            </button>

            {/* Edit Parameters */}
            <button
              onClick={handleEditToggle}
              className={`px-3 py-1.5 rounded-xl font-label-md text-label-sm transition-all flex items-center gap-1.5 border ${
                isEditing
                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-800'
                  : 'bg-surface-container border-surface-container-high text-on-surface hover:bg-surface-container-high'
              }`}
              title="Modify parameters before approving"
            >
              <span className="material-symbols-outlined text-[15px]">{isEditing ? 'edit_off' : 'edit'}</span>
              <span>{isEditing ? 'Cancel Edit' : 'Edit Parameters'}</span>
            </button>

            {/* Approve & Execute */}
            <button
              onClick={handleApprove}
              className="px-3.5 py-1.5 rounded-xl bg-primary text-on-primary hover:bg-primary/90 font-label-md text-label-sm shadow-xs flex items-center gap-1.5 transition-all focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
              title="Approve and execute this action on the target system"
            >
              <span className="material-symbols-outlined text-[15px]">check_circle</span>
              <span>Approve &amp; Execute</span>
            </button>
          </div>
        )}

        {/* Settled: show result tag */}
        {isApproved && msg.resultTag && (
          <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-800 font-code-sm text-[10px] font-bold flex items-center gap-1 border border-emerald-500/20 flex-shrink-0">
            <span className="material-symbols-outlined text-[13px]">check</span>
            {msg.resultTag}
          </span>
        )}
      </div>
    </section>
  );
}
