import { getAgent, getAgentVisualIdentity } from '../data/agentRegistry';

export function resolveAgentDisplayName(agentId) {
  if (!agentId) return 'Agent';
  return getAgent(agentId)?.name || getAgentVisualIdentity(agentId).name || agentId;
}

export function formatThinkingLabel(runs = []) {
  const active = (runs || []).filter(
    (r) => r && (r.status === 'queued' || r.status === 'thinking')
  );
  if (active.length === 0) return '';

  const names = [];
  for (const run of active) {
    const label = resolveAgentDisplayName(run.agent_id || run.agentId);
    if (label && !names.includes(label)) {
      names.push(label);
    }
  }
  if (names.length === 0) return 'Agent is thinking…';
  if (names.length === 1) return `${names[0]} is thinking…`;
  return `${names.join(', ')} are thinking…`;
}

export default function AgentThinkingIndicator({ runs = [], error = null }) {
  const active = (runs || []).filter(
    (r) => r && (r.status === 'queued' || r.status === 'thinking')
  );

  if (active.length === 0 && !error) return null;

  if (active.length === 0 && error) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 my-1.5 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-xs text-[var(--lp-muted)]">
        <span className="material-symbols-outlined text-[14px] text-[var(--lp-warn)] flex-shrink-0">info</span>
        <span>Agent status unavailable: {error}</span>
      </div>
    );
  }

  const firstAgentId = active[0].agent_id || active[0].agentId;
  const identity = getAgentVisualIdentity(firstAgentId || 'tech-lead');
  const label = formatThinkingLabel(active);

  return (
    <div
      className="flex items-center gap-3 px-3.5 py-2 my-2 max-w-md rounded-2xl rounded-tl-sm bg-[var(--lp-raised)] border border-[var(--lp-agent-soft)] shadow-sm"
      role="status"
      aria-live="polite"
    >
      <div
        className="w-7 h-7 flex items-center justify-center flex-shrink-0"
        style={{
          borderRadius: 'var(--lp-agent-radius, 30% 30% 30% 9%)',
          backgroundColor: identity.avatarBg || 'var(--lp-agent-soft)',
          color: identity.avatarText || 'var(--lp-agent)'
        }}
      >
        <span className="material-symbols-outlined text-[16px]">{identity.icon || 'smart_toy'}</span>
      </div>
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-1 flex-shrink-0" aria-hidden="true">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-agent)] animate-pulse motion-reduce:animate-none" />
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-agent)] animate-pulse motion-reduce:animate-none [animation-delay:180ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-agent)] animate-pulse motion-reduce:animate-none [animation-delay:360ms]" />
        </div>
        <span className="text-xs text-[var(--lp-ink-2)] font-medium truncate">
          {label}
        </span>
      </div>
    </div>
  );
}
