import { useState } from 'react';
import { apiService } from '../data/apiService';

const QUICK_PROMPTS = [
  {
    id: 'explain',
    label: 'Summarize & Explain',
    icon: 'auto_awesome',
    desc: 'Break down the key points in plain language',
    instruction: 'Summarize and explain the key points of this message in plain language:'
  },
  {
    id: 'action-items',
    label: 'Extract Action Items',
    icon: 'checklist',
    desc: 'Identify immediate tasks and deliverables',
    instruction: 'Extract immediate action items and deliverables from this message:'
  },
  {
    id: 'draft-reply',
    label: 'Draft Smart Reply',
    icon: 'edit_note',
    desc: 'Craft a professional and concise response',
    instruction: 'Draft a concise, professional reply to this message:'
  },
  {
    id: 'technical',
    label: 'Technical Analysis',
    icon: 'code',
    desc: 'Analyze architectural and code implications',
    instruction: 'Provide a technical analysis of the architectural or code implications in this message:'
  }
];

/**
 * Ask Synapse AI Modal
 * Routes message-scoped AI requests through the authenticated universal squad message router
 * (`POST /api/v1/squads/{squadId}/messages`) and displays only safe, user-facing agent replies.
 */
export default function AskAiModal({
  message,
  squadId,
  currentUser,
  isDirectChat = false,
  onSuccess,
  onClose
}) {
  const [selectedPromptId, setSelectedPromptId] = useState(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [replies, setReplies] = useState([]);
  const [statusNote, setStatusNote] = useState(null);

  if (!message) return null;

  const canSubmit = Boolean(squadId) && !isDirectChat && !isSubmitting;

  const handleAsk = async (promptId, promptInstruction) => {
    if (!canSubmit) return;
    const trimmed = String(promptInstruction || '').trim();
    if (!trimmed) return;

    setSelectedPromptId(promptId);
    setIsSubmitting(true);
    setErrorMsg(null);
    setStatusNote(null);
    setReplies([]);

    const clientMsgId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const senderName = currentUser?.name || 'Member';
    const roleTitle = currentUser?.role || 'Member';
    const senderId = currentUser?.id || currentUser?.dbId || 'user';
    const snippet = String(message.text || '').slice(0, 500);
    const fullText = `@ai ${trimmed}\n\n> ${message.sender}: "${snippet}"`;

    try {
      const result = await apiService.messages.sendMessage({
        id: clientMsgId,
        squadId,
        senderId,
        senderName,
        roleTitle,
        text: fullText,
        type: 'message',
        replyTo: {
          id: message.id,
          sender: message.sender,
          text: message.text
        }
      });

      if (result.error) {
        setErrorMsg(result.error);
        return;
      }

      if (result.processingStatus === 'failed') {
        setErrorMsg(
          result.retryable
            ? 'Agent processing encountered a temporary error. Please try again.'
            : `Agent processing could not complete (${result.errorCode || 'configuration_error'}).`
        );
        return;
      }

      const safeReplies = Array.isArray(result.agentReplies)
        ? result.agentReplies.map((r) => ({
            id: r.id,
            sender: r.sender || 'Squad Agent',
            role: r.role || 'Agent',
            text: r.text || ''
          }))
        : [];

      if (onSuccess) {
        onSuccess({
          userMessage: result.data,
          agentReplies: result.agentReplies || []
        });
      }

      if (safeReplies.length > 0) {
        setReplies(safeReplies);
      } else if (result.processingStatus === 'processing') {
        setStatusNote('Request submitted to squad agents. Replies will appear in the chat once ready.');
      } else {
        setStatusNote('Request sent to the squad, but no configured agent chose to respond.');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to reach squad AI pipeline.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (!customPrompt.trim() || !canSubmit) return;
    handleAsk('custom', customPrompt.trim());
  };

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
            <div className="w-10 h-10 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">smart_toy</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">Ask Synapse AI</h3>
              <p className="font-body-xs text-body-xs text-on-surface-variant">
                {isDirectChat
                  ? 'Available in squad channels with configured AI agents'
                  : 'Routes through your squad’s configured AI workflow'}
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

        {/* Actions & Results */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          {isDirectChat && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-xs text-on-surface">
              <span className="material-symbols-outlined text-[20px] text-amber-700 flex-shrink-0 mt-0.5">info</span>
              <div className="space-y-1">
                <p className="font-semibold text-on-surface">Squad channel required</p>
                <p className="text-on-surface-variant leading-relaxed">
                  Ask Synapse AI routes through squad-configured AI agents and is not available in 1-on-1 direct chats.
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="text-label-sm text-on-surface-variant font-medium block mb-2">
              Quick AI Actions:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_PROMPTS.map((p) => {
                const isSelected = selectedPromptId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!canSubmit}
                    onClick={() => handleAsk(p.id, p.instruction)}
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-1.5 transition-colors ${
                      !canSubmit
                        ? 'opacity-55 cursor-not-allowed bg-surface-container-low border-surface-container text-on-surface-variant'
                        : isSelected
                        ? 'bg-primary/10 border-primary/40 text-on-surface cursor-pointer'
                        : 'bg-surface-container-low hover:bg-surface-container border-surface-container text-on-surface cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary">
                        {p.icon}
                      </span>
                      <span className="font-semibold text-xs">{p.label}</span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant leading-tight">
                      {p.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleCustomSubmit} className="space-y-2">
            <label htmlFor="ask-ai-custom-input" className="text-label-sm text-on-surface-variant font-medium block">
              Or ask a custom question:
            </label>
            <div className="flex gap-2">
              <input
                id="ask-ai-custom-input"
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                disabled={!canSubmit}
                placeholder="Ask your squad agents about this message..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-surface-container-low border border-surface-container text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={!canSubmit || !customPrompt.trim()}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-95 transition-opacity cursor-pointer"
              >
                {isSubmitting ? 'Asking...' : 'Ask'}
              </button>
            </div>
          </form>

          {isSubmitting && (
            <div role="status" className="p-3.5 rounded-2xl bg-primary/10 border border-primary/25 flex items-center gap-2.5 text-xs text-on-surface">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse flex-shrink-0" />
              <span>Routing request to squad AI agents...</span>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-3.5 rounded-2xl bg-error/10 border border-error/25 flex items-start gap-2.5 text-xs text-error">
              <span className="material-symbols-outlined text-[18px] flex-shrink-0">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {statusNote && !errorMsg && (
            <div role="status" className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container text-xs text-on-surface-variant">
              {statusNote}
            </div>
          )}

          {replies.length > 0 && (
            <div className="space-y-2.5" aria-live="polite">
              <span className="text-label-sm text-on-surface-variant font-medium block">
                Squad Agent Response:
              </span>
              {replies.map((reply) => (
                <div
                  key={reply.id}
                  className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container space-y-1.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">{reply.sender}</span>
                    {reply.role && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
                        {reply.role}
                      </span>
                    )}
                  </div>
                  <p className="text-on-surface whitespace-pre-wrap leading-relaxed">
                    {reply.text}
                  </p>
                </div>
              ))}
            </div>
          )}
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
