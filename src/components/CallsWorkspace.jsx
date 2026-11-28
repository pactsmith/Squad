import { useState, useEffect } from 'react';
import { useChatStore } from '../data/chatStore';
import { authStore } from '../data/authStore';
import { apiService } from '../data/apiService';

export default function CallsWorkspace({ onNavigateChat }) {
  const store = useChatStore();
  const currentUser = authStore.getCurrentUser() || store.getActiveUser() || {};
  const globalCalls = store.getAllCalls();
  const [leftTab, setLeftTab] = useState('calls'); // 'calls' | 'contacts'
  const [callFilter, setCallFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const triggerCallToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const notifyCallsNotConnected = () => {
    triggerCallToast('Voice & video calling are not connected yet (WebRTC service pending).');
  };

  useEffect(() => {
    let isMounted = true;
    setIsLoadingContacts(true);
    apiService.auth.searchProfiles('')
      .then(({ data }) => {
        if (!isMounted) return;
        setIsLoadingContacts(false);
        const currentUid = currentUser?.id || currentUser?.dbId;
        const filtered = (data || []).filter(Boolean).filter(u => u?.id && u.id !== currentUid && u.id !== currentUser?.dbId);
        setDirectoryUsers(filtered);
      })
      .catch(() => {
        if (isMounted) setIsLoadingContacts(false);
      });
    return () => { isMounted = false; };
  }, [currentUser?.id, currentUser?.dbId]);

  const q = searchQuery.trim().toLowerCase();

  const filteredCalls = (globalCalls || [])
    .filter(Boolean)
    .filter((call) => {
      if (callFilter === 'missed' && call.status !== 'missed') return false;
      if (callFilter === 'incoming' && call.direction !== 'incoming') return false;
      if (callFilter === 'outgoing' && call.direction !== 'outgoing') return false;
      if (q && !(call.contactName || '').toLowerCase().includes(q)) return false;
      return true;
    });

  const filteredContacts = directoryUsers.filter((u) => {
    if (!q) return true;
    return (
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.username || '').toLowerCase().includes(q) ||
      (u.role_title || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-full w-full bg-[var(--lp-bg)] overflow-hidden">
      <div className="flex flex-col xl:flex-row w-full h-full p-3 sm:p-4 gap-3 bg-[var(--lp-bg)] overflow-y-auto xl:overflow-hidden">
        {/* LEFT PANEL: Calls & Contacts Hub */}
        <div className="w-full xl:w-[330px] 2xl:w-[360px] flex-shrink-0 flex flex-col gap-3 h-auto xl:h-full overflow-hidden">
          {/* Top Switcher & Action Header */}
          <div className="bg-[var(--lp-raised)] border border-[var(--lp-line-2)] p-4 rounded-2xl flex flex-col gap-3 flex-shrink-0 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-1 bg-[var(--lp-sunken)] border border-[var(--lp-line)] rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setLeftTab('calls')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                    leftTab === 'calls'
                      ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                      : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">call</span>
                  <span>Calls</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('contacts')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                    leftTab === 'contacts'
                      ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                      : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">contacts</span>
                  <span>Contacts</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={notifyCallsNotConnected}
                  className="w-8 h-8 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                  title="Group calling is not connected yet"
                >
                  <span className="material-symbols-outlined text-[17px]">group_add</span>
                </button>
                <button
                  type="button"
                  onClick={notifyCallsNotConnected}
                  className="w-8 h-8 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                  title="Calling is not connected yet"
                >
                  <span className="material-symbols-outlined text-[17px]">add_call</span>
                </button>
              </div>
            </div>

            {/* Action Bar */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={notifyCallsNotConnected}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)]/60 text-xs font-medium cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                title="Call links are not connected yet"
              >
                <span className="material-symbols-outlined text-[15px]">link</span>
                <span className="whitespace-nowrap">Create Link</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('contacts')}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-ink)] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
              >
                <span className="material-symbols-outlined text-[15px] text-[var(--lp-agent)]">group</span>
                <span className="whitespace-nowrap">Team Directory</span>
              </button>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--lp-muted)] text-[16px]">
                search
              </span>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-[var(--lp-sunken)] border border-[var(--lp-line)] rounded-xl text-xs text-[var(--lp-ink)] placeholder:text-[var(--lp-muted)] focus:outline-none focus:border-[var(--lp-agent)] transition-colors duration-150"
                placeholder={leftTab === 'contacts' ? 'Search team directory…' : 'Search call logs…'}
                type="text"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)] hover:text-[var(--lp-ink)] cursor-pointer"
                  title="Clear search"
                >
                  <span className="material-symbols-outlined text-[15px]">close</span>
                </button>
              )}
            </div>

            {/* Quick Filters */}
            {leftTab === 'calls' && (
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-xs">
                {['all', 'missed', 'incoming', 'outgoing'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCallFilter(f)}
                    className={`px-3 py-1 rounded-xl whitespace-nowrap capitalize transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 text-[11px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                      callFilter === f
                        ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                        : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] hover:text-[var(--lp-ink)]'
                    }`}
                  >
                    <span>{f}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Left Panel Scrollable Content */}
          <div className="bg-[var(--lp-raised)] border border-[var(--lp-line)] p-4 rounded-2xl flex flex-col gap-3 flex-1 overflow-y-auto shadow-xs">
            {leftTab === 'calls' ? (
              <div className="flex flex-col gap-3 flex-1">
                <div className="flex flex-col gap-2 flex-1">
                  <span className="text-xs text-[var(--lp-muted)] px-1 font-semibold">
                    Recent Calls Log
                  </span>

                  {filteredCalls.length > 0 ? (
                    <div className="divide-y divide-[var(--lp-line)]">
                      {filteredCalls.map((call) => {
                        const isMissed = call.status === 'missed';
                        return (
                          <div key={call.id} className="py-2.5 px-2 rounded-xl hover:bg-[var(--lp-raised-2)] transition-colors duration-150 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-headline-sm text-xs font-bold ${
                                isMissed ? 'bg-[var(--lp-danger-soft)] text-[var(--lp-danger)] border border-[var(--lp-danger)]/30' : 'bg-[var(--lp-agent-soft)] text-[var(--lp-agent)] border border-[var(--lp-agent)]/30'
                              }`}>
                                {call.contactAvatar || 'U'}
                              </div>
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs text-[var(--lp-ink)] font-semibold truncate max-w-[150px]">
                                    {call.contactName}
                                  </span>
                                  {isMissed && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[var(--lp-danger-soft)] text-[var(--lp-danger)] border border-[var(--lp-danger)]/30 text-[10px] font-semibold">
                                      Missed
                                    </span>
                                  )}
                                </div>
                                <div className={`flex items-center gap-1 text-[11px] ${
                                  isMissed ? 'text-[var(--lp-danger)]' : 'text-[var(--lp-muted)]'
                                }`}>
                                  <span className="material-symbols-outlined text-[14px]">
                                    {isMissed ? 'call_missed' : (call.type === 'video' ? 'videocam' : 'call_made')}
                                  </span>
                                  <span className="capitalize">{call.direction}</span>
                                  <span className="border-l border-[var(--lp-line)] pl-1.5">{call.duration || 'Call'}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end text-[11px]">
                              <span className="text-[var(--lp-muted)]">{call.time}</span>
                              <button
                                type="button"
                                onClick={notifyCallsNotConnected}
                                className="mt-1 w-7 h-7 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] flex items-center justify-center text-[var(--lp-muted)] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                                title="Calling not connected yet"
                              >
                                <span className="material-symbols-outlined text-[15px]">call</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 rounded-2xl bg-[var(--lp-sunken)] text-center border border-dashed border-[var(--lp-line-2)] space-y-2 flex-1 flex flex-col items-center justify-center">
                      <span className="material-symbols-outlined text-[24px] text-[var(--lp-muted)]">phone_disabled</span>
                      <p className="text-xs text-[var(--lp-ink)] font-semibold">
                        {q ? 'No matching call logs' : 'No call history yet'}
                      </p>
                      <p className="text-[11px] text-[var(--lp-muted)]">
                        {q
                          ? `No call entries matched "${searchQuery}".`
                          : 'Voice & video calling are not connected yet.'}
                      </p>
                      {!q && (
                        <button
                          type="button"
                          onClick={() => setLeftTab('contacts')}
                          className="mt-1 text-xs text-[var(--lp-agent)] font-semibold hover:underline cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] rounded"
                        >
                          Open Team Directory
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* CONTACTS TAB VIEW (LIVE SUPABASE PEOPLE DIRECTORY) */
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs text-[var(--lp-muted)] font-semibold">
                      People Directory
                    </span>
                    <span className="font-code-sm text-[11px] text-[var(--lp-muted)] font-medium">
                      {filteredContacts.length} Registered
                    </span>
                  </div>

                  {isLoadingContacts ? (
                    <div className="py-6 text-center text-xs text-[var(--lp-muted)] flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[16px] animate-spin motion-reduce:animate-none">progress_activity</span>
                      <span>Loading team directory…</span>
                    </div>
                  ) : filteredContacts.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-[var(--lp-sunken)] text-center border border-dashed border-[var(--lp-line-2)] space-y-1.5">
                      <span className="material-symbols-outlined text-[22px] text-[var(--lp-muted)]">group_off</span>
                      <p className="text-xs font-semibold text-[var(--lp-ink)]">
                        {q ? 'No matching team members found' : 'No other team members yet'}
                      </p>
                      <p className="text-[11px] text-[var(--lp-muted)]">
                        {q ? 'Try a different name or username.' : 'Registered accounts will appear here automatically.'}
                      </p>
                      {q && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="text-xs text-[var(--lp-agent)] font-semibold hover:underline cursor-pointer"
                        >
                          Clear search
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--lp-line)]">
                      {filteredContacts.filter(Boolean).map((p) => (
                        <div key={p.id} className="py-2.5 px-2 rounded-xl hover:bg-[var(--lp-raised-2)] flex items-center justify-between transition-colors duration-150">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-[var(--lp-agent-soft)] border border-[var(--lp-agent)]/30 text-[var(--lp-agent)] flex items-center justify-center text-xs font-bold flex-shrink-0">
                              {p.avatar_initials || (p.full_name || 'U').slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs text-[var(--lp-ink)] font-semibold truncate">{p.full_name}</span>
                              <span className="text-[11px] font-code-sm text-[var(--lp-muted)] truncate">
                                @{p.username || 'user'}{p.role_title ? ` (${p.role_title})` : ''}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                const directChat = await store.getOrCreateDirectChat(currentUser, p);
                                if (directChat?.id && onNavigateChat) {
                                  onNavigateChat(directChat.id);
                                }
                              }}
                              className="w-7 h-7 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-agent)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                              title={`Chat with ${p.full_name}`}
                            >
                              <span className="material-symbols-outlined text-[15px]">chat</span>
                            </button>
                            <button
                              type="button"
                              onClick={notifyCallsNotConnected}
                              className="w-7 h-7 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] flex items-center justify-center text-[var(--lp-muted)]/40 cursor-not-allowed"
                              title="Voice calling not connected yet"
                            >
                              <span className="material-symbols-outlined text-[15px]">call</span>
                            </button>
                            <button
                              type="button"
                              onClick={notifyCallsNotConnected}
                              className="w-7 h-7 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] flex items-center justify-center text-[var(--lp-muted)]/40 cursor-not-allowed"
                              title="Video calling not connected yet"
                            >
                              <span className="material-symbols-outlined text-[15px]">videocam</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CENTER PANEL: Honest Not-Connected Stage */}
        <div className="flex-1 flex flex-col gap-3 min-w-0 h-full overflow-hidden">
          <div className="flex-1 bg-[var(--lp-raised)] border border-[var(--lp-line)] rounded-2xl flex flex-col items-center justify-center p-8 text-center min-h-[460px] shadow-xs">
            <div className="lp-rv-card border rounded-2xl p-8 max-w-lg w-full flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--lp-agent-soft)] border border-[var(--lp-agent)]/30 text-[var(--lp-agent)] flex items-center justify-center shadow-sm mb-4">
                <span className="material-symbols-outlined text-[30px]">call</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 text-[var(--lp-warn)] font-code-sm text-[11px] font-semibold mb-3">
                Pending Service
              </span>
              <h1 className="font-[family-name:var(--lp-font-display)] text-2xl font-bold text-[var(--lp-ink)] tracking-tight">
                Voice &amp; Video Calling Not Connected Yet
              </h1>
              <p className="font-body-sm text-xs text-[var(--lp-muted)] max-w-md mt-2 leading-relaxed">
                WebRTC signaling and media streaming are not connected yet. Browse teammates in Contacts to start a real-time chat.
              </p>
              <div className="flex items-center gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setLeftTab('contacts')}
                  className="px-5 py-2.5 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                >
                  <span className="material-symbols-outlined text-[16px]">contacts</span>
                  <span className="whitespace-nowrap">Browse Team Contacts</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Call Intelligence (Honest Not Connected State) */}
        <div className="w-full xl:w-[320px] 2xl:w-[350px] flex-shrink-0 flex flex-col gap-3 h-auto xl:h-full overflow-hidden">
          <div className="bg-[var(--lp-raised)] border border-[var(--lp-line-2)] p-4 rounded-2xl flex flex-col gap-2.5 flex-shrink-0 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-[family-name:var(--lp-font-display)] text-[var(--lp-ink)] font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--lp-agent)] text-[18px]">summarize</span>
                <span>Call Intelligence</span>
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 text-[var(--lp-warn)] font-code-sm text-[10px] font-semibold">
                Not Connected
              </span>
            </div>
            <p className="text-xs text-[var(--lp-muted)] leading-relaxed">
              Call transcription, decision extraction, and automated follow-up tasks are not connected yet.
            </p>
          </div>

          <div className="bg-[var(--lp-raised)] border border-[var(--lp-line)] p-4 rounded-2xl flex flex-col gap-3 flex-1 overflow-y-auto justify-center text-center shadow-xs">
            <div className="p-6 rounded-2xl bg-[var(--lp-sunken)] border border-dashed border-[var(--lp-line-2)] space-y-2">
              <span className="material-symbols-outlined text-[24px] text-[var(--lp-muted)]">cloud_off</span>
              <p className="text-xs text-[var(--lp-ink)] font-semibold">
                No call summaries available
              </p>
              <p className="text-[11px] text-[var(--lp-muted)]">
                Requires WebRTC calling and AI summarization backend services.
              </p>
            </div>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[var(--lp-agent)] text-[var(--lp-on-agent)] px-4 py-2 rounded-xl shadow-md text-xs font-semibold flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">info</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
