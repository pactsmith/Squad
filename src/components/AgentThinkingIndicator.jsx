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
  if (names.length === 0) return 'Agent is thinking...';
  if (names.length === 1) return `${names[0]} is thinking...`;
  return `${names.join(', ')} are thinking...`;
}

export default function AgentThinkingIndicator({ runs = [], error = null }) {
  const active = (runs || []).filter(
    (r) => r && (r.status === 'queued' || r.status === 'thinking')
  );

  if (active.length === 0 && !error) return null;

  if (active.length === 0 && error) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 my-1.5 rounded-xl bg-surface-container-low border border-surface-container text-[11px] text-on-surface-variant">
        <span className="material-symbols-outlined text-[14px] text-amber-700">info</span>
        <span>Agent status unavailable: {error}</span>
      </div>
    );
  }

  const firstAgentId = active[0].agent_id || active[0].agentId;
  const identity = getAgentVisualIdentity(firstAgentId || 'tech-lead');
  const label = formatThinkingLabel(active);

  return (
    <div
      className="flex items-center gap-2.5 px-3.5 py-2 my-2 max-w-md rounded-2xl rounded-tl-xs bg-white/[0.08] backdrop-blur-lg border border-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
      role="status"
      aria-live="polite"
    >
      <div
        className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: identity.avatarBg, color: identity.avatarText }}
      >
        <span className="material-symbols-outlined text-[15px]">{identity.icon}</span>
      </div>
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="w-2 h-2 rounded-full animate-pulse flex-shrink-0"
          style={{ backgroundColor: identity.dotColor }}
        />
        <span className="font-body-sm text-[12px] text-on-surface-variant font-medium truncate">
          {label}
        </span>
      </div>
    </div>
  );
}
