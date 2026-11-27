import { useState } from 'react';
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface-container-lowest border border-surface-container-high/70 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-container flex-shrink-0 bg-surface-container-low/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[24px]">smart_toy</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">Ask AI Agents</h3>
              <p className="font-body-xs text-body-xs text-on-surface-variant">
                AI agents are not connected yet for general queries; route to executable agents below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask AI modal"
            className="w-8 h-8 rounded-full hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Selected message context */}
        <div className="px-6 py-3 bg-surface-container-low/50 border-b border-surface-container flex-shrink-0">
          <div className="p-3 rounded-2xl bg-surface-container-lowest border border-surface-container/70 shadow-xs text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-primary mb-1">
              <span className="material-symbols-outlined text-[15px]">chat</span>
              <span>{message.sender}</span>
              <span className="text-on-surface-variant font-normal">({message.time})</span>
            </div>
            <p className="text-on-surface line-clamp-3 italic">
              "{message.text}"
            </p>
          </div>
        </div>

        {/* Action presets and executable target selection */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div>
            <label className="text-label-sm text-on-surface-variant font-medium block mb-2">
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
                    className={`p-2.5 rounded-2xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary/10 border-primary/50 text-on-surface ring-1 ring-primary/40'
                        : 'bg-surface-container-low border-surface-container text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-primary">{agent.icon}</span>
                      <span className="font-semibold text-xs truncate">{agent.name}</span>
                    </div>
                    <span className="text-[10px] text-primary font-mono">{agent.handle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-label-sm text-on-surface-variant font-medium block mb-2">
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
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-surface-container border-primary/50 text-on-surface ring-1 ring-primary/30'
                        : 'bg-surface-container-low border-surface-container text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary">
                        {p.icon}
                      </span>
                      <span className="font-semibold text-xs">{p.label}</span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant leading-tight line-clamp-2">
                      {p.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-label-sm text-on-surface-variant font-medium block mb-1.5">
              Edit Message Prompt:
            </label>
            <textarea
              rows={3}
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder={`@${selectedAgentId} Your question about this message...`}
              className="w-full bg-surface-container-low border border-surface-container rounded-2xl p-3 text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none font-mono text-xs"
            />
          </div>

          {/* Optimistic Message Preview & Lifecycle Indicator */}
          <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-primary">visibility</span>
                <span>Optimistic Message Preview:</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold flex items-center gap-1 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                <span>Lifecycle: Pending / Sending</span>
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-primary text-on-primary text-xs leading-relaxed shadow-xs flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] text-on-primary/80 border-b border-white/20 pb-1 mb-1">
                <span className="font-semibold">Replying to: {message.sender}</span>
                <span className="font-mono">Ready to Dispatch</span>
              </div>
              <p className="font-body-sm whitespace-pre-wrap">{finalMessageText}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-surface-container-low/60 border-t border-surface-container flex items-center justify-between flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-label-md transition-colors cursor-pointer"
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
                className="px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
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
                className="px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary/90 font-label-md text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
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
