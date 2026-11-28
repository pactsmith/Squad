import { getAgent, getAgentVisualIdentity } from '../data/agentRegistry';
import { isAgentStatusOnlyMessage } from '../data/messageUtils';

const SENDER_TO_AGENT_ID = {
  'Tech Lead': 'tech-lead',
  'Backend Engineer': 'backend-eng',
  'QA Agent': 'qa-agent',
  'Product Manager': 'product-mgr',
  'Security Agent': 'security-agent',
  'Database Architect': 'database-arch',
  'Workspace Router': 'workspace-router'
};

export function resolveAgentMessageMeta(msg) {
  const agentId = msg?.agentId || SENDER_TO_AGENT_ID[msg?.sender] || 'unknown-agent';
  const agentRecord = getAgent(agentId);
  const identity = getAgentVisualIdentity(
    agentId,
    msg?.agentType || (msg?.isSpecialist ? 'temporary' : 'permanent')
  );
  const displayName = agentRecord?.name || msg?.sender || identity.name || 'Agent';
  return {
    agentId,
    agentRecord,
    identity,
    displayName
  };
}

export default function AgentMessageBubble({
  msg,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  onOpenContextMenu,
  onJumpToReply,
  onApproveAction,
  onRejectAction,
  feedbackRating = null,
  feedbackSubmitting = false,
  feedbackError = null,
  feedbackUnavailable = false,
  onFeedback
}) {
  if (isAgentStatusOnlyMessage(msg)) {
    return null;
  }

  const { agentId, identity, displayName } = resolveAgentMessageMeta(msg);
  const agentTypeLabel = msg?.agentType ? String(msg.agentType) : null;

  return (
    <article
      id={`msg-${msg.id}`}
      className="flex items-start justify-start my-2 group/msg-row"
    >
      {selectionMode && (
        <div
          onClick={() => onToggleSelect?.(msg.id)}
          className="pt-3 pr-2.5 cursor-pointer flex-shrink-0"
        >
          <div
            className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors duration-150 ${
              isSelected
                ? 'bg-[var(--lp-agent)] border-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                : 'border-[var(--lp-line-2)] bg-[var(--lp-sunken)] text-transparent'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">check</span>
          </div>
        </div>
      )}

      <div
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onOpenContextMenu?.(msg, { x: e.clientX, y: e.clientY });
        }}
        className="max-w-xl sm:max-w-2xl bg-[var(--lp-raised)] rounded-2xl rounded-tl-xs p-4 border border-[var(--lp-agent-soft)] relative group transition-colors duration-150 shadow-sm"
        style={{
          borderLeftWidth: '3px',
          borderLeftColor: identity.accentColor || 'var(--lp-agent)'
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            onOpenContextMenu?.(msg, { x: rect.right - 180, y: rect.bottom + 4 });
          }}
          className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed text-[var(--lp-muted)] hover:text-[var(--lp-ink)] flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-150 cursor-pointer shadow-xs z-10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)]"
          title="Message options"
          aria-label="Message options"
        >
          <span className="material-symbols-outlined text-[16px]">keyboard_arrow_down</span>
        </button>

        <div className="flex items-center justify-between gap-3 mb-1.5 pr-6">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            {/* Agent Squircle Avatar */}
            <div
              className="w-7 h-7 flex items-center justify-center flex-shrink-0 shadow-xs"
              style={{
                borderRadius: 'var(--lp-agent-radius, 30% 30% 30% 9%)',
                backgroundColor: identity.avatarBg || 'var(--lp-agent-soft)',
                color: identity.avatarText || 'var(--lp-agent)'
              }}
            >
              <span className="material-symbols-outlined text-[16px]">
                {identity.icon || 'smart_toy'}
              </span>
            </div>
            <span
              className="font-headline-sm text-xs font-semibold truncate"
              style={{ color: identity.nameColor || 'var(--lp-ink)' }}
            >
              {displayName}
            </span>
            {msg.role && (
              <span className="text-[var(--lp-muted)] font-normal text-xs hidden sm:inline truncate">
                ({msg.role})
              </span>
            )}
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1 flex-shrink-0"
              style={{
                backgroundColor: identity.badgeBg || 'var(--lp-agent-soft)',
                color: identity.badgeText || 'var(--lp-agent)',
                border: `1px solid ${identity.badgeBorder || 'var(--lp-line-2)'}`
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: identity.dotColor || 'var(--lp-agent)' }}
              />
              <span>AI</span>
            </span>
            {agentTypeLabel && (
              <span className="px-1.5 py-0.5 rounded bg-[var(--lp-sunken)] text-[10px] font-mono text-[var(--lp-muted)] border border-[var(--lp-line)] flex-shrink-0">
                {agentTypeLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            {msg.isPinned && (
              <span className="material-symbols-outlined text-[14px] text-[var(--lp-agent)]" title="Pinned message">
                push_pin
              </span>
            )}
            {msg.isStarred && (
              <span className="material-symbols-outlined text-[14px] text-[var(--lp-warn)]" title="Starred message">
                star
              </span>
            )}
            <span className="font-mono text-[11px] text-[var(--lp-muted)]">
              {msg.time}
            </span>
          </div>
        </div>

        {msg.forwarded && (
          <div className="flex items-center gap-1 text-[11px] italic text-[var(--lp-muted)] mb-1.5 font-body-sm">
            <span className="material-symbols-outlined text-[13px]">forward</span>
            <span>Forwarded</span>
          </div>
        )}

        {msg.replyTo && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              onJumpToReply?.(msg.replyTo.id);
            }}
            className="mb-2 p-2 rounded-xl bg-[var(--lp-sunken)] border-l-2 border-l-[var(--lp-agent)] border border-[var(--lp-line)] cursor-pointer hover:bg-[var(--lp-raised-2)] transition-colors duration-150 text-xs"
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--lp-agent)] mb-0.5">
              <span className="material-symbols-outlined text-[13px]">reply</span>
              <span>{msg.replyTo.sender}</span>
            </div>
            <p className="text-[var(--lp-muted)] truncate italic text-[11px]">
              {msg.replyTo.text}
            </p>
          </div>
        )}

        <p className="font-body-md text-xs sm:text-sm text-[var(--lp-ink)] leading-relaxed whitespace-pre-line">
          {msg.text}
        </p>

        {/* SENSITIVE MCP ACTION CONFIRMATION CARD */}
        {msg.pendingAction && (
          <div className="mt-3 p-3.5 rounded-xl border border-[var(--lp-warn)]/30 bg-[var(--lp-sunken)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] font-semibold text-[11px]">
                <span className="material-symbols-outlined text-[15px]">gavel</span>
                <span>Needs your sign-off · {msg.pendingAction.provider?.toUpperCase()}</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border border-[var(--lp-warn)]/30">
                {msg.pendingAction.risk_level || 'Medium'} risk
              </span>
            </div>

            <div className="font-body-sm text-xs text-[var(--lp-ink)] space-y-1.5">
              <div className="font-semibold text-[var(--lp-agent)]">
                Target Tool: <code className="font-mono text-xs">{msg.pendingAction.tool_name}</code>
              </div>
              {msg.pendingAction.arguments && (
                <div className="p-2.5 rounded-xl bg-[var(--lp-bg)] border border-[var(--lp-line)] font-mono text-[11px] text-[var(--lp-muted)] max-h-24 overflow-y-auto">
                  {Object.entries(msg.pendingAction.arguments).map(([k, v]) => (
                    <div key={k}><strong className="text-[var(--lp-ink)]">{k}:</strong> {String(v)}</div>
                  ))}
                </div>
              )}
            </div>

            {msg.pendingAction.status === 'executed' ? (
              <div className="flex items-center gap-1.5 text-xs text-[var(--lp-ok)] font-semibold pt-1">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                <span>Action Approved &amp; Executed</span>
              </div>
            ) : msg.pendingAction.status === 'rejected' ? (
              <div className="flex items-center gap-1.5 text-xs text-[var(--lp-danger)] font-semibold pt-1">
                <span className="material-symbols-outlined text-[16px]">cancel</span>
                <span>Action Cancelled by User</span>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--lp-line)]">
                <button
                  type="button"
                  onClick={() => onRejectAction?.(msg)}
                  className="px-3.5 py-1.5 rounded-lg bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 border border-[var(--lp-line-2)] text-[var(--lp-ink)] text-xs font-medium cursor-pointer transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="whitespace-nowrap">Reject</span>
                </button>
                <button
                  type="button"
                  onClick={() => onApproveAction?.(msg)}
                  className="px-4 py-1.5 rounded-lg bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[15px]">check</span>
                  <span className="whitespace-nowrap">Approve</span>
                </button>
              </div>
            )}
          </div>
        )}

        {msg.toolUsed && (
          <div className="pt-2 mt-2 border-t border-[var(--lp-line)] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-[10px] text-[var(--lp-muted)] bg-[var(--lp-sunken)] px-2 py-0.5 rounded border border-[var(--lp-line)]">
              <span className="material-symbols-outlined text-[12px] text-[var(--lp-agent)]">extension</span>
              <span>Used MCP Tool: <strong className="text-[var(--lp-ink)] font-mono">{msg.toolUsed}</strong></span>
            </span>
          </div>
        )}

        {onFeedback && (
          <div className="pt-2 mt-2 border-t border-[var(--lp-line)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={feedbackSubmitting || feedbackUnavailable}
                onClick={(e) => {
                  e.stopPropagation();
                  onFeedback(msg, agentId, 'up');
                }}
                aria-label="Helpful agent reply"
                title="Helpful"
                className={`px-2 py-1 rounded-lg text-[11px] flex items-center gap-1 transition-colors duration-150 border active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)] ${
                  feedbackRating === 'up'
                    ? 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border-[var(--lp-ok)]/40 font-semibold'
                    : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border-[var(--lp-line)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised-2)]'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span className="material-symbols-outlined text-[14px]">thumb_up</span>
              </button>
              <button
                type="button"
                disabled={feedbackSubmitting || feedbackUnavailable}
                onClick={(e) => {
                  e.stopPropagation();
                  onFeedback(msg, agentId, 'down');
                }}
                aria-label="Unhelpful agent reply"
                title="Not helpful"
                className={`px-2 py-1 rounded-lg text-[11px] flex items-center gap-1 transition-colors duration-150 border active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)] ${
                  feedbackRating === 'down'
                    ? 'bg-[var(--lp-danger)]/15 text-[var(--lp-danger)] border-[var(--lp-danger)]/40 font-semibold'
                    : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border-[var(--lp-line)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised-2)]'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span className="material-symbols-outlined text-[14px]">thumb_down</span>
              </button>
              <button
                type="button"
                disabled={feedbackSubmitting || feedbackUnavailable}
                onClick={(e) => {
                  e.stopPropagation();
                  onFeedback(msg, agentId, 'dismiss');
                }}
                aria-label="Dismiss agent reply"
                title="Dismiss"
                className={`px-2 py-1 rounded-lg text-[11px] flex items-center gap-1 transition-colors duration-150 border active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)] ${
                  feedbackRating === 'dismiss'
                    ? 'bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border-[var(--lp-warn)]/40 font-semibold'
                    : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border-[var(--lp-line)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised-2)]'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span className="material-symbols-outlined text-[14px]">close</span>
                <span className="whitespace-nowrap">Dismiss</span>
              </button>
            </div>
            {feedbackUnavailable ? (
              <span className="text-[10px] text-[var(--lp-muted)]">
                Feedback table not deployed
              </span>
            ) : feedbackError ? (
              <span className="text-[10px] text-[var(--lp-danger)] truncate max-w-[200px]">
                {feedbackError}
              </span>
            ) : null}
          </div>
        )}
      </div>
    </article>
  );
}
