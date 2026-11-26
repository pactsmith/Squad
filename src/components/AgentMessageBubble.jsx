import { getAgent, getAgentVisualIdentity } from '../data/agentRegistry';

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
            className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
              isSelected
                ? 'bg-primary border-primary text-white shadow-2xs'
                : 'border-surface-container-highest bg-surface-container-low text-transparent'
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
        className="max-w-xl sm:max-w-2xl bg-surface-container-lowest rounded-2xl rounded-tl-xs p-space-md shadow-xs border border-surface-container-high/70 relative group transition-all"
        style={{
          borderLeftWidth: '3px',
          borderLeftColor: identity.accentColor
        }}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            onOpenContextMenu?.(msg, { x: rect.right - 180, y: rect.bottom + 4 });
          }}
          className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-surface-container/90 hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs z-10"
          title="Message options"
        >
          <span className="material-symbols-outlined text-[16px]">keyboard_arrow_down</span>
        </button>

        <div className="flex items-center justify-between gap-3 mb-1.5 pr-6">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 shadow-xs"
              style={{
                backgroundColor: identity.avatarBg,
                color: identity.avatarText
              }}
            >
              <span className="material-symbols-outlined text-[17px]">
                {identity.icon}
              </span>
            </div>
            <span
              className="font-headline-sm text-label-md font-semibold truncate"
              style={{ color: identity.nameColor }}
            >
              {displayName}
            </span>
            {msg.role && (
              <span className="text-on-surface-variant font-normal text-body-sm hidden sm:inline truncate">
                ({msg.role})
              </span>
            )}
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 flex-shrink-0"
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
              <span>Agent</span>
            </span>
            {agentTypeLabel && (
              <span className="px-1.5 py-0.5 rounded bg-surface-container text-[10px] font-code-sm text-on-surface-variant border border-surface-container-high flex-shrink-0">
                {agentTypeLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            {msg.isPinned && (
              <span className="material-symbols-outlined text-[14px] text-primary" title="Pinned message">
                push_pin
              </span>
            )}
            {msg.isStarred && (
              <span className="material-symbols-outlined text-[14px] text-amber-400" title="Starred message">
                star
              </span>
            )}
            <span className="font-code-sm text-code-sm text-on-surface-variant">
              {msg.time}
            </span>
          </div>
        </div>

        {msg.forwarded && (
          <div className="flex items-center gap-1 text-[11px] italic text-on-surface-variant/80 mb-1.5 font-body-sm">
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
            className="mb-2 p-2 rounded-xl bg-surface-container-low/80 border-l-3 border-l-primary/80 border border-surface-container/60 cursor-pointer hover:bg-surface-container transition-colors text-xs"
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold text-primary mb-0.5">
              <span className="material-symbols-outlined text-[13px]">reply</span>
              <span>{msg.replyTo.sender}</span>
            </div>
            <p className="text-on-surface-variant truncate italic text-[11.5px]">
              {msg.replyTo.text}
            </p>
          </div>
        )}

        <p className="font-body-md text-body-md text-on-surface leading-relaxed whitespace-pre-line">
          {msg.text}
        </p>

        {/* SENSITIVE MCP ACTION CONFIRMATION CARD */}
        {msg.pendingAction && (
          <div className="mt-3 p-3.5 rounded-2xl bg-surface-container border border-amber-500/30 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs">
                <span className="material-symbols-outlined text-[18px]">gavel</span>
                <span>Permission Required · {msg.pendingAction.provider?.toUpperCase()}</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-code-sm uppercase font-bold bg-amber-500/20 text-amber-500">
                {msg.pendingAction.risk_level || 'Medium'} Risk
              </span>
            </div>

            <div className="font-body-sm text-xs text-on-surface space-y-1">
              <div className="font-semibold text-primary">
                Target Tool: <code>{msg.pendingAction.tool_name}</code>
              </div>
              {msg.pendingAction.arguments && (
                <div className="p-2 rounded-xl bg-surface-container-low font-code-sm text-[11px] text-on-surface-variant max-h-24 overflow-y-auto">
                  {Object.entries(msg.pendingAction.arguments).map(([k, v]) => (
                    <div key={k}><strong className="text-on-surface">{k}:</strong> {String(v)}</div>
                  ))}
                </div>
              )}
            </div>

            {msg.pendingAction.status === 'executed' ? (
              <div className="flex items-center gap-1.5 text-xs text-emerald-500 font-semibold pt-1">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                <span>Action Approved &amp; Executed</span>
              </div>
            ) : msg.pendingAction.status === 'rejected' ? (
              <div className="flex items-center gap-1.5 text-xs text-error font-semibold pt-1">
                <span className="material-symbols-outlined text-[16px]">cancel</span>
                <span>Action Cancelled by User</span>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-2 pt-1 border-t border-surface-container-high/60">
                <button
                  onClick={() => onRejectAction?.(msg)}
                  className="px-3 py-1.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-sm text-xs cursor-pointer"
                >
                  Reject
                </button>
                <button
                  onClick={() => onApproveAction?.(msg)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-label-sm text-xs font-semibold flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">check</span>
                  <span>Approve &amp; Execute</span>
                </button>
              </div>
            )}
          </div>
        )}

        {msg.toolUsed && (
          <div className="pt-2 mt-2 border-t border-surface-container/60 flex items-center justify-between text-body-sm">
            <span className="inline-flex items-center gap-1 font-code-sm text-[10px] text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded border border-surface-container">
              <span className="material-symbols-outlined text-[12px] text-primary">extension</span>
              <span>Used MCP Tool: <strong>{msg.toolUsed}</strong></span>
            </span>
          </div>
        )}

        {onFeedback && (
          <div className="pt-2 mt-2 border-t border-surface-container/50 flex items-center justify-between gap-2">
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
                className={`px-2 py-1 rounded-lg text-[11px] flex items-center gap-1 transition-colors border ${
                  feedbackRating === 'up'
                    ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant border-surface-container hover:bg-surface-container'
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
                className={`px-2 py-1 rounded-lg text-[11px] flex items-center gap-1 transition-colors border ${
                  feedbackRating === 'down'
                    ? 'bg-rose-500/15 text-rose-700 border-rose-500/30 font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant border-surface-container hover:bg-surface-container'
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
                className={`px-2 py-1 rounded-lg text-[11px] flex items-center gap-1 transition-colors border ${
                  feedbackRating === 'dismiss'
                    ? 'bg-amber-500/15 text-amber-800 border-amber-500/30 font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant border-surface-container hover:bg-surface-container'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span className="material-symbols-outlined text-[14px]">close</span>
                <span>Dismiss</span>
              </button>
            </div>
            {feedbackUnavailable ? (
              <span className="font-code-sm text-[10px] text-on-surface-variant">
                Feedback table not deployed
              </span>
            ) : feedbackError ? (
              <span className="font-code-sm text-[10px] text-error truncate max-w-[200px]">
                {feedbackError}
              </span>
            ) : null}
          </div>
        )}
      </div>
    </article>
  );
}
