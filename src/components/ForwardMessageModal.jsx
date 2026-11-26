import { useState } from 'react';

/**
 * WhatsApp-style Forward Message Modal
 * Forwards a message to any squad, group, or direct contact chat.
 */
export default function ForwardMessageModal({ message, allChats = {}, currentChatId, onForward, onClose }) {
  const [selectedChatIds, setSelectedChatIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isForwarding, setIsForwarding] = useState(false);

  if (!message) return null;

  // Filter out the current chat and filter by search query
  const eligibleChats = Object.values(allChats).filter((c) => {
    if (!c || c.id === currentChatId) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (c.title && c.title.toLowerCase().includes(q)) ||
      (c.description && c.description.toLowerCase().includes(q))
    );
  });

  const toggleSelect = (chatId) => {
    setSelectedChatIds((prev) => 
      prev.includes(chatId) ? prev.filter((id) => id !== chatId) : [...prev, chatId]
    );
  };

  const handleConfirmForward = async () => {
    if (selectedChatIds.length === 0 || isForwarding) return;
    setIsForwarding(true);
    try {
      await onForward(selectedChatIds, message);
      onClose();
    } catch (err) {
      console.error('Forward failed:', err);
    } finally {
      setIsForwarding(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md bg-surface-container-lowest border border-surface-container-high/70 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-container flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">forward</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">Forward message to</h3>
              <p className="font-body-xs text-body-xs text-on-surface-variant">
                Select chats to forward this message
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

        {/* Message preview snippet */}
        <div className="px-6 py-3 bg-surface-container-low/50 border-b border-surface-container flex-shrink-0">
          <div className="p-2.5 rounded-xl bg-surface-container-lowest border border-surface-container/60 text-xs text-on-surface-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-primary flex-shrink-0">reply</span>
            <span className="font-medium text-on-surface truncate max-w-[100px] flex-shrink-0">{message.sender}:</span>
            <span className="truncate italic flex-1">"{message.text}"</span>
          </div>
        </div>

        {/* Search Input */}
        <div className="p-4 border-b border-surface-container flex-shrink-0">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats, contacts, squads..."
              className="w-full bg-surface-container-low border border-surface-container rounded-xl pl-9 pr-4 py-2 text-body-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            />
          </div>
        </div>

        {/* Chats List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1 min-h-[220px]">
          {eligibleChats.length === 0 ? (
            <div className="text-center py-10 text-on-surface-variant">
              <span className="material-symbols-outlined text-[32px] opacity-40 mb-1">chat_bubble_outline</span>
              <p className="text-body-sm">No chats found to forward</p>
            </div>
          ) : (
            eligibleChats.map((chat) => {
              const isSelected = selectedChatIds.includes(chat.id);
              const isDirect = chat.type === 'direct';

              return (
                <div
                  key={chat.id}
                  onClick={() => toggleSelect(chat.id)}
                  className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all border ${
                    isSelected 
                      ? 'bg-primary/10 border-primary/40 text-on-surface shadow-xs' 
                      : 'hover:bg-surface-container-low border-transparent text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-xs flex-shrink-0 ${
                      isDirect 
                        ? 'bg-primary/15 text-primary' 
                        : 'bg-surface-container-highest text-on-surface'
                    }`}>
                      {chat.avatarUrl ? (
                        <img src={chat.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <span>{chat.avatar || (chat.title || 'SQ').slice(0, 2).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-headline-sm text-body-md font-medium truncate text-on-surface">
                          {chat.title}
                        </span>
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-code-sm bg-surface-container text-on-surface-variant">
                          {isDirect ? 'Direct' : 'Squad'}
                        </span>
                      </div>
                      <p className="font-body-xs text-body-xs text-on-surface-variant truncate">
                        {chat.description || (isDirect ? 'Personal conversation' : `${chat.humans?.length || 1} members`)}
                      </p>
                    </div>
                  </div>

                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${
                    isSelected 
                      ? 'bg-primary border-primary text-on-primary' 
                      : 'border-surface-container-high bg-surface-container-low text-transparent'
                  }`}>
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-surface-container-low/60 border-t border-surface-container flex items-center justify-between flex-shrink-0">
          <span className="text-body-xs text-on-surface-variant font-medium">
            {selectedChatIds.length} {selectedChatIds.length === 1 ? 'chat' : 'chats'} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              disabled={isForwarding}
              className="px-4 py-2 rounded-xl text-on-surface hover:bg-surface-container-high font-label-md text-label-md transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmForward}
              disabled={selectedChatIds.length === 0 || isForwarding}
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">forward</span>
              <span>{isForwarding ? 'Forwarding...' : 'Forward'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

