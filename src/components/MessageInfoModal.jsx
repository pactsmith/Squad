import { useState } from 'react';

/**
 * WhatsApp-style Message Info Modal
 * Displays sender information, message content preview, delivered timestamp, and read status.
 */
export default function MessageInfoModal({ message, currentChat, onClose }) {
  if (!message) return null;

  const formattedDate = message.createdAt 
    ? new Date(message.createdAt).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    : 'Today';
  const formattedTime = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : (message.time || 'Just now');

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg bg-surface-container-lowest border border-surface-container-high/70 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-container">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">info</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">Message info</h3>
              <p className="font-body-xs text-body-xs text-on-surface-variant truncate max-w-[280px]">
                {currentChat?.title || 'Chat'}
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

        {/* Message preview bubble */}
        <div className="p-6 bg-surface-container-low/40 border-b border-surface-container">
          <div className="bg-surface-container-lowest border border-surface-container rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-headline-sm text-label-md font-semibold text-primary">
                {message.sender}
              </span>
              <span className="font-code-sm text-code-sm text-on-surface-variant">
                {message.time || formattedTime}
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface whitespace-pre-line leading-relaxed">
              {message.text}
            </p>
            {message.isStarred && (
              <div className="mt-2 flex items-center gap-1 text-amber-500 font-label-sm text-xs">
                <span className="material-symbols-outlined text-[14px]">star</span>
                <span>Starred message</span>
              </div>
            )}
          </div>
        </div>

        {/* Read / Delivered Status Details */}
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-9 h-9 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                done_all
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-body-md font-semibold text-on-surface">Read</h4>
                <span className="font-code-sm text-code-sm text-on-surface-variant">{formattedTime}</span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Read by conversation participants
              </p>
            </div>
          </div>

          <div className="border-t border-surface-container" />

          <div className="flex items-start gap-4">
            <div className="w-9 h-9 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[20px]">
                done
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-body-md font-semibold text-on-surface">Delivered</h4>
                <span className="font-code-sm text-code-sm text-on-surface-variant">{formattedTime}</span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {formattedDate} · Synapse Supabase Cloud
              </p>
            </div>
          </div>

          {/* Metadata pill */}
          <div className="pt-2">
            <div className="p-3 rounded-2xl bg-surface-container-low text-xs text-on-surface-variant font-code-sm space-y-1">
              <div className="flex justify-between">
                <span>Message ID:</span>
                <span className="truncate max-w-[240px] text-on-surface">{message.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Sender Role:</span>
                <span className="text-on-surface">{message.role || 'Member'}</span>
              </div>
              {message.isPinned && (
                <div className="flex justify-between text-primary font-medium">
                  <span>Status:</span>
                  <span>📌 Pinned in Chat</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-surface-container-low/60 border-t border-surface-container flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-label-md transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

