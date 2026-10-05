import React, { useState, useEffect, useRef } from 'react';

export default function GroupVideoCallStage({
  chat,
  callContext = 'DIRECT_CALL',
  callParticipants = [],
  invitedParticipantIds = [],
  onEndCall,
  isMinimized,
  setIsMinimized
}) {
  // Call timer
  const [callDuration, setCallDuration] = useState(0);

  // Local media states
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [hasRealCamera, setHasRealCamera] = useState(false);

  // Dynamic participant derivation ensuring ONLY invited participants are in the call
  const getInitialParticipants = () => {
    // 1. If explicit callParticipants are provided from call initiation, use them directly
    if (callParticipants && callParticipants.length > 0) {
      return callParticipants;
    }

    // 2. Otherwise derive dynamically from chat and invitedParticipantIds
    const currentUser = (chat?.humans || []).find((h) => h.isSelf) || {
      id: 'h-sachin',
      name: 'Sachin Varma',
      role: 'Staff Eng · Systems (You)',
      avatar: 'SV',
      isSelf: true,
      hasCamera: true,
      isMuted: false,
      isSpeaking: false,
      isAi: false
    };

    const selfParticipant = {
      ...currentUser,
      role: currentUser.role ? `${currentUser.role} (You)` : 'You',
      avatar: currentUser.avatar || 'SV',
      isSelf: true,
      hasCamera: true,
      isMuted: false,
      isSpeaking: false,
      isAi: false
    };

    if (callContext === 'DIRECT_CALL' || chat?.type === 'direct') {
      const targetContact = (chat?.humans || []).find((h) => !h.isSelf) || {
        id: 'h-remote',
        name: chat?.title || 'Participant',
        role: 'Member',
        avatar: chat?.title ? chat.title.slice(0, 2).toUpperCase() : 'PT'
      };

      return [
        selfParticipant,
        {
          id: targetContact.id,
          name: targetContact.name,
          role: targetContact.role || 'Member',
          avatar: targetContact.avatar || targetContact.name.slice(0, 2).toUpperCase(),
          isSelf: false,
          hasCamera: true,
          isMuted: false,
          isSpeaking: false,
          isAi: false,
          videoGradient: 'from-blue-900/40 via-stone-800 to-indigo-950/60'
        }
      ];
    }

    // GROUP_CALL: Only include explicitly invited participants
    const otherMembers = (chat?.humans || []).filter(
      (h) => !h.isSelf && invitedParticipantIds.includes(h.id)
    );

    const gradients = [
      'from-amber-900/40 via-stone-800 to-amber-950/60',
      'from-cyan-900/40 via-stone-800 to-slate-900',
      'from-indigo-950 via-slate-900 to-blue-950',
      'from-emerald-950 via-stone-900 to-teal-950',
      'from-rose-950 via-stone-900 to-purple-950'
    ];

    return [
      selfParticipant,
      ...otherMembers.map((m, idx) => ({
        id: m.id,
        name: m.name,
        role: m.role || 'Member',
        avatar: m.avatar || m.name.slice(0, 2).toUpperCase(),
        isSelf: false,
        hasCamera: true,
        isMuted: false,
        isSpeaking: false,
        isAi: false,
        videoGradient: gradients[idx % gradients.length]
      }))
    ];
  };

  const [participants, setParticipants] = useState(getInitialParticipants);

  // Sync participants if callParticipants or invitedParticipantIds change
  useEffect(() => {
    setParticipants(getInitialParticipants());
  }, [callParticipants, invitedParticipantIds, chat?.id, callContext]);

  // Participants strictly active in this call session
  const activeParticipants = participants;

  // Layout & UI
  const [layoutMode, setLayoutMode] = useState('stage'); // 'stage' | 'grid'
  const [pinnedParticipantId, setPinnedParticipantId] = useState(null);
  const [activeSpeakerId, setActiveSpeakerId] = useState(() => {
    const firstRemote = activeParticipants.find((p) => !p.isSelf);
    return firstRemote ? firstRemote.id : null;
  });
  const [activeSideDrawer, setActiveSideDrawer] = useState(null); // null | 'participants' | 'chat'
  const [inCallMessage, setInCallMessage] = useState('');
  const [inCallMessages, setInCallMessages] = useState([]);

  // Video element refs
  const localVideoRef = useRef(null);
  const screenShareVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);

  // Ensure activeSpeakerId matches an available remote participant
  useEffect(() => {
    const remotes = activeParticipants.filter((p) => !p.isSelf);
    if (remotes.length > 0 && (!activeSpeakerId || !remotes.some((p) => p.id === activeSpeakerId))) {
      setActiveSpeakerId(remotes[0].id);
    }
  }, [activeParticipants]);

  // Timer interval
  useEffect(() => {
    const timer = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Setup local real camera if available
  useEffect(() => {
    let stream = null;
    let isCancelled = false;

    async function initCamera() {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 1280, height: 720 },
            audio: true
          });
          if (!isCancelled) {
            localStreamRef.current = stream;
            setHasRealCamera(true);
            if (localVideoRef.current) {
              localVideoRef.current.srcObject = stream;
            }
          }
        }
      } catch (err) {
        console.info('Camera unavailable or permission denied, using simulated stream:', err.message);
        setHasRealCamera(false);
      }
    }

    if (isCameraOn) {
      initCamera();
    }

    return () => {
      isCancelled = true;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Update track enabled state when camera/mic toggles
  useEffect(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = isCameraOn;
      });
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = isMicOn;
      });
    }
    // Update self state in participant array
    setParticipants((prev) =>
      prev.map((p) => (p.isSelf ? { ...p, hasCamera: isCameraOn, isMuted: !isMicOn } : p))
    );
  }, [isCameraOn, isMicOn]);

  // Screen sharing handler
  const handleToggleScreenShare = async () => {
    if (isScreenSharing) {
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      setIsScreenSharing(false);
    } else {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
          const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
          screenStreamRef.current = displayStream;
          setIsScreenSharing(true);
          if (screenShareVideoRef.current) {
            screenShareVideoRef.current.srcObject = displayStream;
          }
          displayStream.getVideoTracks()[0].onended = () => {
            setIsScreenSharing(false);
          };
        } else {
          // Fallback simulation
          setIsScreenSharing(true);
        }
      } catch (err) {
        console.warn('Screen share cancelled or not allowed:', err);
      }
    }
  };

  // Automatic Active Speaker cycling (when not pinned)
  useEffect(() => {
    if (pinnedParticipantId) return; // Respect pinned participant!

    const speakers = activeParticipants.filter((p) => !p.isSelf);
    if (speakers.length === 0) return;

    const interval = setInterval(() => {
      const randomSpeaker = speakers[Math.floor(Math.random() * speakers.length)];
      setActiveSpeakerId(randomSpeaker.id);
      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          isSpeaking: p.id === randomSpeaker.id
        }))
      );
    }, 4500);

    return () => clearInterval(interval);
  }, [pinnedParticipantId, activeParticipants.length]);

  // Primary participant determination
  const primaryParticipant = isScreenSharing
    ? { id: 'screen-share', name: 'Sachin Varma (Screen)', isScreen: true }
    : (pinnedParticipantId
        ? activeParticipants.find((p) => p.id === pinnedParticipantId)
        : activeParticipants.find((p) => p.id === activeSpeakerId)) ||
      activeParticipants.find((p) => !p.isSelf) ||
      activeParticipants[0];

  const secondaryParticipants = activeParticipants.filter((p) => p.id !== primaryParticipant?.id);

  // Pinning handler
  const handleTileClick = (participantId) => {
    if (pinnedParticipantId === participantId) {
      // Unpin if clicked again
      setPinnedParticipantId(null);
    } else {
      setPinnedParticipantId(participantId);
    }
  };

  const handleInCallSendMessage = (e) => {
    e?.preventDefault();
    if (!inCallMessage.trim()) return;
    setInCallMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        sender: 'Sachin Varma (You)',
        text: inCallMessage.trim(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setInCallMessage('');
  };

  // 1. MINIMIZED PICTURE-IN-PICTURE (PiP) FLOATING MODE
  if (isMinimized) {
    return (
      <div 
        className="fixed bottom-6 right-6 z-50 w-72 sm:w-80 bg-stone-900 text-white rounded-2xl shadow-2xl border border-stone-700/80 overflow-hidden flex flex-col transition-all duration-300 animate-in fade-in"
      >
        {/* Floating Mini Header */}
        <div className="p-2.5 bg-stone-950/80 flex items-center justify-between text-xs border-b border-stone-800">
          <div className="flex items-center gap-2 truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
            <span className="font-semibold truncate">{chat?.title}</span>
            <span className="text-stone-400 font-mono text-[11px]">{formatTimer(callDuration)}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(false)}
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-stone-800 text-stone-300 hover:text-white"
              title="Expand to Full Stage"
            >
              <span className="material-symbols-outlined text-[16px]">open_in_full</span>
            </button>
            <button
              onClick={() => onEndCall(formatTimer(callDuration), activeParticipants.map((p) => p.name))}
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-red-600/80 text-red-400 hover:text-white"
              title="End Call"
            >
              <span className="material-symbols-outlined text-[16px]">call_end</span>
            </button>
          </div>
        </div>

        {/* Floating Video Preview */}
        <div className="relative aspect-video bg-stone-950 flex items-center justify-center">
          {primaryParticipant?.isScreen ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-stone-800 text-stone-300 text-xs gap-1">
              <span className="material-symbols-outlined text-[24px]">screen_share</span>
              <span>Screen Presentation</span>
            </div>
          ) : primaryParticipant?.isSelf && isCameraOn && hasRealCamera ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100"
            />
          ) : primaryParticipant?.hasCamera ? (
            <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${primaryParticipant.videoGradient || 'from-stone-800 to-stone-900'} relative`}>
              <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-lg font-bold">
                {primaryParticipant.avatar}
              </div>
              <span className="absolute bottom-2 left-2 text-[10px] bg-black/60 px-1.5 py-0.5 rounded text-white/90">
                {primaryParticipant.name}
              </span>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-stone-800 gap-1">
              <div className="w-10 h-10 rounded-full bg-stone-700 flex items-center justify-center text-sm font-semibold">
                {primaryParticipant?.avatar}
              </div>
              <span className="text-[10px] text-stone-400">Camera Off</span>
            </div>
          )}
        </div>

        {/* Floating Quick Controls */}
        <div className="p-2 bg-stone-900 flex items-center justify-around text-stone-300">
          <button
            onClick={() => setIsMicOn(!isMicOn)}
            className={`p-1.5 rounded-full ${!isMicOn ? 'bg-red-500/20 text-red-400' : 'hover:bg-stone-800'}`}
            title={isMicOn ? 'Mute' : 'Unmute'}
          >
            <span className="material-symbols-outlined text-[18px]">{isMicOn ? 'mic' : 'mic_off'}</span>
          </button>
          <button
            onClick={() => setIsCameraOn(!isCameraOn)}
            className={`p-1.5 rounded-full ${!isCameraOn ? 'bg-red-500/20 text-red-400' : 'hover:bg-stone-800'}`}
            title={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
          >
            <span className="material-symbols-outlined text-[18px]">{isCameraOn ? 'videocam' : 'videocam_off'}</span>
          </button>
          <button
            onClick={() => setIsMinimized(false)}
            className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-xs font-medium flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[14px]">fullscreen</span>
            <span>Expand</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. FULL DEDICATED VIDEO-CALL STAGE EXPERIENCE
  return (
    <div className="absolute inset-0 z-40 bg-stone-950 text-white flex flex-col overflow-hidden select-none">
      {/* TOP BAR: Group info, participant counter, call timer, pin indicator */}
      <header className="flex-shrink-0 px-4 py-3 bg-stone-900/90 backdrop-blur-md border-b border-stone-800/80 flex items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[20px]">
              {chat?.icon || (chat?.type === 'direct' ? 'videocam' : 'group')}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-sm sm:text-base text-stone-100 truncate">
                {chat?.type === 'direct' || callContext === 'DIRECT_CALL'
                  ? `${chat?.title} · Direct Video Call`
                  : `${chat?.title} · Group Video Call`}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[11px] font-medium border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {formatTimer(callDuration)}
              </span>
            </div>
            <p className="text-stone-400 text-xs truncate">
              {activeParticipants.length} Connected Participant{activeParticipants.length === 1 ? '' : 's'} · High-Precision WebRTC
            </p>
          </div>
        </div>

        {/* Top Right Controls & Pin Status */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {pinnedParticipantId ? (
            <button
              onClick={() => setPinnedParticipantId(null)}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 text-xs font-medium flex items-center gap-1.5 transition-colors"
              title="Click to return to active speaker auto-mode"
            >
              <span className="material-symbols-outlined text-[15px]">push_pin</span>
              <span className="hidden sm:inline">Pinned: {primaryParticipant?.name}</span>
              <span className="text-[10px] underline ml-1">Unpin</span>
            </button>
          ) : (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-stone-400 bg-stone-800/80 px-2.5 py-1 rounded-lg">
              <span className="material-symbols-outlined text-[15px] text-emerald-400">graphic_eq</span>
              <span>Auto Active Speaker</span>
            </span>
          )}

          {/* Minimize / PiP button */}
          <button
            onClick={() => setIsMinimized(true)}
            className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
            title="Minimize to Picture-in-Picture floating view"
          >
            <span className="material-symbols-outlined text-[19px]">picture_in_picture_alt</span>
          </button>
        </div>
      </header>

      {/* MAIN VIDEO STAGE AREA */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* VIDEO DISPLAY CANVAS */}
        <main className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden bg-gradient-to-b from-stone-950 via-stone-900 to-stone-950">
          {layoutMode === 'stage' ? (
            /* STAGE VIEW: One large primary video + row/grid of secondary tiles */
            <div className="flex-1 flex flex-col lg:flex-row gap-3 min-h-0">
              {/* PRIMARY PROMINENT VIDEO STAGE */}
              <div className="flex-1 relative rounded-2xl overflow-hidden bg-stone-900 border border-stone-800 shadow-2xl flex items-center justify-center group min-h-[280px]">
                {/* Screen Share Stage */}
                {primaryParticipant?.isScreen ? (
                  <div className="w-full h-full bg-stone-950 flex flex-col items-center justify-center p-4 relative">
                    {/* Simulated or Real Screen Video Feed */}
                    <div className="w-full h-full rounded-xl bg-stone-900 border border-stone-700 p-4 flex flex-col justify-between shadow-inner">
                      <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-secondary text-[20px]">terminal</span>
                          <span className="font-mono text-sm font-semibold text-stone-200">
                            telemetry-cluster-benchmark.timescale.log
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-xs font-mono">
                          14,200 pkg/sec · Ingest OK
                        </span>
                      </div>
                      <div className="font-mono text-xs text-stone-300 space-y-1.5 overflow-y-auto py-2">
                        <p className="text-secondary">[INGEST_RUNNER] Ingest thread #4: hypertable chunking 25ms SLA verified.</p>
                        <p className="text-stone-400">[POSTGRES_EXPLAIN] Execution time: 18.4ms (Bitmap Heap Scan on telemetry_p2026_10)</p>
                        <p className="text-emerald-400">[TIMESCALEDB] Chunk size: 85.4 MB compression ratio: 84.8% lossless.</p>
                        <p className="text-stone-400">[SIMULATION] Accelerometer 3-axis gyro buffer stability 99.98%.</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-stone-800 text-[11px] text-stone-400">
                        <span>Presenting: Sachin Varma (Staff Eng · Systems)</span>
                        <button
                          onClick={handleToggleScreenShare}
                          className="px-2.5 py-1 rounded bg-red-600/30 hover:bg-red-600/50 text-red-300 font-medium transition-colors"
                        >
                          Stop Screen Presentation
                        </button>
                      </div>
                    </div>
                  </div>
                ) : primaryParticipant?.isSelf ? (
                  /* Local user in primary stage */
                  isCameraOn ? (
                    hasRealCamera ? (
                      <video
                        ref={localVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover transform -scale-x-100"
                      />
                    ) : (
                      /* Live simulated realistic camera feed for Sachin */
                      <div className="w-full h-full bg-gradient-to-br from-stone-800 via-stone-850 to-stone-900 flex flex-col items-center justify-center relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.06)_0,transparent_70%)]" />
                        <div className="relative flex flex-col items-center">
                          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-primary flex items-center justify-center text-3xl font-bold ring-4 ring-primary-container shadow-2xl text-on-primary">
                            SV
                          </div>
                          <span className="mt-3 text-stone-200 font-medium text-sm sm:text-base">
                            Sachin Varma (You)
                          </span>
                          <span className="text-xs text-stone-400">Camera Feed Active · 1080p 60fps</span>
                        </div>
                      </div>
                    )
                  ) : (
                    /* Local user camera off */
                    <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 gap-2">
                      <div className="w-24 h-24 rounded-full bg-stone-800 flex items-center justify-center text-3xl font-bold text-stone-400 ring-2 ring-stone-700">
                        SV
                      </div>
                      <p className="text-stone-300 font-medium">Sachin Varma</p>
                      <span className="px-2 py-0.5 rounded bg-stone-800 text-stone-400 text-xs flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">videocam_off</span>
                        Camera Off
                      </span>
                    </div>
                  )
                ) : (
                  /* Remote participant in primary stage */
                  primaryParticipant?.hasCamera ? (
                    <div className={`w-full h-full bg-gradient-to-br ${primaryParticipant.videoGradient || 'from-stone-800 to-stone-900'} flex items-center justify-center relative overflow-hidden`}>
                      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.05),transparent)]" />
                      
                      {primaryParticipant.isAi ? (
                        /* AI Autonomous Agent Video Visualization */
                        <div className="flex flex-col items-center gap-3">
                          <div className="relative">
                            <div className="w-28 h-28 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center shadow-2xl ring-4 ring-primary">
                              <span className="material-symbols-outlined text-[54px] animate-pulse">
                                {primaryParticipant.icon || 'smart_toy'}
                              </span>
                            </div>
                            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-stone-900 flex items-center justify-center text-[10px] font-bold">
                              AI
                            </span>
                          </div>
                          <div className="text-center">
                            <p className="font-semibold text-lg text-stone-100">{primaryParticipant.name}</p>
                            <p className="text-xs text-stone-400 font-mono mt-0.5">Autonomous Telemetry Verification Node</p>
                            <div className="flex items-center justify-center gap-1 mt-2">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                              <span className="text-[11px] text-emerald-400 font-mono">Real-time Deliberation Active</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Human participant with active camera */
                        <div className="flex flex-col items-center gap-2">
                          <div className={`w-28 h-28 rounded-full bg-stone-700/80 flex items-center justify-center text-3xl font-bold ring-4 ${primaryParticipant.isSpeaking ? 'ring-emerald-400 ring-offset-4 ring-offset-stone-900' : 'ring-stone-600'} shadow-2xl`}>
                            {primaryParticipant.avatar}
                          </div>
                          <p className="font-semibold text-base sm:text-lg text-stone-100">{primaryParticipant.name}</p>
                          <p className="text-xs text-stone-400">{primaryParticipant.role}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Remote participant camera off */
                    <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 gap-2">
                      <div className="w-24 h-24 rounded-full bg-stone-800 flex items-center justify-center text-3xl font-bold text-stone-400 ring-2 ring-stone-700">
                        {primaryParticipant?.avatar}
                      </div>
                      <p className="text-stone-300 font-medium">{primaryParticipant?.name}</p>
                      <span className="px-2 py-0.5 rounded bg-stone-800 text-stone-400 text-xs flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">videocam_off</span>
                        Camera Disabled
                      </span>
                    </div>
                  )
                )}

                {/* Primary Stage Bottom Overlay (Name, Role, Mic Status, Pin) */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-20 pointer-events-none">
                  <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 text-xs pointer-events-auto">
                    <span className="font-semibold text-stone-100">{primaryParticipant?.name}</span>
                    {primaryParticipant?.isAi && (
                      <span className="px-1.5 py-0.2 rounded bg-primary text-white text-[10px] font-mono">
                        AI Agent
                      </span>
                    )}
                    <span className="text-stone-400">·</span>
                    <span className="material-symbols-outlined text-[15px] text-stone-300">
                      {primaryParticipant?.isMuted ? 'mic_off' : 'mic'}
                    </span>
                    {primaryParticipant?.isSpeaking && (
                      <span className="flex items-center gap-0.5 text-emerald-400 ml-1">
                        <span className="w-1 h-3 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1 h-4 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '100ms' }} />
                        <span className="w-1 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '200ms' }} />
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 pointer-events-auto">
                    {pinnedParticipantId ? (
                      <button
                        onClick={() => setPinnedParticipantId(null)}
                        className="px-2.5 py-1 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-xs text-amber-300 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[15px]">push_pin</span>
                        <span>Unpin</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setPinnedParticipantId(primaryParticipant?.id)}
                        className="px-2.5 py-1 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-xs text-stone-300 hover:text-white flex items-center gap-1"
                        title="Pin this participant to stage"
                      >
                        <span className="material-symbols-outlined text-[15px]">push_pin</span>
                        <span>Pin</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* SECONDARY PARTICIPANT TILES (Sidebar / Filmstrip) */}
              <div className="w-full lg:w-72 xl:w-80 flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-y-auto p-1 no-scrollbar flex-shrink-0">
                {secondaryParticipants.map((participant) => {
                  const isPinned = pinnedParticipantId === participant.id;
                  const isSpeaking = participant.isSpeaking;

                  return (
                    <div
                      key={participant.id}
                      onClick={() => handleTileClick(participant.id)}
                      onDoubleClick={() => handleTileClick(participant.id)}
                      className={`relative w-44 lg:w-full aspect-video rounded-xl overflow-hidden bg-stone-900 border cursor-pointer transition-all hover:scale-[1.02] flex-shrink-0 group ${
                        isPinned 
                          ? 'border-amber-400 ring-2 ring-amber-400/50 shadow-lg' 
                          : isSpeaking 
                            ? 'border-emerald-500 ring-2 ring-emerald-500/50 shadow-md' 
                            : 'border-stone-800 hover:border-stone-700'
                      }`}
                      title="Click to feature on main stage, double-click to pin"
                    >
                      {/* Video / Avatar State */}
                      {participant.isSelf ? (
                        isCameraOn ? (
                          hasRealCamera ? (
                            <video
                              ref={localVideoRef}
                              autoPlay
                              playsInline
                              muted
                              className="w-full h-full object-cover transform -scale-x-100"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-stone-800 to-stone-900 flex items-center justify-center">
                              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm">
                                SV
                              </div>
                            </div>
                          )
                        ) : (
                          <div className="w-full h-full bg-stone-900 flex flex-col items-center justify-center gap-1">
                            <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-xs font-semibold text-stone-400">
                              SV
                            </div>
                            <span className="text-[10px] text-stone-400">Camera Off</span>
                          </div>
                        )
                      ) : participant.hasCamera ? (
                        <div className={`w-full h-full bg-gradient-to-br ${participant.videoGradient || 'from-stone-800 to-stone-900'} flex items-center justify-center relative`}>
                          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-base font-bold">
                            {participant.avatar}
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full bg-stone-900 flex flex-col items-center justify-center gap-1">
                          <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-xs font-semibold text-stone-400">
                            {participant.avatar}
                          </div>
                          <span className="text-[10px] text-stone-400">Camera Off</span>
                        </div>
                      )}

                      {/* Participant Tile Footer Overlay */}
                      <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center justify-between text-[11px]">
                        <span className="truncate max-w-[120px] font-medium text-stone-200">
                          {participant.name}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className={`material-symbols-outlined text-[13px] ${participant.isMuted ? 'text-red-400' : 'text-stone-300'}`}>
                            {participant.isMuted ? 'mic_off' : 'mic'}
                          </span>
                          {isPinned && (
                            <span className="material-symbols-outlined text-[13px] text-amber-400">
                              push_pin
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Active Speaking Indicator Ring */}
                      {isSpeaking && (
                        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 bg-emerald-500/80 text-white px-1.5 py-0.5 rounded text-[10px] font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          <span>Speaking</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* EQUAL GRID VIEW: Responsive grid of all active participants */
            <div className={`flex-1 grid gap-3 overflow-y-auto p-1 ${
              activeParticipants.length <= 2 
                ? 'grid-cols-1 md:grid-cols-2' 
                : activeParticipants.length <= 4 
                  ? 'grid-cols-2' 
                  : 'grid-cols-2 md:grid-cols-3'
            }`}>
              {activeParticipants.map((participant) => {
                const isPinned = pinnedParticipantId === participant.id;
                const isSpeaking = participant.isSpeaking;

                return (
                  <div
                    key={participant.id}
                    onClick={() => handleTileClick(participant.id)}
                    className={`relative rounded-2xl overflow-hidden bg-stone-900 border cursor-pointer flex items-center justify-center min-h-[180px] transition-all hover:scale-[1.01] ${
                      isPinned 
                        ? 'border-amber-400 ring-2 ring-amber-400' 
                        : isSpeaking 
                          ? 'border-emerald-500 ring-2 ring-emerald-500' 
                          : 'border-stone-800'
                    }`}
                  >
                    {participant.isSelf ? (
                      isCameraOn ? (
                        hasRealCamera ? (
                          <video
                            ref={localVideoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover transform -scale-x-100"
                          />
                        ) : (
                          <div className="w-full h-full bg-stone-800 flex items-center justify-center">
                            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-xl font-bold text-white">
                              SV
                            </div>
                          </div>
                        )
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 gap-1.5">
                          <div className="w-14 h-14 rounded-full bg-stone-800 flex items-center justify-center text-lg font-bold text-stone-400">
                            SV
                          </div>
                          <span className="text-xs text-stone-400">Camera Off</span>
                        </div>
                      )
                    ) : participant.hasCamera ? (
                      <div className={`w-full h-full bg-gradient-to-br ${participant.videoGradient || 'from-stone-800 to-stone-900'} flex items-center justify-center`}>
                        <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-xl font-bold">
                          {participant.avatar}
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 gap-1.5">
                        <div className="w-14 h-14 rounded-full bg-stone-800 flex items-center justify-center text-lg font-bold text-stone-400">
                          {participant.avatar}
                        </div>
                        <span className="text-xs text-stone-400">Camera Off</span>
                      </div>
                    )}

                    {/* Footer Info */}
                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center justify-between text-xs">
                      <span className="font-medium text-stone-200">{participant.name}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`material-symbols-outlined text-[15px] ${participant.isMuted ? 'text-red-400' : 'text-stone-300'}`}>
                          {participant.isMuted ? 'mic_off' : 'mic'}
                        </span>
                        {isPinned && <span className="material-symbols-outlined text-[15px] text-amber-400">push_pin</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>

        {/* IN-CALL SECONDARY SIDE DRAWER (Chat or Participants) */}
        {activeSideDrawer && (
          <aside className="w-80 sm:w-88 flex-shrink-0 bg-stone-900 border-l border-stone-800 flex flex-col z-30 transition-all animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-3 border-b border-stone-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm capitalize flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">
                  {activeSideDrawer === 'participants' ? 'group' : 'chat'}
                </span>
                <span>{activeSideDrawer === 'participants' ? `Participants (${activeParticipants.length})` : 'In-Call Messages'}</span>
              </h3>
              <button
                onClick={() => setActiveSideDrawer(null)}
                className="w-7 h-7 rounded flex items-center justify-center hover:bg-stone-800 text-stone-400 hover:text-white"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* DRAWER CONTENT: PARTICIPANTS */}
            {activeSideDrawer === 'participants' && (
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {activeParticipants.map((p) => (
                  <div
                    key={p.id}
                    className="p-2 rounded-xl bg-stone-800/60 border border-stone-800 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-stone-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                        {p.avatar}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <p className="font-medium text-stone-200 truncate">{p.name}</p>
                          {p.isAi && (
                            <span className="px-1 py-0.2 rounded bg-primary text-white text-[9px] font-mono">
                              AI
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-stone-400 truncate">
                          {p.hasCamera ? 'Camera ON' : 'Camera OFF'} · {p.isMuted ? 'Muted' : 'Mic ON'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => handleTileClick(p.id)}
                        className={`p-1 rounded ${pinnedParticipantId === p.id ? 'text-amber-400' : 'text-stone-400 hover:text-white'}`}
                        title={pinnedParticipantId === p.id ? 'Unpin' : 'Pin to stage'}
                      >
                        <span className="material-symbols-outlined text-[16px]">push_pin</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* DRAWER CONTENT: IN-CALL CHAT */}
            {activeSideDrawer === 'chat' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                  {inCallMessages.map((msg) => (
                    <div key={msg.id} className="p-2 rounded-lg bg-stone-800/80 border border-stone-700/60">
                      <div className="flex items-center justify-between mb-0.5 text-stone-400 text-[10px]">
                        <span className="font-semibold text-stone-200">{msg.sender}</span>
                        <span>{msg.time}</span>
                      </div>
                      <p className="text-stone-300">{msg.text}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleInCallSendMessage} className="p-2.5 border-t border-stone-800 flex gap-2">
                  <input
                    type="text"
                    value={inCallMessage}
                    onChange={(e) => setInCallMessage(e.target.value)}
                    placeholder="Type in-call message..."
                    className="flex-1 px-3 py-1.5 rounded-lg bg-stone-800 border border-stone-700 text-xs text-white focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-primary text-white font-medium text-xs hover:bg-primary-container"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* BOTTOM FLOATING CALL CONTROLS BAR */}
      <footer className="flex-shrink-0 p-3 bg-stone-900/90 backdrop-blur-md border-t border-stone-800 flex items-center justify-center gap-2 sm:gap-3 z-30 flex-wrap">
        {/* Microphone Toggle */}
        <button
          onClick={() => setIsMicOn(!isMicOn)}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
            isMicOn 
              ? 'bg-stone-800 hover:bg-stone-700 text-stone-100 shadow-sm' 
              : 'bg-red-500 hover:bg-red-600 text-white shadow-md'
          }`}
          title={isMicOn ? 'Mute microphone' : 'Unmute microphone'}
        >
          <span className="material-symbols-outlined text-[22px]">
            {isMicOn ? 'mic' : 'mic_off'}
          </span>
        </button>

        {/* Camera Toggle */}
        <button
          onClick={() => setIsCameraOn(!isCameraOn)}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
            isCameraOn 
              ? 'bg-stone-800 hover:bg-stone-700 text-stone-100 shadow-sm' 
              : 'bg-red-500 hover:bg-red-600 text-white shadow-md'
          }`}
          title={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
        >
          <span className="material-symbols-outlined text-[22px]">
            {isCameraOn ? 'videocam' : 'videocam_off'}
          </span>
        </button>

        {/* Screen Share Toggle */}
        <button
          onClick={handleToggleScreenShare}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
            isScreenSharing 
              ? 'bg-emerald-500 text-white shadow-md' 
              : 'bg-stone-800 hover:bg-stone-700 text-stone-100 shadow-sm'
          }`}
          title={isScreenSharing ? 'Stop screen share' : 'Share screen'}
        >
          <span className="material-symbols-outlined text-[22px]">
            {isScreenSharing ? 'stop_screen_share' : 'screen_share'}
          </span>
        </button>

        {/* Layout Toggle (Stage vs Grid) */}
        <button
          onClick={() => setLayoutMode(layoutMode === 'stage' ? 'grid' : 'stage')}
          className="w-11 h-11 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-100 flex items-center justify-center transition-colors shadow-sm"
          title={layoutMode === 'stage' ? 'Switch to Grid view' : 'Switch to Stage view'}
        >
          <span className="material-symbols-outlined text-[22px]">
            {layoutMode === 'stage' ? 'grid_view' : 'featured_video'}
          </span>
        </button>

        {/* In-Call Participants Toggle */}
        <button
          onClick={() => setActiveSideDrawer(activeSideDrawer === 'participants' ? null : 'participants')}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all relative ${
            activeSideDrawer === 'participants'
              ? 'bg-stone-700 text-white ring-2 ring-primary'
              : 'bg-stone-800 hover:bg-stone-700 text-stone-100 shadow-sm'
          }`}
          title="Toggle participants panel"
        >
          <span className="material-symbols-outlined text-[22px]">group</span>
          <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-stone-700 text-[10px] font-bold border border-stone-900">
            {activeParticipants.length}
          </span>
        </button>

        {/* In-Call Chat Toggle */}
        <button
          onClick={() => setActiveSideDrawer(activeSideDrawer === 'chat' ? null : 'chat')}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
            activeSideDrawer === 'chat'
              ? 'bg-stone-700 text-white ring-2 ring-primary'
              : 'bg-stone-800 hover:bg-stone-700 text-stone-100 shadow-sm'
          }`}
          title="Toggle in-call chat"
        >
          <span className="material-symbols-outlined text-[22px]">chat</span>
        </button>

        {/* Distinct End Call Button */}
        <button
          onClick={() => onEndCall(formatTimer(callDuration), activeParticipants.map((p) => p.name))}
          className="px-5 h-11 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold text-sm flex items-center gap-2 shadow-lg hover:shadow-red-600/30 transition-all ml-2"
          title={chat?.type === 'direct' || callContext === 'DIRECT_CALL' ? 'End Video Call' : 'End Group Video Call'}
        >
          <span className="material-symbols-outlined text-[20px]">call_end</span>
          <span>End Call</span>
        </button>
      </footer>
    </div>
  );
}
