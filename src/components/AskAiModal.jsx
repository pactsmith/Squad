import { useState } from 'react';

/**
 * Ask Synapse AI / Meta AI Modal
 * Enables AI analysis, summarization, action item extraction, and smart reply drafting for any message.
 */
export default function AskAiModal({ message, currentChat, onClose, onInsertReply, onSendAiResponse }) {
  const [selectedPrompt, setSelectedPrompt] = useState('explain');
  const [customQuestion, setCustomQuestion] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [aiResponse, setAiResponse] = useState('');

  if (!message) return null;

  const quickPrompts = [
    { id: 'explain', label: 'Summarize & Explain', icon: 'auto_awesome', desc: 'Break down the key points in plain language' },
    { id: 'action-items', label: 'Extract Action Items', icon: 'checklist', desc: 'Identify immediate tasks and deliverables' },
    { id: 'draft-reply', label: 'Draft Smart Reply', icon: 'edit_note', desc: 'Craft a professional and concise response' },
    { id: 'technical', label: 'Technical Analysis', icon: 'code', desc: 'Analyze architectural and code implications' }
  ];

  const handleRunAi = (promptType = selectedPrompt, query = '') => {
    setIsThinking(true);
    setAiResponse('');

    setTimeout(() => {
      let result = '';
      const text = message.text || '';
      const sender = message.sender || 'team member';

      if (promptType === 'explain') {
        result = `📌 **Summary of message from ${sender}:**\n\n• Key Point: ${text.slice(0, 120)}${text.length > 120 ? '...' : ''}\n• Context: Relates to current squad objectives in ${currentChat?.title || 'the workspace'}.\n• Priority: Standard workflow communication with no detected blockers.`;
      } else if (promptType === 'action-items') {
        result = `✅ **Action Items Identified:**\n\n1. Review mentioned context from ${sender}.\n2. Sync dependencies with engineering lead.\n3. Validate operational telemetry and log outputs.`;
      } else if (promptType === 'draft-reply') {
        result = `Hi ${sender}, thanks for the update. I've noted the points and will follow up shortly with the team. Let's keep this aligned with our sprint milestones.`;
      } else if (promptType === 'technical') {
        result = `🛠️ **Synapse Architecture Analysis:**\n\n• Domain: Distributed Agent & Database Workflow\n• Impact: Low risk, maintains state synchronization\n• Recommendation: Monitor Supabase replication channel latency.`;
      } else if (query) {
        result = `🤖 **Synapse AI Response:**\n\nRegarding "${query}" for ${sender}'s message:\n"${text}"\n\nThe message appears well-formed and aligns with current squad objectives. Recommended next step is team confirmation.`;
      }

      setAiResponse(result);
      setIsThinking(false);
    }, 700);
  };

  return (
    <div 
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
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
              <span className="material-symbols-outlined text-[24px]">smart_toy</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">Ask Synapse AI</h3>
              <p className="font-body-xs text-body-xs text-on-surface-variant">
                Contextual intelligence on selected message
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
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

        {/* Action presets */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div>
            <label className="text-label-sm text-on-surface-variant font-medium block mb-2">
              Choose an AI Action:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {quickPrompts.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedPrompt(p.id);
                    handleRunAi(p.id);
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                    selectedPrompt === p.id 
                      ? 'bg-indigo-500/10 border-indigo-500/50 text-indigo-400 shadow-xs' 
                      : 'bg-surface-container-low hover:bg-surface-container border-surface-container text-on-surface'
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

          {/* Custom Question input */}
          <div className="space-y-1.5">
            <label className="text-label-sm text-on-surface-variant font-medium block">
              Or ask something specific:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && customQuestion.trim()) {
                    handleRunAi('custom', customQuestion.trim());
                  }
                }}
                placeholder="Ask about this message..."
                className="flex-1 bg-surface-container-low border border-surface-container rounded-xl px-3.5 py-2 text-body-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              <button
                onClick={() => customQuestion.trim() && handleRunAi('custom', customQuestion.trim())}
                disabled={!customQuestion.trim() || isThinking}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-label-md text-xs font-semibold disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">send</span>
                <span>Ask</span>
              </button>
            </div>
          </div>

          {/* AI Response Output */}
          {(isThinking || aiResponse) && (
            <div className="mt-4 p-4 rounded-2xl bg-surface-container-low/80 border border-surface-container-high/80 animate-in fade-in duration-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
                  <span className="material-symbols-outlined text-[16px] animate-spin">
                    {isThinking ? 'progress_activity' : 'sparkles'}
                  </span>
                  <span>{isThinking ? 'Synapse AI is thinking...' : 'AI Analysis & Output'}</span>
                </div>
                {aiResponse && !isThinking && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(aiResponse);
                    }}
                    className="text-[11px] text-on-surface-variant hover:text-on-surface flex items-center gap-1 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]">content_copy</span>
                    <span>Copy</span>
                  </button>
                )}
              </div>

              {isThinking ? (
                <div className="space-y-2 py-2">
                  <div className="h-3 bg-surface-container-high rounded animate-pulse w-3/4" />
                  <div className="h-3 bg-surface-container-high rounded animate-pulse w-1/2" />
                </div>
              ) : (
                <div className="font-body-sm text-body-sm text-on-surface whitespace-pre-line leading-relaxed">
                  {aiResponse}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-surface-container-low/60 border-t border-surface-container flex items-center justify-between flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-on-surface hover:bg-surface-container-high font-label-md text-label-md transition-colors cursor-pointer"
          >
            Close
          </button>
          {aiResponse && !isThinking && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onInsertReply?.(aiResponse);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">input</span>
                <span>Insert in Message Box</span>
              </button>
              <button
                onClick={() => {
                  onSendAiResponse?.(aiResponse);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-label-md text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">send</span>
                <span>Send to Squad</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

