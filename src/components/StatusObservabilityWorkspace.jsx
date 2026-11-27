import { useCallback, useEffect, useMemo, useState } from 'react';
import { useChatStore } from '../data/chatStore';
import { apiService } from '../data/apiService';
import { resolveAgentDisplayName } from './AgentThinkingIndicator';

const ACTIVE_RUN_STATUSES = new Set(['queued', 'thinking', 'processing']);

function formatTimestamp(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function statusBadgeStyle(status) {
  switch (status) {
    case 'thinking':
    case 'queued':
    case 'processing':
      return 'bg-primary/15 border-primary/30 text-primary';
    case 'completed':
      return 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400';
    case 'failed':
      return 'bg-error/15 border-error/30 text-error';
    default:
      return 'bg-white/[0.08] border-white/[0.12] text-on-surface-variant';
  }
}

export default function StatusObservabilityWorkspace() {
  const { chats } = useChatStore();
  const groupSquads = useMemo(
    () => (chats || []).filter((c) => c && c.type !== 'direct'),
    [chats]
  );

  const [selectedSquadId, setSelectedSquadId] = useState(() => groupSquads[0]?.id || '');
  const [runs, setRuns] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [runsError, setRunsError] = useState(null);
  const [tableMissing, setTableMissing] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState('disconnected');

  const activeSquadId = useMemo(() => {
    if (selectedSquadId && groupSquads.some((s) => s.id === selectedSquadId)) {
      return selectedSquadId;
    }
    return groupSquads[0]?.id || '';
  }, [selectedSquadId, groupSquads]);

  const activeSquad = useMemo(
    () => groupSquads.find((s) => s.id === activeSquadId) || null,
    [groupSquads, activeSquadId]
  );

  const loadRuns = useCallback(async (squadId) => {
    if (!squadId) {
      setRuns([]);
      setRunsError(null);
      setTableMissing(false);
      return;
    }
    setIsLoading(true);
    setRunsError(null);
    const res = await apiService.agents.getRecentRuns(squadId, 25);
    setIsLoading(false);
    if (res.tableMissing) {
      setTableMissing(true);
      setRuns([]);
      return;
    }
    setTableMissing(false);
    if (res.error) {
      setRunsError(res.error);
      return;
    }
    setRuns(Array.isArray(res.data) ? res.data : []);
  }, []);

  useEffect(() => {
    if (!activeSquadId) {
      setRuns([]);
      setRealtimeStatus('disconnected');
      return;
    }

    let isMounted = true;
    loadRuns(activeSquadId);

    const unsubscribe = apiService.agents.subscribeToAgentRuns(activeSquadId, {
      onStatusChange: (status) => {
        if (!isMounted) return;
        setRealtimeStatus(status || 'unknown');
      },
      onRunChange: (payload) => {
        if (!isMounted) return;
        const eventType = payload?.eventType;
        const row = payload?.new || {};
        const oldRow = payload?.old || {};
        const runId = row.id || oldRow.id;
        if (!runId) return;

        setRuns((prev) => {
          const remaining = prev.filter((r) => r.id !== runId);
          if (eventType === 'DELETE') return remaining;
          return [row, ...remaining].slice(0, 25);
        });
      }
    });

    return () => {
      isMounted = false;
      unsubscribe?.();
    };
  }, [activeSquadId, loadRuns]);

  const activeRunsCount = useMemo(
    () => runs.filter((r) => ACTIVE_RUN_STATUSES.has(r.status)).length,
    [runs]
  );

  const failedWorkflowMessages = useMemo(() => {
    const msgs = activeSquad?.messages || [];
    return msgs.filter((m) => m && (m.processingError || m.processingStatus === 'failed'));
  }, [activeSquad]);

  const metricCards = [
    {
      label: 'Active Agent Runs',
      value: tableMissing ? '—' : String(activeRunsCount),
      note: tableMissing ? 'agent_runs table not provisioned' : 'Live queued / thinking runs'
    },
    {
      label: 'Recent Workflow Runs',
      value: tableMissing ? '—' : String(runs.length),
      note: tableMissing ? 'agent_runs table not provisioned' : 'Last 25 runs in selected squad'
    },
    {
      label: 'Workflow Failures',
      value: String(failedWorkflowMessages.length),
      note: 'Messages with processingError in squad'
    },
    {
      label: 'Tokens / Latency / Traces',
      value: 'Unavailable',
      note: 'Telemetry ingestion not implemented'
    }
  ];

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden flex-col">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* 1. HEADER POD */}
        <header className="flex-shrink-0 plum-pod rounded-3xl px-5 py-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-headline-md text-headline-sm sm:text-headline-md text-on-surface font-bold tracking-tight">
                Agent Status &amp; Observability
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-code-sm text-[11px] font-semibold">
                Workflow Status Live
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/[0.08] text-on-surface-variant font-code-sm text-[11px]">
                Telemetry Metrics: Unavailable
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              Live squad workflow run states from <code className="text-xs">agent_runs</code>. Token usage, latency, and internal traces are not collected yet.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {groupSquads.length > 0 && (
              <select
                aria-label="Select squad for agent status"
                value={activeSquadId}
                onChange={(e) => setSelectedSquadId(e.target.value)}
                className="px-3 py-1.5 rounded-full bg-white/[0.08] border border-white/[0.12] text-xs text-on-surface focus:outline-none"
              >
                {groupSquads.map((squad) => (
                  <option key={squad.id} value={squad.id} className="bg-surface text-on-surface">
                    {squad.title || squad.id}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              disabled={!activeSquadId || isLoading}
              onClick={() => loadRuns(activeSquadId)}
              className="px-4 py-1.5 rounded-full font-label-md text-label-md flex items-center gap-1.5 bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-on-surface disabled:opacity-50 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">refresh</span>
              <span>{isLoading ? 'Refreshing...' : 'Refresh Status'}</span>
            </button>
          </div>
        </header>

        {/* 2. METRICS SUMMARY PODS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 flex-shrink-0">
          {metricCards.map((card) => (
            <div key={card.label} className="plum-pod rounded-2xl p-4">
              <span className="font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
                {card.label}
              </span>
              <p className="font-headline-md text-headline-sm text-on-surface font-bold mt-1">
                {card.value}
              </p>
              <span className="font-code-sm text-[11px] text-on-surface-variant/80 mt-0.5 block">
                {card.note}
              </span>
            </div>
          ))}
        </div>

        {/* 3. LIVE WORKFLOW RUNS & UNAVAILABLE TELEMETRY NOTICE */}
        <div className="flex-1 plum-pod rounded-3xl overflow-y-auto p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-headline-sm text-title-md text-on-surface font-semibold">
              Squad Agent Runs {activeSquad ? `· ${activeSquad.title}` : ''}
            </h2>
            <span className="font-code-sm text-[11px] text-on-surface-variant">
              Realtime channel: {realtimeStatus}
            </span>
          </div>

          {runsError && (
            <div role="alert" className="p-3.5 rounded-2xl bg-error/10 border border-error/25 text-xs text-error">
              Unable to load agent runs: {runsError}
            </div>
          )}

          {tableMissing && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-on-surface">
              The <code className="font-code-sm">agent_runs</code> table is not present in the connected database. Live run status will appear once the table is available.
            </div>
          )}

          {!activeSquadId ? (
            <div className="p-6 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-center text-xs text-on-surface-variant">
              Join or create a squad channel to inspect its agent workflow runs.
            </div>
          ) : runs.length === 0 && !isLoading && !runsError && !tableMissing ? (
            <div className="p-6 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-center space-y-1.5">
              <p className="text-sm font-semibold text-on-surface">No agent runs recorded yet for this squad</p>
              <p className="text-xs text-on-surface-variant">
                Send a message in {activeSquad?.title || 'this squad'} to observe queued, thinking, completed, and failed workflow runs in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {runs.map((run) => (
                <div
                  key={run.id}
                  className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-on-surface truncate">
                        {resolveAgentDisplayName(run.agent_id)}
                      </span>
                      {run.mode && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-on-surface-variant">
                          {run.mode}
                        </span>
                      )}
                    </div>
                    <p className="font-code-sm text-[11px] text-on-surface-variant mt-0.5">
                      Run {run.id} · {formatTimestamp(run.created_at)}
                    </p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full border font-code-sm text-[11px] font-semibold capitalize ${statusBadgeStyle(run.status)}`}>
                    {run.status || 'unknown'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {failedWorkflowMessages.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <h3 className="font-label-md text-xs text-error font-semibold uppercase tracking-wider">
                Failed / Retryable Workflow Messages ({failedWorkflowMessages.length})
              </h3>
              {failedWorkflowMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-3 rounded-2xl bg-error/10 border border-error/20 text-xs flex items-center justify-between gap-2"
                >
                  <span className="text-on-surface truncate">
                    {msg.processingError || 'agent_processing_failed'}
                  </span>
                  <span className="font-code-sm text-[11px] text-on-surface-variant flex-shrink-0">
                    {msg.retryable ? 'Retryable' : 'Non-retryable'}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 rounded-2xl bg-black/20 border border-dashed border-white/15 text-xs text-on-surface-variant space-y-1">
            <p className="font-semibold text-on-surface">Unavailable Observability Metrics</p>
            <p>
              CPU/memory utilization, per-call token consumption, MCP gateway latency histograms, and internal agent reasoning traces are not emitted by the backend yet and remain intentionally unpopulated.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
