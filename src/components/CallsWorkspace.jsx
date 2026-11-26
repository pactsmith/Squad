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
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden">
      <div className="flex flex-col xl:flex-row w-full h-full p-3 sm:p-4 gap-3 bg-surface overflow-y-auto xl:overflow-hidden">
        {/* LEFT PANEL: Calls & Contacts Hub */}
        <div className="w-full xl:w-[330px] 2xl:w-[360px] flex-shrink-0 flex flex-col gap-3 h-auto xl:h-full overflow-hidden">
          {/* Top Switcher & Action Header */}
          <div className="plum-pod p-4 rounded-3xl flex flex-col gap-3 flex-shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-1 bg-black/25 border border-white/[0.06] rounded-full gap-1">
                <button
                  type="button"
                  onClick={() => setLeftTab('calls')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    leftTab === 'calls'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">call</span>
                  <span>Calls</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('contacts')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    leftTab === 'contacts'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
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
                  className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant"
                  title="Group calling is not connected yet"
                >
                  <span className="material-symbols-outlined text-[17px]">group_add</span>
                </button>
                <button
                  type="button"
                  onClick={notifyCallsNotConnected}
                  className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant"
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
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-white/[0.06] border border-white/[0.08] text-on-surface-variant/70 text-xs font-medium cursor-not-allowed"
                title="Call links are not connected yet"
              >
                <span className="material-symbols-outlined text-[15px]">link</span>
                <span>Create Link</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('contacts')}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-full glass-icon-btn text-on-surface text-xs font-medium"
              >
                <span className="material-symbols-outlined text-[15px] text-primary">group</span>
                <span>Team Directory</span>
              </button>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[16px]">
                search
              </span>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-black/25 border border-white/[0.08] rounded-full text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary/40 transition-all"
                placeholder={leftTab === 'contacts' ? 'Search team directory...' : 'Search call logs...'}
                type="text"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface"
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
                    className={`px-3 py-1 rounded-full whitespace-nowrap capitalize transition-all text-[11px] font-semibold ${
                      callFilter === f
                        ? 'bg-primary text-on-primary shadow-xs'
                        : 'bg-white/[0.06] text-on-surface-variant border border-white/[0.06] hover:bg-white/[0.12] hover:text-on-surface'
                    }`}
                  >
                    <span>{f}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Left Panel Scrollable Content */}
          <div className="plum-pod p-4 rounded-3xl flex flex-col gap-3 flex-1 overflow-y-auto">
            {leftTab === 'calls' ? (
              <div className="flex flex-col gap-3 flex-1">
                <div className="flex flex-col gap-2 flex-1">
                  <span className="text-[11px] uppercase tracking-wider text-outline px-1 font-bold">
                    Recent Calls Log
                  </span>

                  {filteredCalls.length > 0 ? (
                    filteredCalls.map((call) => {
                      const isMissed = call.status === 'missed';
                      return (
                        <div key={call.id} className="p-2.5 rounded-2xl hover:bg-white/[0.05] transition-colors flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-headline-sm text-xs font-bold ${
                              isMissed ? 'bg-error-container text-on-error-container' : 'bg-primary text-on-primary'
                            }`}>
                              {call.contactAvatar || 'U'}
                            </div>
                            <div className="flex flex-col">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-on-surface font-semibold truncate max-w-[150px]">
                                  {call.contactName}
                                </span>
                                {isMissed && (
                                  <span className="px-1.5 py-0.5 rounded-full bg-error-container text-error text-[10px] font-semibold">
                                    Missed
                                  </span>
                                )}
                              </div>
                              <div className={`flex items-center gap-1 text-[11px] ${
                                isMissed ? 'text-error' : 'text-on-surface-variant'
                              }`}>
                                <span className="material-symbols-outlined text-[14px]">
                                  {isMissed ? 'call_missed' : (call.type === 'video' ? 'videocam' : 'call_made')}
                                </span>
                                <span className="capitalize">{call.direction} · {call.duration || 'Call'}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end text-[11px]">
                            <span className="text-outline">{call.time}</span>
                            <button
                              type="button"
                              onClick={notifyCallsNotConnected}
                              className="mt-1 w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant"
                              title="Calling not connected yet"
                            >
                              <span className="material-symbols-outlined text-[15px]">call</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-6 rounded-2xl bg-black/15 text-center border border-dashed border-white/15 space-y-2 flex-1 flex flex-col items-center justify-center">
                      <span className="material-symbols-outlined text-[24px] text-outline">phone_disabled</span>
                      <p className="text-xs text-on-surface font-semibold">
                        {q ? 'No matching call logs' : 'No call history yet'}
                      </p>
                      <p className="text-[11px] text-on-surface-variant">
                        {q
                          ? `No call entries matched "${searchQuery}".`
                          : 'Voice & video calling are not connected yet.'}
                      </p>
                      {!q && (
                        <button
                          type="button"
                          onClick={() => setLeftTab('contacts')}
                          className="mt-1 text-xs text-secondary font-semibold hover:underline"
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
                    <span className="text-[11px] uppercase tracking-wider text-outline font-bold">
                      People Directory
                    </span>
                    <span className="font-code-sm text-[10px] text-on-surface-variant font-medium">
                      {filteredContacts.length} Registered
                    </span>
                  </div>

                  {isLoadingContacts ? (
                    <div className="py-6 text-center text-xs text-on-surface-variant flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                      <span>Loading team directory...</span>
                    </div>
                  ) : filteredContacts.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-black/15 text-center border border-dashed border-white/15 space-y-1.5">
                      <span className="material-symbols-outlined text-[22px] text-outline">group_off</span>
                      <p className="text-xs font-semibold text-on-surface">
                        {q ? 'No matching team members found' : 'No other team members yet'}
                      </p>
                      <p className="text-[10px] text-outline">
                        {q ? 'Try a different name or username.' : 'Registered accounts will appear here automatically.'}
                      </p>
                      {q && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="text-xs text-primary font-semibold hover:underline"
                        >
                          Clear search
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredContacts.filter(Boolean).map((p) => (
                      <div key={p.id} className="p-2.5 rounded-2xl hover:bg-white/[0.05] flex items-center justify-between transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center text-xs font-bold flex-shrink-0">
                            {p.avatar_initials || (p.full_name || 'U').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs text-on-surface font-semibold truncate">{p.full_name}</span>
                            <span className="text-[10px] font-code-sm text-on-surface-variant truncate">
                              @{p.username || 'user'}{p.role_title ? ` · ${p.role_title}` : ''}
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
                            className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-primary transition-all"
                            title={`Chat with ${p.full_name}`}
                          >
                            <span className="material-symbols-outlined text-[15px]">chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={notifyCallsNotConnected}
                            className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant/50 cursor-not-allowed"
                            title="Voice calling not connected yet"
                          >
                            <span className="material-symbols-outlined text-[15px]">call</span>
                          </button>
                          <button
                            type="button"
                            onClick={notifyCallsNotConnected}
                            className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant/50 cursor-not-allowed"
                            title="Video calling not connected yet"
                          >
                            <span className="material-symbols-outlined text-[15px]">videocam</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CENTER PANEL: Honest Not-Connected Stage */}
        <div className="flex-1 flex flex-col gap-3 min-w-0 h-full overflow-hidden">
          <div className="flex-1 plum-pod rounded-3xl flex flex-col items-center justify-center p-8 text-center min-h-[460px]">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.08] border border-white/[0.12] text-on-surface flex items-center justify-center shadow-md mb-4">
              <span className="material-symbols-outlined text-[32px]">call</span>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/[0.07] border border-white/[0.08] text-on-surface-variant font-code-sm text-[11px] font-semibold mb-3">
              Not Connected Yet
            </span>
            <h2 className="font-headline-md text-2xl font-bold text-on-surface tracking-tight">
              Voice &amp; Video Calling Not Connected Yet
            </h2>
            <p className="font-body-sm text-xs text-on-surface-variant max-w-md mt-2 leading-relaxed">
              WebRTC signaling and media streaming are not implemented yet. You can still browse registered teammates in Contacts and start a real-time text chat.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setLeftTab('contacts')}
                className="px-5 py-2.5 rounded-full bg-primary hover:bg-white text-on-primary text-xs font-semibold flex items-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">contacts</span>
                <span>Browse Team Contacts</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Call Intelligence (Honest Not Connected State) */}
        <div className="w-full xl:w-[320px] 2xl:w-[350px] flex-shrink-0 flex flex-col gap-3 h-auto xl:h-full overflow-hidden">
          <div className="plum-pod p-4 rounded-3xl flex flex-col gap-2.5 flex-shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-tertiary text-[20px]">summarize</span>
                <h3 className="text-sm font-headline-sm text-on-surface font-bold">
                  Call Intelligence
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.07] border border-white/[0.08] text-on-surface-variant font-code-sm text-[10px] font-medium">
                Not Connected
              </span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Call transcription, decision extraction, and automated follow-up tasks are not connected yet.
            </p>
          </div>

          <div className="plum-pod p-4 rounded-3xl flex flex-col gap-3 flex-1 overflow-y-auto justify-center text-center">
            <div className="p-6 rounded-2xl bg-black/15 border border-dashed border-white/15 space-y-2">
              <span className="material-symbols-outlined text-[24px] text-outline">cloud_off</span>
              <p className="text-xs text-on-surface font-semibold">
                No call summaries available
              </p>
              <p className="text-[11px] text-on-surface-variant">
                Requires WebRTC calling and AI summarization backend services.
              </p>
            </div>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-primary text-on-primary px-4 py-2 rounded-full shadow-lg text-xs font-semibold flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">info</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
