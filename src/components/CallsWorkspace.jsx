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
      <div className="flex flex-col xl:flex-row w-full h-full p-space-sm sm:p-space-md gap-gutter-md bg-surface overflow-y-auto xl:overflow-hidden">
        {/* LEFT PANEL: Calls & Contacts Hub */}
        <div className="w-full xl:w-[340px] 2xl:w-[380px] flex-shrink-0 flex flex-col gap-space-md h-auto xl:h-full overflow-hidden">
          {/* Top Switcher & Action Header */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-sm flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="inline-flex p-1 bg-surface-container rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setLeftTab('calls')}
                  className={`px-3 py-1.5 rounded-lg text-label-md font-label-md transition-all flex items-center gap-1.5 ${
                    leftTab === 'calls'
                      ? 'glass-icon-btn-active font-semibold shadow-xs'
                      : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]">call</span>
                  <span>Calls</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('contacts')}
                  className={`px-3 py-1.5 rounded-lg text-label-md font-label-md transition-all flex items-center gap-1.5 ${
                    leftTab === 'contacts'
                      ? 'glass-icon-btn-active font-semibold shadow-xs'
                      : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]">contacts</span>
                  <span>Contacts</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={notifyCallsNotConnected}
                  className="w-8 h-8 rounded-xl glass-icon-btn flex items-center justify-center text-on-surface-variant/60"
                  title="Group calling is not connected yet"
                >
                  <span className="material-symbols-outlined text-[19px]">group_add</span>
                </button>
                <button
                  type="button"
                  onClick={notifyCallsNotConnected}
                  className="w-8 h-8 rounded-xl glass-icon-btn flex items-center justify-center text-on-surface-variant/60"
                  title="Calling is not connected yet"
                >
                  <span className="material-symbols-outlined text-[19px]">add_call</span>
                </button>
              </div>
            </div>

            {/* Action Bar */}
            <div className="grid grid-cols-2 gap-space-xs pt-space-xs">
              <button
                type="button"
                onClick={notifyCallsNotConnected}
                className="flex items-center justify-center gap-1.5 py-1.5 px-space-sm rounded-xl bg-surface-container text-on-surface-variant/60 text-label-sm font-label-sm cursor-not-allowed"
                title="Call links are not connected yet"
              >
                <span className="material-symbols-outlined text-[16px]">link</span>
                <span>Create Link</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('contacts')}
                className="flex items-center justify-center gap-1.5 py-1.5 px-space-sm rounded-xl glass-icon-btn text-on-surface-variant hover:text-primary text-label-sm font-label-sm"
              >
                <span className="material-symbols-outlined text-[16px] text-primary">group</span>
                <span>Team Directory</span>
              </button>
            </div>

            {/* Search Bar */}
            <div className="relative mt-space-xs">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                search
              </span>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-surface-container-low rounded-lg text-body-sm font-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-all"
                placeholder={leftTab === 'contacts' ? 'Search team directory...' : 'Search call logs...'}
                type="text"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface"
                  title="Clear search"
                >
                  <span className="material-symbols-outlined text-[15px]">close</span>
                </button>
              )}
            </div>

            {/* Quick Filters */}
            {leftTab === 'calls' && (
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1 no-scrollbar text-label-sm font-label-sm">
                {['all', 'missed', 'incoming', 'outgoing'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCallFilter(f)}
                    className={`px-3 py-1 rounded-full whitespace-nowrap capitalize transition-all flex items-center gap-1.5 ${
                      callFilter === f
                        ? 'glass-icon-btn-active font-medium shadow-xs'
                        : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span>{f}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Left Panel Scrollable Content */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-md flex-1 overflow-y-auto">
            {leftTab === 'calls' ? (
              <div className="flex flex-col gap-space-md">
                <div className="flex flex-col gap-space-xs">
                  <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline px-1 font-semibold">
                    Recent Calls Log
                  </span>

                  {filteredCalls.length > 0 ? (
                    filteredCalls.map((call) => {
                      const isMissed = call.status === 'missed';
                      return (
                        <div key={call.id} className="p-space-sm rounded-xl hover:bg-surface-container-low transition-colors flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-10 h-10 rounded-full glass-icon-avatar flex items-center justify-center font-headline-sm text-headline-sm font-bold ${
                              isMissed ? 'bg-error-container text-on-error-container' : 'glass-icon-btn-active text-white'
                            }`}>
                              {call.contactAvatar || 'U'}
                            </div>
                            <div className="flex flex-col">
                              <div className="flex items-center gap-1.5">
                                <span className="text-body-md font-body-md text-on-surface font-medium truncate max-w-[150px]">
                                  {call.contactName}
                                </span>
                                {isMissed && (
                                  <span className="px-1.5 py-0.5 rounded bg-error-container text-error text-[10px] font-label-sm font-semibold">
                                    Missed
                                  </span>
                                )}
                              </div>
                              <div className={`flex items-center gap-1 text-label-sm font-label-sm ${
                                isMissed ? 'text-error' : 'text-on-surface-variant'
                              }`}>
                                <span className="material-symbols-outlined text-[15px]">
                                  {isMissed ? 'call_missed' : (call.type === 'video' ? 'videocam' : 'call_made')}
                                </span>
                                <span className="capitalize">{call.direction} · {call.duration || 'Call'}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end text-label-sm font-label-sm">
                            <span className="text-outline">{call.time}</span>
                            <button
                              type="button"
                              onClick={notifyCallsNotConnected}
                              className="mt-1 w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant/60"
                              title="Calling not connected yet"
                            >
                              <span className="material-symbols-outlined text-[16px]">call</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-space-md rounded-lg bg-surface-container-low text-center border border-dashed border-surface-container-high space-y-1.5">
                      <span className="material-symbols-outlined text-[24px] text-outline">phone_disabled</span>
                      <p className="text-body-sm font-body-sm text-on-surface-variant font-medium">
                        {q ? 'No matching call logs' : 'No call history yet'}
                      </p>
                      <p className="text-label-sm font-label-sm text-outline">
                        {q
                          ? `No call entries matched "${searchQuery}".`
                          : 'Voice & video calling are not connected yet.'}
                      </p>
                      {!q && (
                        <button
                          type="button"
                          onClick={() => setLeftTab('contacts')}
                          className="mt-1 text-xs text-primary font-semibold hover:underline"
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
              <div className="flex flex-col gap-space-md">
                <div className="flex flex-col gap-space-xs">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline font-semibold">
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
                    <div className="p-4 rounded-xl bg-surface-container-low text-center border border-dashed border-surface-container-high space-y-1.5">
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
                      <div key={p.id} className="p-space-sm rounded-xl hover:bg-surface-container-low flex items-center justify-between transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full glass-icon-avatar bg-primary text-white flex items-center justify-center font-label-md font-semibold flex-shrink-0">
                            {p.avatar_initials || (p.full_name || 'U').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-body-md font-body-md text-on-surface font-medium truncate">{p.full_name}</span>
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
                            <span className="material-symbols-outlined text-[16px]">chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={notifyCallsNotConnected}
                            className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant/50 cursor-not-allowed"
                            title="Voice calling not connected yet"
                          >
                            <span className="material-symbols-outlined text-[16px]">call</span>
                          </button>
                          <button
                            type="button"
                            onClick={notifyCallsNotConnected}
                            className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant/50 cursor-not-allowed"
                            title="Video calling not connected yet"
                          >
                            <span className="material-symbols-outlined text-[16px]">videocam</span>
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
        <div className="flex-1 flex flex-col gap-space-md min-w-0 h-full overflow-hidden">
          <div className="flex-1 bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col items-center justify-center p-space-xl text-center min-h-[460px]">
            <div className="w-16 h-16 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-md mb-space-md">
              <span className="material-symbols-outlined text-[36px]">call</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-[11px] font-semibold mb-2">
              Not Connected Yet
            </span>
            <h2 className="font-headline-md text-headline-md font-semibold text-on-surface">
              Voice &amp; Video Calling Not Connected Yet
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md mt-1">
              WebRTC signaling and media streaming are not implemented yet. You can still browse registered teammates in Contacts and start a real-time text chat.
            </p>
            <div className="flex items-center gap-3 mt-space-lg">
              <button
                type="button"
                onClick={() => setLeftTab('contacts')}
                className="px-5 py-2.5 rounded-xl glass-icon-btn-active text-white font-label-md font-semibold flex items-center gap-2 shadow-sm transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">contacts</span>
                <span>Browse Team Contacts</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Call Intelligence (Honest Not Connected State) */}
        <div className="w-full xl:w-[320px] 2xl:w-[360px] flex-shrink-0 flex flex-col gap-space-md h-auto xl:h-full overflow-hidden">
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-sm flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">summarize</span>
                <h3 className="text-headline-sm font-headline-sm text-on-surface font-semibold">
                  Call Intelligence
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-code-sm text-[11px] font-medium">
                Not Connected
              </span>
            </div>
            <p className="text-body-sm font-body-sm text-on-surface-variant">
              Call transcription, decision extraction, and automated follow-up tasks are not connected yet.
            </p>
          </div>

          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-md flex-1 overflow-y-auto justify-center text-center">
            <div className="p-space-md rounded-lg bg-surface-container-low border border-dashed border-surface-container-high space-y-2">
              <span className="material-symbols-outlined text-[24px] text-outline">cloud_off</span>
              <p className="text-body-sm font-body-sm text-on-surface-variant font-medium">
                No call summaries available
              </p>
              <p className="text-label-sm font-label-sm text-outline">
                Requires WebRTC calling and AI summarization backend services.
              </p>
            </div>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-on-surface text-surface px-4 py-2 rounded-full shadow-lg text-label-md font-label-md flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">info</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
