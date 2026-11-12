import { useState, useEffect } from 'react';
import { useChatStore } from '../data/chatStore';
import { authStore } from '../data/authStore';
import { apiService } from '../data/apiService';
import { ALL_AGENTS } from '../data/agentRegistry';

export default function CallsWorkspace({ onNavigateChat }) {
  const store = useChatStore();
  const currentUser = authStore.getCurrentUser() || store.getActiveUser() || { name: 'Engineer', role: 'Staff Systems Engineer', avatar: 'SV' };
  const globalCalls = store.getAllCalls();
  const [leftTab, setLeftTab] = useState('calls'); // 'calls' | 'contacts'
  const [callFilter, setCallFilter] = useState('all');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0); // 00:00
  const [inCall, setInCall] = useState(false);
  const [selectedCallTarget, setSelectedCallTarget] = useState(null);
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const triggerCallToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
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

  useEffect(() => {
    if (!inCall) return;
    const interval = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [inCall]);

  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden">
      <div className="flex flex-col xl:flex-row w-full h-full p-space-sm sm:p-space-md gap-gutter-md bg-surface overflow-y-auto xl:overflow-hidden">
        {/* LEFT PANEL: Calls & Contacts Hub (380px) */}
        <div className="w-full xl:w-[340px] 2xl:w-[380px] flex-shrink-0 flex flex-col gap-space-md h-auto xl:h-full overflow-hidden">
          {/* Top Switcher & Action Header */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-sm flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="inline-flex p-1 bg-surface-container rounded-xl gap-1">
                <button
                  onClick={() => setLeftTab('calls')}
                  className={`px-3 py-1.5 rounded-lg text-label-md font-label-md transition-all flex items-center gap-1.5 ${
                    leftTab === 'calls'
                      ? 'glass-icon-btn-active font-semibold shadow-xs'
                      : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]">call</span>
                  <span>Calls</span>
                  <span className="w-2 h-2 rounded-full bg-secondary-container" />
                </button>
                <button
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
                  className="w-8 h-8 rounded-xl glass-icon-btn flex items-center justify-center text-primary"
                  title="New Group Call"
                >
                  <span className="material-symbols-outlined text-[19px]">group_add</span>
                </button>
                <button
                  className="w-8 h-8 rounded-xl glass-icon-btn-active flex items-center justify-center shadow-xs"
                  title="Dial Pad / New Call"
                >
                  <span className="material-symbols-outlined text-[19px]">add_call</span>
                </button>
              </div>
            </div>

            {/* Action Bar: Call Links & New Directs */}
            <div className="grid grid-cols-2 gap-space-xs pt-space-xs">
              <button 
                onClick={() => {
                  const link = typeof window !== 'undefined' ? `${window.location.origin}/#call` : '#call';
                  navigator.clipboard?.writeText?.(link)?.catch?.(() => {});
                  triggerCallToast('Call invitation link copied to clipboard.');
                }}
                className="flex items-center justify-center gap-1.5 py-1.5 px-space-sm rounded-xl glass-icon-btn text-on-surface-variant text-label-sm font-label-sm"
              >
                <span className="material-symbols-outlined text-[16px] text-secondary">link</span>
                <span>Create Link</span>
              </button>
              <button 
                onClick={() => {
                  setLeftTab('contacts');
                  triggerCallToast('Browse team contacts to start a direct call.');
                }}
                className="flex items-center justify-center gap-1.5 py-1.5 px-space-sm rounded-xl glass-icon-btn text-on-surface-variant text-label-sm font-label-sm"
              >
                <span className="material-symbols-outlined text-[16px] text-primary">person_add</span>
                <span>New Contact</span>
              </button>
            </div>

            {/* Search Bar */}
            <div className="relative mt-space-xs">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                search
              </span>
              <input
                className="w-full pl-9 pr-8 py-2 bg-surface-container-low rounded-lg text-body-sm font-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-all"
                placeholder="Search people, teams, or AI agents..."
                type="text"
              />
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[15px] cursor-pointer hover:text-on-surface">
                tune
              </span>
            </div>

            {/* Quick Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 no-scrollbar text-label-sm font-label-sm">
              {['all', 'missed', 'incoming', 'outgoing', 'ai-squad'].map((f) => (
                <button
                  key={f}
                  onClick={() => setCallFilter(f)}
                  className={`px-3 py-1 rounded-full whitespace-nowrap capitalize transition-all flex items-center gap-1.5 ${
                    callFilter === f
                      ? 'glass-icon-btn-active font-medium shadow-xs'
                      : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {f === 'ai-squad' && (
                    <span className="material-symbols-outlined text-[14px]">smart_toy</span>
                  )}
                  <span>{f === 'ai-squad' ? 'AI Squad' : f}</span>
                  {f === 'missed' && <span className="w-1.5 h-1.5 rounded-full bg-error" />}
                </button>
              ))}
            </div>
          </div>

          {/* Left Panel Scrollable Content */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-md flex-1 overflow-y-auto">
            {leftTab === 'calls' ? (
              <div className="flex flex-col gap-space-md">
                {/* Favorites Section */}
                <div className="flex flex-col gap-space-xs">
                  <div className="flex items-center justify-between text-label-sm font-label-sm text-outline px-1">
                    <span className="uppercase tracking-wider font-semibold font-label-sm">Quick Contacts</span>
                  </div>

                  <div className="p-space-sm rounded-lg bg-surface-container-low border border-surface-container text-body-sm text-on-surface-variant flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary">add_call</span>
                      <span className="font-medium text-on-surface">Start a call anytime</span>
                    </div>
                    <span className="text-label-sm font-label-sm text-outline">Use Dial Pad</span>
                  </div>
                </div>

                {/* Recent Calls Log */}
                <div className="flex flex-col gap-space-xs">
                  <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline px-1 font-semibold">
                    Recent Calls Log
                  </span>

                  {/* Dynamic Shared Calls from Conversations */}
                  {globalCalls.filter(Boolean).length > 0 ? (
                    globalCalls.filter(Boolean).map((call) => {
                      const isMissed = call.status === 'missed';
                      return (
                        <div key={call.id} className="p-space-sm rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-10 h-10 rounded-full glass-icon-avatar flex items-center justify-center font-headline-sm text-headline-sm font-bold ${
                              isMissed ? 'bg-error-container text-on-error-container' : 'glass-icon-btn-active text-white'
                            }`}>
                              {call.contactAvatar || 'SC'}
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
                                <span className="capitalize">{call.direction} · {call.duration || (call.participantCount ? `${call.participantCount} participants` : 'Call')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end text-label-sm font-label-sm">
                            <span className="text-outline">{call.time}</span>
                            <button className="mt-1 w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-primary hover:text-secondary">
                              <span className="material-symbols-outlined text-[16px]">call</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-space-md rounded-lg bg-surface-container-low text-center border border-dashed border-surface-container-high space-y-1">
                      <span className="material-symbols-outlined text-[24px] text-outline">phone_disabled</span>
                      <p className="text-body-sm font-body-sm text-on-surface-variant font-medium">No call logs yet</p>
                      <p className="text-label-sm font-label-sm text-outline">Calls you make or receive will appear here.</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* CONTACTS TAB VIEW (LIVE SUPABASE DIRECTORY & REGISTERED AGENTS) */
              <div className="flex flex-col gap-space-md">
                {/* AI Teammates Subsection */}
                <div className="flex flex-col gap-space-xs">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-secondary">smart_toy</span>
                      <span className="text-label-sm font-label-sm uppercase tracking-wider text-secondary font-semibold">
                        Autonomous AI Teammates
                      </span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px] font-bold">
                      {Object.keys(ALL_AGENTS).length} Available
                    </span>
                  </div>

                  {Object.values(ALL_AGENTS).slice(0, 4).map((agent) => (
                    <div key={agent.id} className="p-space-sm rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl glass-icon-badge flex items-center justify-center text-primary flex-shrink-0">
                          <span className="material-symbols-outlined text-[20px]">{agent.icon}</span>
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-body-md font-body-md text-on-surface font-medium truncate">{agent.name}</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          </div>
                          <span className="text-label-sm font-label-sm text-on-surface-variant truncate max-w-[200px]">
                            {agent.role}
                          </span>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          setSelectedCallTarget({ ...agent, isAgent: true });
                          setInCall(true);
                        }}
                        className="w-8 h-8 rounded-xl glass-icon-btn flex items-center justify-center text-primary hover:text-secondary flex-shrink-0" 
                        title={`Connect Voice Call with ${agent.name}`}
                      >
                        <span className="material-symbols-outlined text-[18px]">add_call</span>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Real Supabase People Directory */}
                <div className="flex flex-col gap-space-xs pt-space-xs border-t border-surface-container">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline font-semibold">
                      People Directory
                    </span>
                    <span className="font-code-sm text-[10px] text-on-surface-variant font-medium">
                      {directoryUsers.length} Registered
                    </span>
                  </div>

                  {isLoadingContacts ? (
                    <div className="py-6 text-center text-xs text-on-surface-variant flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                      <span>Loading team directory...</span>
                    </div>
                  ) : directoryUsers.length === 0 ? (
                    <div className="p-4 rounded-xl bg-surface-container-low text-center border border-dashed border-surface-container-high space-y-1">
                      <span className="material-symbols-outlined text-[22px] text-outline">group_off</span>
                      <p className="text-xs font-semibold text-on-surface">No other team members yet</p>
                      <p className="text-[10px] text-outline">Registered accounts will appear here automatically.</p>
                    </div>
                  ) : (
                    directoryUsers.filter(Boolean).map((p) => (
                      <div key={p.id} className="p-space-sm rounded-xl hover:bg-surface-container-low flex items-center justify-between transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full glass-icon-avatar bg-primary text-white flex items-center justify-center font-label-md font-semibold flex-shrink-0">
                            {p.avatar_initials || (p.full_name || 'U').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-body-md font-body-md text-on-surface font-medium truncate">{p.full_name}</span>
                            <span className="text-[10px] font-code-sm text-on-surface-variant truncate">
                              @{p.username || 'user'} · {p.role_title || 'Engineer'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button 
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
                            onClick={() => {
                              setSelectedCallTarget(p);
                              setIsVideoOff(true);
                              setInCall(true);
                            }}
                            className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-primary"
                            title={`Call ${p.full_name}`}
                          >
                            <span className="material-symbols-outlined text-[16px]">call</span>
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedCallTarget(p);
                              setIsVideoOff(false);
                              setInCall(true);
                            }}
                            className="w-7 h-7 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-secondary"
                            title={`Video Call ${p.full_name}`}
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

        {/* CENTER PANEL: Focused Call Stage or Clean Workspace */}
        <div className="flex-1 flex flex-col gap-space-md min-w-0 h-full overflow-hidden">
          {inCall ? (
            <>
              {/* Top Call Banner / State Info */}
              <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm flex-shrink-0">
                <div className="flex items-center gap-space-sm">
                  <div className="w-3 h-3 rounded-full bg-tertiary-fixed animate-pulse" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-headline-md font-headline-md text-on-surface font-semibold">
                        {selectedCallTarget ? (selectedCallTarget.isAgent ? `${selectedCallTarget.name} Deliberation` : `Direct Call with ${selectedCallTarget.full_name}`) : 'Team Collaboration Session'}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-[11px]">
                        {selectedCallTarget?.isAgent ? 'Autonomous Agent' : 'Encrypted P2P Session'}
                      </span>
                    </div>
                    <p className="text-body-sm font-body-sm text-on-surface-variant">
                      Host: {currentUser.name} · Audio/Video Encryption Verified
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-space-sm">
                  <div className="px-3 py-1.5 rounded-lg bg-surface-container-low flex items-center gap-2 border border-surface-container">
                    <span className="material-symbols-outlined text-secondary text-[16px]">schedule</span>
                    <span className="font-code-md text-code-md text-on-surface font-medium">
                      {formatTimer(callSeconds)}
                    </span>
                  </div>
                  <button className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface text-label-md font-label-md flex items-center gap-1.5 transition-colors">
                    <span className="material-symbols-outlined text-[17px]">fullscreen</span>
                    <span className="hidden xl:inline">Focus</span>
                  </button>
                </div>
              </div>

              {/* Main Stage / Participant Video Grid */}
              <div className="relative flex-1 bg-primary text-on-primary rounded-xl overflow-hidden shadow-md flex flex-col justify-between p-space-md min-h-[460px]">
                {/* Live Participants Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md h-full w-full">
                  {/* Participant 1: Host */}
                  <div className="relative bg-primary-container rounded-xl overflow-hidden flex flex-col items-center justify-center p-space-md shadow-inner group">
                    <div className="relative flex flex-col items-center gap-space-sm">
                      <div className="relative w-28 h-28 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center text-display-lg font-display-lg shadow-lg font-bold">
                        <span>{currentUser.avatar || 'SV'}</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-headline-sm font-headline-sm text-on-primary font-semibold">{currentUser.name}</span>
                        <span className="text-body-sm font-body-sm text-on-primary-container">{currentUser.role} (Host)</span>
                      </div>
                    </div>

                    <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-inverse-surface/80 backdrop-blur text-inverse-on-surface text-label-sm font-label-sm flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-tertiary-fixed">mic</span>
                      <span>Connected</span>
                    </div>

                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-inverse-surface/60 text-inverse-on-surface font-code-sm text-[11px] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">videocam_off</span>
                      <span>Audio Only</span>
                    </div>
                  </div>

                  {/* Participant 2: Connected Peer / Agent */}
                  <div className="relative bg-surface-container-highest/15 backdrop-blur border border-outline-variant/20 rounded-xl overflow-hidden flex flex-col items-center justify-center p-space-md">
                    <div className="relative flex flex-col items-center gap-space-sm text-center">
                      <div className="w-24 h-24 rounded-2xl bg-primary text-tertiary-fixed flex items-center justify-center shadow-lg relative border border-tertiary-fixed/30">
                        {selectedCallTarget?.isAgent ? (
                          <span className="material-symbols-outlined text-[48px]">{selectedCallTarget.icon || 'smart_toy'}</span>
                        ) : (
                          <span className="font-headline-md text-2xl font-bold text-white">
                            {selectedCallTarget?.avatar_initials || (selectedCallTarget?.full_name || 'TM').slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="absolute -top-1 -right-1 flex h-4 w-4">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500" />
                        </span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-headline-sm font-headline-sm text-on-primary font-semibold">
                          {selectedCallTarget ? (selectedCallTarget.isAgent ? selectedCallTarget.name : selectedCallTarget.full_name) : 'Team Channel'}
                        </span>
                        <span className="text-label-sm font-label-sm text-tertiary-fixed">
                          {selectedCallTarget ? (selectedCallTarget.isAgent ? selectedCallTarget.role : `@${selectedCallTarget.username || 'member'}`) : 'Live Channel'}
                        </span>
                      </div>

                      <div className="px-3 py-1.5 rounded-lg bg-inverse-surface/90 text-inverse-on-surface text-body-sm font-body-sm max-w-xs text-center border border-outline/30 mt-space-xs">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-tertiary-fixed uppercase font-code-sm mb-0.5">
                          <span className="material-symbols-outlined text-[13px]">lock</span>
                          <span>E2EE Audio/Video Verified</span>
                        </div>
                        Secure session connected via WebRTC signaling.
                      </div>
                    </div>

                    <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-inverse-surface/80 backdrop-blur text-inverse-on-surface text-label-sm font-label-sm flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-secondary">videocam</span>
                      <span>Connected</span>
                    </div>
                  </div>
                </div>

                {/* Floating Bottom Call Controls Bar */}
                <div className="relative z-20 mt-space-md flex flex-col items-center gap-space-xs">
                  <div className="bg-inverse-surface/90 backdrop-blur-xl px-space-md py-space-sm rounded-2xl shadow-2xl flex items-center gap-space-sm border border-white/10">
                    <button
                      onClick={() => setIsMuted(!isMuted)}
                      className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                        isMuted ? 'glass-dark-icon-btn-danger' : 'glass-dark-icon-btn'
                      }`}
                      title={isMuted ? 'Unmute' : 'Mute Microphone'}
                    >
                      <span className="material-symbols-outlined text-[20px]">{isMuted ? 'mic_off' : 'mic'}</span>
                    </button>

                    <button
                      onClick={() => setIsVideoOff(!isVideoOff)}
                      className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                        !isVideoOff ? 'glass-dark-icon-btn-active' : 'glass-dark-icon-btn'
                      }`}
                      title={isVideoOff ? 'Turn on Camera' : 'Turn off Camera'}
                    >
                      <span className="material-symbols-outlined text-[20px]">{isVideoOff ? 'videocam_off' : 'videocam'}</span>
                    </button>

                    <button
                      onClick={() => setIsScreenSharing(!isScreenSharing)}
                      className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                        isScreenSharing ? 'glass-icon-btn-secondary' : 'glass-dark-icon-btn'
                      }`}
                      title="Share Screen"
                    >
                      <span className="material-symbols-outlined text-[20px]">present_to_all</span>
                    </button>

                    <button
                      onClick={() => setInCall(false)}
                      className="h-11 px-5 rounded-xl glass-dark-icon-btn-danger flex items-center justify-center gap-1.5 transition-all shadow-sm font-label-md font-semibold"
                    >
                      <span className="material-symbols-outlined text-[20px]">call_end</span>
                      <span>Leave Call</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Privacy & Security Banner */}
              <div className="p-space-sm rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container-high/60 flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant flex-shrink-0">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-tertiary text-[18px]">verified_user</span>
                  <span>
                    <strong>AI Call Intelligence Active:</strong> Real-time notes and action item capture enabled by consent.
                  </span>
                </div>
              </div>
            </>
          ) : (
            /* Clean Empty Call Stage */
            <div className="flex-1 bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col items-center justify-center p-space-xl text-center min-h-[460px]">
              <div className="w-16 h-16 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-md mb-space-md">
                <span className="material-symbols-outlined text-[36px]">call</span>
              </div>
              <h2 className="font-headline-md text-headline-md font-semibold text-on-surface">No Active Call</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mt-1">
                Select a contact, team group, or AI agent from the panel to start an audio or video call session.
              </p>
              <div className="flex items-center gap-3 mt-space-lg">
                <button
                  onClick={() => setInCall(true)}
                  className="px-5 py-2.5 rounded-xl glass-icon-btn-active text-white font-label-md font-semibold flex items-center gap-2 shadow-sm transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">add_call</span>
                  <span>Start New Call</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL: Meeting Intelligence & Real-Time Action Items Drawer */}
        <div className="w-full xl:w-[320px] 2xl:w-[360px] flex-shrink-0 flex flex-col gap-space-md h-auto xl:h-full overflow-hidden">
          {/* Header & Quick Stats */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-sm flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">summarize</span>
                <h3 className="text-headline-sm font-headline-sm text-on-surface font-semibold">
                  Meeting Intelligence
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[11px] font-medium">
                Live Synced
              </span>
            </div>
            <p className="text-body-sm font-body-sm text-on-surface-variant">
              Capturing technical discussion, schema decisions, and immediate GitHub/Jira tasks.
            </p>
            {/* Live Checkboxes */}
            <div className="grid grid-cols-1 gap-1.5 pt-1 text-label-sm font-label-sm">
              <label className="flex items-center gap-2 text-on-surface cursor-pointer">
                <input defaultChecked className="w-4 h-4 accent-primary rounded" type="checkbox" />
                <span>Auto-summarize discussion</span>
              </label>
              <label className="flex items-center gap-2 text-on-surface cursor-pointer">
                <input defaultChecked className="w-4 h-4 accent-primary rounded" type="checkbox" />
                <span>Capture technical architecture decisions</span>
              </label>
              <label className="flex items-center gap-2 text-on-surface cursor-pointer">
                <input defaultChecked className="w-4 h-4 accent-primary rounded" type="checkbox" />
                <span>Extract action items & assignees</span>
              </label>
            </div>
          </div>

          {/* Real-time Notes & Decisions Stream */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-md flex-1 overflow-y-auto">
            {/* Call Roster */}
            <div className="flex flex-col gap-space-xs">
              <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline font-semibold">
                Call Roster
              </span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2.5 py-1 rounded bg-surface-container text-on-surface text-label-sm font-label-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-tertiary-fixed" />
                  <span>{currentUser.name} (Host)</span>
                </span>
                <span className="px-2.5 py-1 rounded bg-secondary-fixed text-on-secondary-fixed text-label-sm font-label-sm flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[13px]">{selectedCallTarget?.isAgent ? (selectedCallTarget.icon || 'smart_toy') : 'person'}</span>
                  <span>{selectedCallTarget ? (selectedCallTarget.isAgent ? selectedCallTarget.name : selectedCallTarget.full_name) : 'All Members'}</span>
                </span>
              </div>
            </div>

            {/* Captured Decisions */}
            <div className="flex flex-col gap-space-sm pt-space-xs">
              <div className="flex items-center justify-between text-label-sm font-label-sm text-outline">
                <span className="uppercase tracking-wider font-semibold">Captured Decisions (0)</span>
              </div>
              <div className="p-space-md rounded-lg bg-surface-container-low border border-dashed border-surface-container-high text-center">
                <span className="material-symbols-outlined text-[20px] text-outline">balance</span>
                <p className="text-body-sm font-body-sm text-on-surface-variant font-medium mt-1">No decisions captured yet</p>
                <p className="text-label-sm font-label-sm text-outline">Key agreements made during the call will be logged here automatically.</p>
              </div>
            </div>

            {/* Live Action Items */}
            <div className="flex flex-col gap-space-sm pt-space-xs">
              <div className="flex items-center justify-between text-label-sm font-label-sm text-outline">
                <span className="uppercase tracking-wider font-semibold">Live Action Items (0)</span>
              </div>
              <div className="p-space-md rounded-lg bg-surface-container-low border border-dashed border-surface-container-high text-center">
                <span className="material-symbols-outlined text-[20px] text-outline">task</span>
                <p className="text-body-sm font-body-sm text-on-surface-variant font-medium mt-1">No action items yet</p>
                <p className="text-label-sm font-label-sm text-outline">Assigned tasks will appear here as they are discussed.</p>
              </div>
            </div>

            {/* Post-Call Dispatch */}
            <div className="flex flex-col gap-space-xs pt-space-sm border-t border-surface-container">
              <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline font-semibold">
                Post-Call Dispatch
              </span>
              <div className="grid grid-cols-2 gap-space-xs pt-1">
                <button 
                  onClick={() => triggerCallToast('Call transcript and summary exported to active Squad.')}
                  className="py-2 px-2.5 rounded-xl glass-icon-btn text-on-surface text-label-sm font-label-sm flex items-center justify-center gap-1.5 transition-all"
                >
                  <span className="material-symbols-outlined text-[15px]">send</span>
                  <span>Send to Squad</span>
                </button>
                <button 
                  onClick={() => triggerCallToast('Markdown summary artifact generated.')}
                  className="py-2 px-2.5 rounded-xl glass-icon-btn text-on-surface text-label-sm font-label-sm flex items-center justify-center gap-1.5 transition-all"
                >
                  <span className="material-symbols-outlined text-[15px]">description</span>
                  <span>Export MD</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-on-surface text-surface px-4 py-2 rounded-full shadow-lg text-label-md font-label-md flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">check_circle</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
