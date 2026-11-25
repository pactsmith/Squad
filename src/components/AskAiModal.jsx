import { useState } from 'react';

/**
 * Ask Synapse AI Modal
 * Currently displays an honest "not connected yet" state until an AI gateway is wired.
 */
export default function AskAiModal({ message, onClose }) {
  const [selectedPrompt] = useState(null);

  if (!message) return null;

  const quickPrompts = [
    { id: 'explain', label: 'Summarize & Explain', icon: 'auto_awesome', desc: 'Break down the key points in plain language' },
    { id: 'action-items', label: 'Extract Action Items', icon: 'checklist', desc: 'Identify immediate tasks and deliverables' },
    { id: 'draft-reply', label: 'Draft Smart Reply', icon: 'edit_note', desc: 'Craft a professional and concise response' },
    { id: 'technical', label: 'Technical Analysis', icon: 'code', desc: 'Analyze architectural and code implications' }
  ];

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
            <div className="w-10 h-10 rounded-2xl bg-surface-container flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[24px]">smart_toy</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">Ask Synapse AI</h3>
              <p className="font-body-xs text-body-xs text-on-surface-variant">
                AI agents are not connected yet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask Synapse AI modal"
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

        {/* Honest Not Connected Notice & Disabled Presets */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-xs text-on-surface">
            <span className="material-symbols-outlined text-[20px] text-amber-700 flex-shrink-0 mt-0.5">info</span>
            <div className="space-y-1">
              <p className="font-semibold text-on-surface">AI agents are not connected yet</p>
              <p className="text-on-surface-variant leading-relaxed">
                No LLM gateway is configured for this workspace. Message summarization, action item extraction, and smart replies are disabled until an AI service is connected.
              </p>
            </div>
          </div>

          <div className="opacity-55 pointer-events-none">
            <label className="text-label-sm text-on-surface-variant font-medium block mb-2">
              Planned AI Actions (Disabled):
            </label>
            <div className="grid grid-cols-2 gap-2">
              {quickPrompts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled
                  aria-disabled="true"
                  className={`p-3 rounded-2xl border text-left flex flex-col gap-1.5 ${
                    selectedPrompt === p.id
                      ? 'bg-surface-container border-surface-container-high text-on-surface'
                      : 'bg-surface-container-low border-surface-container text-on-surface-variant'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">
                      {p.icon}
                    </span>
                    <span className="font-semibold text-xs">{p.label}</span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant leading-tight">
                    {p.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-surface-container-low/60 border-t border-surface-container flex items-center justify-end flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-label-md transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
