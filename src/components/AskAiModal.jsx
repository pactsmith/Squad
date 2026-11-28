import { useState, useEffect } from 'react';
import { EXECUTABLE_AGENTS } from '../data/agentRegistry';

/**
 * Ask Synapse AI Modal
 * Routes contextual prompts to genuine backend-executable agents (Tech Lead, QA Agent, Product Manager).
 * Invalid @ai targets are removed in favor of real executable agents.
 */
export default function AskAiModal({ message, onClose, onInsertMention, onSendPrompt }) {
  const [selectedAgentId, setSelectedAgentId] = useState('tech-lead');
  const [customQuery, setCustomQuery] = useState('');
  const [selectedPromptId, setSelectedPromptId] = useState(null);

  useEffect(() => {
    if (!message) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [message, onClose]);

  if (!message) return null;

  const quickPrompts = [
    {
      id: 'technical',
      label: 'Technical Analysis',
      icon: 'architecture',
      agentId: 'tech-lead',
      desc: 'Architectural analysis, system stability & failure modes',
      buildText: (text) => `@tech-lead Perform a technical and architectural review for this message: "${text}"`
    },
    {
      id: 'testing',
      label: 'Edge Cases & Verification',
      icon: 'flaky',
      agentId: 'qa-agent',
      desc: 'Identify edge cases, regression risks & verification criteria',
      buildText: (text) => `@qa-agent Identify potential edge cases and verification steps for: "${text}"`
    },
    {
      id: 'explain',
      label: 'Summarize & Explain',
      icon: 'inventory_2',
      agentId: 'product-mgr',
      desc: 'Synthesize key points and business context in plain language',
      buildText: (text) => `@product-mgr Summarize the key points and implications of this message: "${text}"`
    },
    {
      id: 'action-items',
      label: 'Extract Action Items',
      icon: 'checklist',
      agentId: 'product-mgr',
      desc: 'Extract immediate deliverables, assignments, and follow-ups',
      buildText: (text) => `@product-mgr Extract actionable next steps and deliverables from: "${text}"`
    }
  ];

  const handleSelectQuickPrompt = (prompt) => {
    setSelectedPromptId(prompt.id);
    setSelectedAgentId(prompt.agentId);
    const generated = prompt.buildText(message.text || '');
    setCustomQuery(generated);
  };

  const handleCustomAgentChange = (aid) => {
    setSelectedAgentId(aid);
    if (!customQuery || customQuery.startsWith('@')) {
      const remainder = customQuery ? customQuery.replace(/^@\S+\s*/, '') : `Please review: "${message.text || ''}"`;
      setCustomQuery(`@${aid} ${remainder}`);
    }
  };

  const finalMessageText = customQuery.trim() || `@${selectedAgentId} Regarding "${message.text || ''}": please review.`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg lp-rv-card border border-[var(--rv-rim)] rounded-3xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--lp-line)] flex-shrink-0 bg-[var(--lp-sunken)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--lp-agent-soft)] border border-[var(--lp-line-2)] flex items-center justify-center text-[var(--lp-agent)]">
              <span className="material-symbols-outlined text-[24px]">smart_toy</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-base font-semibold text-[var(--lp-ink)]">Ask AI Agents</h3>
              <p className="text-xs text-[var(--lp-muted)]">
                AI agents are not connected yet for general queries; route to executable agents below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask AI modal"
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Selected message context */}
        <div className="px-6 py-3 bg-[var(--lp-sunken)] border-b border-[var(--lp-line)] flex-shrink-0">
          <div className="p-3 rounded-2xl bg-[var(--lp-raised)] border border-[var(--lp-line)] text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--lp-agent)] mb-1">
              <span className="material-symbols-outlined text-[15px]">chat</span>
              <span>{message.sender}</span>
              <span className="text-[var(--lp-muted)] font-normal">({message.time})</span>
            </div>
            <p className="text-[var(--lp-ink)] line-clamp-3 italic">
              "{message.text}"
            </p>
          </div>
        </div>

        {/* Action presets and executable target selection */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div>
            <label className="text-xs text-[var(--lp-muted)] font-medium block mb-2">
              Select an Executable Target Agent:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {EXECUTABLE_AGENTS.map((agent) => {
                const isSelected = selectedAgentId === agent.id;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => handleCustomAgentChange(agent.id)}
                    className={`p-2.5 rounded-2xl border text-left flex flex-col gap-1 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                      isSelected
                        ? 'bg-[var(--lp-agent-soft)] border-[var(--lp-agent)]/50 text-[var(--lp-ink)] ring-1 ring-[var(--lp-agent)]/40'
                        : 'bg-[var(--lp-sunken)] border-[var(--lp-line)] text-[var(--lp-muted)] hover:bg-[var(--lp-raised-2)] hover:text-[var(--lp-ink)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-[var(--lp-agent)]">{agent.icon}</span>
                      <span className="font-semibold text-xs truncate">{agent.name}</span>
                    </div>
                    <span className="text-[10px] text-[var(--lp-muted)] font-mono">{agent.handle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs text-[var(--lp-muted)] font-medium block mb-2">
              Quick Prompt Templates:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {quickPrompts.map((p) => {
                const isSelected = selectedPromptId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectQuickPrompt(p)}
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-1.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                      isSelected
                        ? 'bg-[var(--lp-raised-2)] border-[var(--lp-agent)]/50 text-[var(--lp-ink)] ring-1 ring-[var(--lp-agent)]/30'
                        : 'bg-[var(--lp-sunken)] border-[var(--lp-line)] text-[var(--lp-muted)] hover:bg-[var(--lp-raised-2)] hover:text-[var(--lp-ink)]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-[var(--lp-agent)]">
                        {p.icon}
                      </span>
                      <span className="font-semibold text-xs">{p.label}</span>
                    </div>
                    <span className="text-[11px] text-[var(--lp-muted)] leading-tight line-clamp-2">
                      {p.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs text-[var(--lp-muted)] font-medium block mb-1.5">
              Edit Message Prompt:
            </label>
            <textarea
              rows={3}
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder={`@${selectedAgentId} Your question about this message…`}
              className="w-full bg-[var(--lp-sunken)] border border-[var(--lp-line-2)] rounded-2xl p-3 text-xs text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)]/40 resize-none font-mono"
            />
          </div>

          {/* Optimistic Message Preview & Lifecycle Indicator */}
          <div className="p-3.5 rounded-2xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--lp-muted)] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[var(--lp-agent)]">visibility</span>
                <span>Optimistic Message Preview:</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--lp-agent-soft)] text-[var(--lp-agent)] text-[10px] font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-agent)] animate-pulse motion-reduce:animate-none" />
                <span>Lifecycle: Pending / Sending</span>
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--lp-agent)] text-[var(--lp-on-agent)] text-xs leading-relaxed shadow-xs flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] opacity-80 border-b border-black/15 pb-1 mb-1">
                <span className="font-semibold">Replying to: {message.sender}</span>
                <span>Ready to Dispatch</span>
              </div>
              <p className="whitespace-pre-wrap">{finalMessageText}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[var(--lp-sunken)] border-t border-[var(--lp-line)] flex items-center justify-between flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[var(--lp-raised)] hover:bg-[var(--lp-raised-2)] border border-[var(--lp-line-2)] text-[var(--lp-ink)] text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            {onInsertMention && (
              <button
                type="button"
                onClick={() => {
                  onInsertMention(finalMessageText);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-[var(--lp-raised)] hover:bg-[var(--lp-raised-2)] border border-[var(--lp-line-2)] text-[var(--lp-ink)] text-xs font-medium transition-colors duration-150 flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
              >
                <span className="material-symbols-outlined text-[16px]">input</span>
                <span>Insert in Composer</span>
              </button>
            )}
            {onSendPrompt && (
              <button
                type="button"
                onClick={() => {
                  onSendPrompt(finalMessageText);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] text-[var(--lp-on-agent)] hover:bg-[var(--lp-agent-2)] text-xs font-semibold shadow-xs transition-colors duration-150 flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
              >
                <span className="material-symbols-outlined text-[16px]">send</span>
                <span>Send to Squad</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
