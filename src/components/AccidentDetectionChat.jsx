import React, { useState, useEffect, useRef } from 'react';
import { useChatStore } from '../data/chatStore';
import GroupVideoCallStage from './GroupVideoCallStage';

export default function AccidentDetectionChat({ onNavigateCalls }) {
  const store = useChatStore();
  const chatsMap = store.getChats();

  const [selectedChat, setSelectedChat] = useState('accident-detection');
  const [activeTab, setActiveTab] = useState('all');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('info'); // 'info' | 'activity' | 'agents'
  
  // Message input & state
  const [messageInput, setMessageInput] = useState('');
  const [isAiWorking, setIsAiWorking] = useState(false);

  // Modals & Panels
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showReasoningModal, setShowReasoningModal] = useState(false);
  const [arbitrateModal, setArbitrateModal] = useState(false);
  const [groupCallModal, setGroupCallModal] = useState(false);
  const [pendingCallType, setPendingCallType] = useState('video'); // 'voice' | 'video'
  const [selectedCallMembers, setSelectedCallMembers] = useState([]);
  const [addMemberModal, setAddMemberModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Software Engineer');
  const [profileModalMember, setProfileModalMember] = useState(null);
  const [agentConfigModal, setAgentConfigModal] = useState(null);

  // Active in-chat call state
  const [activeCall, setActiveCall] = useState(null);
  const [isCallMinimized, setIsCallMinimized] = useState(false);

  // Scrolling references & state
  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [hasUnreadBelow, setHasUnreadBelow] = useState(false);
  const prevMessagesLength = useRef(0);

  const currentChat = chatsMap[selectedChat] || chatsMap['accident-detection'];
  const messages = currentChat.messages || [];

  // Active call timer effect
  useEffect(() => {
    if (!activeCall) return;
    const interval = setInterval(() => {
      setActiveCall((prev) => (prev ? { ...prev, seconds: prev.seconds + 1 } : null));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeCall]);

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Scroll checking
  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const threshold = 100; // pixels from bottom considered "at bottom"
    const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight <= threshold;
    setIsAtBottom(atBottom);
    if (atBottom) {
      setHasUnreadBelow(false);
    }
  };

  const scrollToBottom = (behavior = 'smooth') => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
    setIsAtBottom(true);
    setHasUnreadBelow(false);
  };

  // Scroll to bottom when switching chats
  useEffect(() => {
    scrollToBottom('auto');
    prevMessagesLength.current = messages.length;
  }, [selectedChat]);

  // Keep chat positioned at bottom when new messages arrive if near bottom, or show indicator if scrolled up
  useEffect(() => {
    if (messages.length > prevMessagesLength.current) {
      const latestMsg = messages[messages.length - 1];
      if (latestMsg?.isSelf) {
        scrollToBottom('smooth');
      } else {
        if (isAtBottom) {
          scrollToBottom('smooth');
        } else {
          setHasUnreadBelow(true);
        }
      }
    }
    prevMessagesLength.current = messages.length;
  }, [messages, isAtBottom]);

  // Handle message sending
  const handleSendMessage = (e) => {
    e?.preventDefault();
    if (!messageInput.trim()) return;

    const userText = messageInput.trim();
    setMessageInput('');

    const newMsg = {
      type: 'message',
      sender: 'Sachin Varma',
      role: 'Staff Eng · Systems',
      text: userText,
      isSelf: true
    };

    store.addMessage(selectedChat, newMsg);
    setTimeout(() => scrollToBottom('smooth'), 40);

    // AI deliberation simulation
    const shouldTriggerAi = 
      userText.toLowerCase().includes('@') || 
      userText.toLowerCase().includes('agent') || 
      userText.toLowerCase().includes('timescale') || 
      userText.toLowerCase().includes('mongo') ||
      userText.toLowerCase().includes('database') ||
      userText.toLowerCase().includes('latency') ||
      userText.toLowerCase().includes('sensor');

    if (shouldTriggerAi) {
      setIsAiWorking(true);
      setTimeout(() => {
        setIsAiWorking(false);
        const aiResponse = {
          type: 'message',
          sender: 'Tech Lead Agent',
          role: 'Autonomous Deliberation Node',
          text: `Analysis complete for: "${userText.slice(0, 60)}${userText.length > 60 ? '...' : ''}". Ingest cluster simulations confirm TimescaleDB hypertables sustain 14,000 pkg/sec under nominal load. Dynamic JSONB fields safely accommodate unindexed vendor payload attributes.`,
          isAgent: true,
          agentBadge: 'AI Agent'
        };
        store.addMessage(selectedChat, aiResponse);
      }, 1400);
    }
  };

  // Initiation of call scoped to current conversation
  const handleInitiateCall = (type = 'voice') => {
    setPendingCallType(type);
    if (currentChat.type === 'direct') {
      // Direct call with the single contact
      const contact = currentChat.humans.find((h) => !h.isSelf) || currentChat.humans[0];
      startActiveCall(type, [contact.name]);
    } else {
      // Group call: preselect all current humans in the group
      setSelectedCallMembers(currentChat.humans.map((h) => h.id));
      setGroupCallModal(true);
    }
  };

  const startActiveCall = (type, participantNames) => {
    setIsCallMinimized(false);
    setActiveCall({
      type,
      title: currentChat.type === 'direct' 
        ? `${currentChat.title} · Direct ${type === 'video' ? 'Video' : 'Voice'} Call`
        : `${currentChat.title} · Group ${type === 'video' ? 'Video' : 'Voice'} Call`,
      participants: participantNames,
      seconds: 0,
      isMuted: false,
      isVideoOff: type === 'voice',
      isScreenSharing: false
    });
    setGroupCallModal(false);
  };

  const handleEndCall = () => {
    if (!activeCall) return;
    const durMins = Math.floor(activeCall.seconds / 60);
    const durSecs = activeCall.seconds % 60;
    const formattedDuration = durMins > 0 ? `${durMins} min ${durSecs}s` : `${durSecs}s`;

    store.recordCallEvent(selectedChat, {
      callType: activeCall.type,
      direction: 'outgoing',
      title: activeCall.title,
      duration: formattedDuration,
      participants: activeCall.participants,
      status: 'ended'
    });

    setActiveCall(null);
    setIsCallMinimized(false);
  };

  const handleEndVideoCall = (duration, participants) => {
    store.recordCallEvent(selectedChat, {
      callType: 'video',
      direction: 'outgoing',
      title: `${currentChat.title} · Group Video Call`,
      duration: duration || '1 min',
      participants: participants || currentChat.humans.map((h) => h.name),
      status: 'ended'
    });
    setActiveCall(null);
    setIsCallMinimized(false);
  };

  // Member management
  const handleAddMemberSubmit = (e) => {
    e?.preventDefault();
    if (!newMemberName.trim()) return;

    const newMember = {
      id: `h-${Date.now()}`,
      name: newMemberName.trim(),
      role: newMemberRole,
      isSelf: false,
      isAdmin: false,
      online: true,
      avatar: newMemberName.trim().slice(0, 2).toUpperCase()
    };

    store.addHumanMember(selectedChat, newMember);
    setNewMemberName('');
    setAddMemberModal(false);
  };

  const chatsList = Object.values(chatsMap);
  const filteredChats = chatsList.filter((c) => {
    if (activeTab === 'unread') return c.isWarning || c.id === 'accident-detection';
    if (activeTab === 'groups') return c.type === 'group';
    if (activeTab === 'direct') return c.type === 'direct';
    return true;
  });

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden">
      {/* 1. CHATS SIDEBAR */}
      <aside className="w-[260px] md:w-[280px] lg:w-[300px] xl:w-[320px] flex-shrink-0 bg-surface-container-lowest h-full border-r border-surface-container-high/60 flex flex-col z-30 shadow-[0_1px_6px_rgba(0,0,0,0.02)]">
        {/* Chats Header & Search */}
        <div className="p-space-md flex flex-col gap-space-sm bg-surface-container-lowest border-b border-surface-container-low">
          <div className="flex items-center justify-between">
            <span className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">Messages</span>
            <div className="flex items-center gap-1">
              <button 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                title="Filter conversations"
              >
                <span className="material-symbols-outlined text-[19px]">tune</span>
              </button>
              <button 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                title="New conversation"
              >
                <span className="material-symbols-outlined text-[19px]">edit_square</span>
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-low border border-transparent focus-within:border-primary/20 focus-within:bg-surface-container-lowest transition-all">
            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">search</span>
            <input
              className="w-full bg-transparent border-0 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
              placeholder="Search conversations..."
              type="text"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
            {['all', 'unread', 'groups', 'direct'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded-full font-label-sm text-label-sm whitespace-nowrap capitalize transition-all ${
                  activeTab === tab
                    ? 'bg-primary text-on-primary font-medium shadow-xs'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
          {filteredChats.map((chat) => {
            const isSelected = selectedChat === chat.id;
            const lastMsg = chat.messages?.[chat.messages.length - 1];
            const previewText = lastMsg?.text || (lastMsg?.title ? `Call: ${lastMsg.title}` : chat.description);

            return (
              <div
                key={chat.id}
                onClick={() => setSelectedChat(chat.id)}
                className={`flex items-start gap-3 p-2.5 rounded-xl cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-surface-container text-on-surface border-l-2 border-primary shadow-xs'
                    : 'hover:bg-surface-container-low text-on-surface'
                }`}
              >
                <div className="relative flex-shrink-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      chat.isWarning
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-high text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{chat.icon}</span>
                  </div>
                  {chat.online && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-container-lowest" />
                  )}
                  {chat.isWarning && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-container-lowest" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="font-headline-sm text-label-md text-on-surface truncate font-medium">
                      {chat.title}
                    </span>
                    <span className="font-code-sm text-code-sm text-on-surface-variant/70">{lastMsg?.time || 'Today'}</span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant truncate">{previewText}</p>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* 2. MAIN CONVERSATION / VIDEO STAGE COLUMN */}
      <section className="flex flex-col flex-1 h-full min-w-0 bg-surface relative">
        {activeCall && activeCall.type === 'video' && !isCallMinimized ? (
          <GroupVideoCallStage
            chat={currentChat}
            invitedParticipantIds={selectedCallMembers}
            onEndCall={handleEndVideoCall}
            isMinimized={false}
            setIsMinimized={setIsCallMinimized}
          />
        ) : (
          <>
            {/* SIMPLIFIED CONVERSATION-SCOPED HEADER */}
        <header className="flex-shrink-0 bg-surface-container-lowest px-4 sm:px-space-md py-space-sm border-b border-surface-container-high/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] z-20 flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-xs text-on-primary">
                <span className="material-symbols-outlined text-[20px]">{currentChat.icon}</span>
              </div>
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-surface-container-lowest" title="Active conversation" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="font-headline-sm text-headline-sm text-on-surface truncate font-semibold">
                  {currentChat.title}
                </h1>
                <button
                  onClick={() => setShowSecurityModal(true)}
                  className="text-on-surface-variant hover:text-primary transition-colors p-0.5 rounded"
                  title="Encrypted · Click for Security details"
                >
                  <span className="material-symbols-outlined text-[15px] text-tertiary-fixed-dim">lock</span>
                </button>
              </div>
              
              {/* Dynamic member count */}
              <div className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant truncate">
                <span>
                  {currentChat.type === 'direct'
                    ? (currentChat.online ? 'Online' : 'Offline')
                    : `${currentChat.humans.length + currentChat.agents.length} members (${currentChat.humans.length} Humans, ${currentChat.agents.length} AI)`}
                </span>
                {currentChat.agents.length > 0 && (
                  <>
                    <span>·</span>
                    <button
                      onClick={() => {
                        setDrawerTab('activity');
                        setIsDrawerOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-primary hover:text-secondary font-medium transition-colors cursor-pointer group"
                      title="Click to view AI Activity & Orchestration"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="group-hover:underline">{currentChat.agents.length} AI active</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons: strictly scoped to CURRENT conversation */}
          <div className="flex items-center gap-1 flex-shrink-0">
            <button 
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              title="Search conversation"
            >
              <span className="material-symbols-outlined text-[20px]">search</span>
            </button>

            {/* Chat-Scoped Audio Call */}
            <button 
              onClick={() => handleInitiateCall('voice')}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              title={currentChat.type === 'direct' ? `Voice call ${currentChat.title}` : `Group voice call (${currentChat.title})`}
            >
              <span className="material-symbols-outlined text-[20px]">call</span>
            </button>

            {/* Chat-Scoped Video Call */}
            <button 
              onClick={() => handleInitiateCall('video')}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              title={currentChat.type === 'direct' ? `Video call ${currentChat.title}` : `Group video call (${currentChat.title})`}
            >
              <span className="material-symbols-outlined text-[20px]">videocam</span>
            </button>
            
            {/* AI Activity Button (if agents exist) */}
            {currentChat.agents.length > 0 && (
              <button
                onClick={() => {
                  if (isDrawerOpen && drawerTab === 'activity') {
                    setIsDrawerOpen(false);
                  } else {
                    setDrawerTab('activity');
                    setIsDrawerOpen(true);
                  }
                }}
                className={`h-9 px-3 rounded-lg font-label-md text-label-md flex items-center gap-1.5 transition-all ${
                  isDrawerOpen && drawerTab === 'activity'
                    ? 'bg-primary text-on-primary shadow-xs font-medium'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                }`}
                title="View AI Activity & Telemetry"
              >
                <span className="material-symbols-outlined text-[18px]">insights</span>
                <span className="hidden md:inline">Activity</span>
              </button>
            )}

            {/* Group/Chat Info Toggle Button */}
            <button
              onClick={() => {
                if (isDrawerOpen && drawerTab === 'info') {
                  setIsDrawerOpen(false);
                } else {
                  setDrawerTab('info');
                  setIsDrawerOpen(true);
                }
              }}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                isDrawerOpen && drawerTab === 'info'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
              title="Group & Member Details"
            >
              <span className="material-symbols-outlined text-[20px]">info</span>
            </button>
          </div>
        </header>

        {/* ACTIVE IN-CHAT AUDIO CALL FLOATING DOCK (If voice call is active in this chat) */}
        {activeCall && activeCall.type === 'voice' && (
          <div className="bg-primary text-on-primary px-4 py-2.5 flex items-center justify-between gap-3 shadow-md z-30 transition-all">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
              <div className="min-w-0">
                <p className="font-headline-sm text-body-md font-semibold truncate">
                  {activeCall.title}
                </p>
                <p className="font-code-sm text-[11px] opacity-80">
                  {formatTimer(activeCall.seconds)} · {activeCall.participants.length} connected
                </p>
              </div>
            </div>

            {/* In-Call Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveCall((prev) => ({ ...prev, isMuted: !prev.isMuted }))}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  activeCall.isMuted ? 'bg-error text-on-error' : 'bg-white/20 hover:bg-white/30 text-white'
                }`}
                title={activeCall.isMuted ? 'Unmute' : 'Mute'}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {activeCall.isMuted ? 'mic_off' : 'mic'}
                </span>
              </button>

              <button
                onClick={() => setActiveCall((prev) => ({ ...prev, isVideoOff: !prev.isVideoOff }))}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  activeCall.isVideoOff ? 'bg-error text-on-error' : 'bg-white/20 hover:bg-white/30 text-white'
                }`}
                title={activeCall.isVideoOff ? 'Start Video' : 'Stop Video'}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {activeCall.isVideoOff ? 'videocam_off' : 'videocam'}
                </span>
              </button>

              <button
                onClick={handleEndCall}
                className="px-3 py-1.5 rounded-lg bg-error hover:bg-red-700 text-on-error font-label-md text-label-sm font-semibold flex items-center gap-1 shadow-sm transition-colors"
                title="End Call"
              >
                <span className="material-symbols-outlined text-[16px]">call_end</span>
                <span>End Call</span>
              </button>
            </div>
          </div>
        )}

        {/* CHAT MESSAGE CANVAS WITH AUTOMATIC & USER-AWARE SCROLLING */}
        <div 
          ref={messagesContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 sm:px-space-md lg:px-space-xl py-space-lg space-y-space-md bg-surface min-w-0 relative"
        >
          {/* EMPTY MESSAGES STATE */}
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center min-h-[360px] text-center p-space-lg text-on-surface-variant space-y-space-sm">
              <div className="w-14 h-14 rounded-2xl bg-surface-container-high text-primary flex items-center justify-center shadow-xs">
                <span className="material-symbols-outlined text-[32px]">chat_bubble_outline</span>
              </div>
              <div className="max-w-md space-y-1">
                <h3 className="font-headline-md text-headline-md font-semibold text-on-surface">No messages in this chat</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Start the conversation with <span className="font-medium text-on-surface">{currentChat.title}</span>. Send a message, share files, or start a call using the buttons above.
                </p>
              </div>
            </div>
          )}

          {/* RENDER MESSAGES & CALL EVENTS */}
          {messages.map((msg) => {
            // CALL EVENT IN CONVERSATION TIMELINE (Like WhatsApp)
            if (msg.type === 'call-event') {
              const isMissed = msg.status === 'missed';
              const isVideo = msg.callType === 'video';

              return (
                <div key={msg.id} className="flex justify-center my-2">
                  <div className="bg-surface-container-low border border-surface-container rounded-2xl px-4 py-2.5 shadow-xs flex items-center justify-between gap-4 max-w-md w-full">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isMissed ? 'bg-error-container text-error' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        <span className="material-symbols-outlined text-[18px]">
                          {isMissed ? 'call_missed' : (isVideo ? 'videocam' : 'call')}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-headline-sm text-body-md font-semibold text-on-surface truncate">
                          {msg.title}
                        </p>
                        <p className="font-code-sm text-code-sm text-on-surface-variant flex items-center gap-1.5 flex-wrap">
                          <span>{msg.time}</span>
                          {msg.duration && <span>· {msg.duration}</span>}
                          {msg.participantCount && <span>· {msg.participantCount} participants</span>}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleInitiateCall(msg.callType || 'voice')}
                      className="px-3 py-1 rounded-lg bg-surface-container-highest hover:bg-surface-variant text-primary font-label-sm text-label-sm font-medium flex items-center gap-1 transition-colors flex-shrink-0"
                    >
                      <span className="material-symbols-outlined text-[14px]">call</span>
                      <span>Call again</span>
                    </button>
                  </div>
                </div>
              );
            }

            // ACTIONABLE DECISION CARD
            if (msg.type === 'decision-card') {
              const isResolved = msg.status === 'resolved';
              return (
                <section key={msg.id} className="max-w-xl sm:max-w-2xl mx-auto w-full bg-surface-container-low rounded-2xl p-space-md shadow-xs border border-surface-container-high transition-all">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-surface-container/70 gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[20px]">balance</span>
                      <h2 className="font-headline-sm text-label-md text-on-surface font-semibold">
                        {msg.title}
                      </h2>
                    </div>
                    <span className={`px-2 py-0.5 rounded font-code-sm text-code-sm font-medium ${
                      isResolved ? 'bg-tertiary-fixed text-on-tertiary-fixed' : 'bg-secondary-fixed text-on-secondary-fixed'
                    }`}>
                      {isResolved ? 'Resolved' : 'Requires Engineer Input'}
                    </span>
                  </div>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-3 leading-relaxed">
                    {isResolved 
                      ? '✅ Arbitrated in favor of PostgreSQL + TimescaleDB with JSONB payload fallback for dynamic vendor telemetry.'
                      : msg.summary}
                  </p>
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    <button 
                      onClick={() => setArbitrateModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md text-label-md transition-colors"
                    >
                      Compare Matrix
                    </button>
                    {!isResolved ? (
                      <button 
                        onClick={() => store.updateMessage(selectedChat, msg.id, { status: 'resolved' })}
                        className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container font-label-md text-label-md flex items-center gap-1.5 shadow-xs transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]">gavel</span>
                        <span>Arbitrate Decision</span>
                      </button>
                    ) : (
                      <span className="px-3 py-1.5 rounded-lg bg-surface-container font-code-sm text-code-sm text-primary font-medium flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px] text-emerald-600">check_circle</span>
                        Decision Recorded
                      </span>
                    )}
                  </div>
                </section>
              );
            }

            // ACTIONABLE PROPOSAL CARD
            if (msg.type === 'proposal-card') {
              const isApproved = msg.status === 'approved';
              return (
                <section key={msg.id} className="max-w-xl sm:max-w-2xl mx-auto w-full bg-surface-container-lowest rounded-2xl p-space-md shadow-xs border border-surface-container-high/60 transition-all">
                  <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center font-code-sm text-xs font-bold">
                        ⚡
                      </span>
                      <h2 className="font-headline-sm text-label-md text-on-surface font-semibold">
                        Action Proposal · GitHub Issue
                      </h2>
                    </div>
                    <span className="font-code-sm text-code-sm text-on-surface-variant/70">
                      {msg.issueNumber}
                    </span>
                  </div>
                  <div className="bg-surface-container-low rounded-xl p-3 mb-3 border border-surface-container/60">
                    <p className="font-headline-sm text-body-md font-medium text-on-surface mb-1">
                      {msg.title}
                    </p>
                    <div className="flex items-center gap-3 font-code-sm text-code-sm text-on-surface-variant flex-wrap">
                      <span>Repository: <strong className="text-on-surface font-medium">{msg.repo}</strong></span>
                      <span>Priority: <span className="text-secondary font-medium">{msg.priority}</span></span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      {isApproved ? 'Action executed on GitHub' : 'Requires engineer sign-off'}
                    </span>
                    <div className="flex items-center gap-2">
                      {!isApproved ? (
                        <>
                          <button 
                            onClick={() => store.updateMessage(selectedChat, msg.id, { status: 'rejected' })}
                            className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container font-label-md text-label-sm transition-colors"
                          >
                            Reject
                          </button>
                          <button 
                            onClick={() => store.updateMessage(selectedChat, msg.id, { status: 'approved' })}
                            className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-sm shadow-xs flex items-center gap-1.5 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">check_circle</span>
                            <span>Approve & Execute</span>
                          </button>
                        </>
                      ) : (
                        <span className="px-3 py-1.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-code-sm font-semibold flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[15px]">check</span>
                          Issue Created #841
                        </span>
                      )}
                    </div>
                  </div>
                </section>
              );
            }

            // TASK CHIP
            if (msg.type === 'task-chip') {
              return (
                <div key={msg.id} className="max-w-xl sm:max-w-2xl mx-auto w-full bg-surface-container-low/60 rounded-xl px-3.5 py-2 border border-surface-container flex items-center justify-between gap-3 text-body-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-primary text-[18px] flex-shrink-0">task_alt</span>
                    <span className="text-on-surface font-medium truncate">{msg.title}</span>
                  </div>
                  <button 
                    onClick={() => alert(`Task details: Hypertable compression policy benchmark assigned to ${msg.assignee}.`)}
                    className="text-primary hover:underline font-label-sm text-label-sm font-medium flex-shrink-0"
                  >
                    View
                  </button>
                </div>
              );
            }

            // STANDARD HUMAN OR AGENT MESSAGE
            return (
              <article key={msg.id} className={`flex ${msg.isSelf ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xl sm:max-w-2xl bg-surface-container-lowest rounded-2xl ${msg.isSelf ? 'rounded-tr-xs' : 'rounded-tl-xs'} p-space-md shadow-xs border border-surface-container-high/60 relative group`}>
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <div className="flex items-center gap-2">
                      {msg.isAgent && (
                        <div className="w-6 h-6 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
                          <span className="material-symbols-outlined text-[15px]">terminal</span>
                        </div>
                      )}
                      <span className="font-headline-sm text-label-md text-primary font-semibold">
                        {msg.sender}
                      </span>
                      {msg.role && (
                        <span className="text-on-surface-variant font-normal text-body-sm hidden sm:inline">
                          ({msg.role})
                        </span>
                      )}
                      {msg.agentBadge && (
                        <span className="px-1.5 py-0.2 rounded bg-surface-container font-code-sm text-[10px] text-primary uppercase font-medium">
                          {msg.agentBadge}
                        </span>
                      )}
                    </div>
                    <span className="font-code-sm text-code-sm text-on-surface-variant/70">{msg.time}</span>
                  </div>

                  <p className="font-body-md text-body-md text-on-surface leading-relaxed">{msg.text}</p>

                  {/* Agent progressive disclosure actions */}
                  {msg.isAgent && (
                    <div className="flex items-center justify-between pt-2 mt-2 border-t border-surface-container/60 text-body-sm">
                      <button
                        onClick={() => {
                          setDrawerTab('activity');
                          setIsDrawerOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary font-label-sm text-label-sm transition-colors group"
                      >
                        <span className="material-symbols-outlined text-[15px] text-primary group-hover:scale-110 transition-transform">insights</span>
                        <span>View activity & evaluation</span>
                      </button>
                      <button
                        onClick={() => alert('Task added to Jira backlog.')}
                        className="inline-flex items-center gap-1 text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm transition-colors"
                      >
                        <span className="material-symbols-outlined text-[15px]">add_task</span>
                        <span>Create task</span>
                      </button>
                    </div>
                  )}

                  {msg.isSelf && (
                    <div className="flex items-center justify-end gap-1 mt-1 text-on-surface-variant">
                      <span className="material-symbols-outlined text-[16px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                        done_all
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}

          {/* AI WORKING INDICATOR */}
          {isAiWorking && (
            <div className="flex justify-start items-center gap-2 py-1">
              <div className="bg-surface-container-lowest rounded-full px-3.5 py-1.5 shadow-xs border border-surface-container-high/60 flex items-center gap-2 text-on-surface-variant font-body-sm text-body-sm">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span>AI agents are working...</span>
                <span className="flex items-center gap-0.5">
                  <span className="w-1 h-1 rounded-full bg-on-surface-variant/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-1 rounded-full bg-on-surface-variant/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-1 rounded-full bg-on-surface-variant/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
              </div>
            </div>
          )}

          {/* Dummy element for auto-scroll anchoring */}
          <div ref={messagesEndRef} className="h-1" />
        </div>

        {/* FLOATING "NEW MESSAGES ↓" PILL (Shown when user has intentionally scrolled up) */}
        {hasUnreadBelow && (
          <button
            onClick={() => scrollToBottom('smooth')}
            className="absolute bottom-20 right-6 sm:right-10 z-30 bg-primary text-on-primary px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 font-label-md text-label-sm hover:bg-primary-container transition-all animate-bounce"
            title="Jump to latest message"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
            <span>New messages</span>
          </button>
        )}

        {/* ULTRA-CLEAN MESSAGE COMPOSER */}
        <footer className="flex-shrink-0 bg-surface-container-lowest p-3 sm:p-space-sm border-t border-surface-container-high/60 z-20 min-w-0">
          <form 
            onSubmit={handleSendMessage} 
            className="flex items-center gap-2 bg-surface-container-low rounded-2xl px-3 py-1.5 focus-within:bg-surface-container-lowest focus-within:ring-2 focus-within:ring-primary/20 border border-surface-container transition-all"
          >
            {/* Attachment Button */}
            <button 
              type="button" 
              className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors flex-shrink-0" 
              title="Add attachment"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
            </button>

            {/* Mention Button */}
            <button 
              type="button" 
              onClick={() => setMessageInput((prev) => prev + (currentChat.agents[0] ? `@${currentChat.agents[0].name} ` : '@'))}
              className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors flex-shrink-0" 
              title="Mention member or agent"
            >
              <span className="material-symbols-outlined text-[19px]">alternate_email</span>
            </button>

            {/* Text Input */}
            <textarea
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              className="w-full bg-transparent border-0 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 resize-none focus:outline-none min-h-[36px] max-h-32 py-1.5"
              placeholder={`Message ${currentChat.title}...`}
              rows={1}
            />

            {/* Voice Input */}
            <button 
              type="button" 
              className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors flex-shrink-0"
              title="Voice note"
            >
              <span className="material-symbols-outlined text-[20px]">mic</span>
            </button>

            {/* Send Button */}
            <button 
              type="submit" 
              disabled={!messageInput.trim()}
              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${
                messageInput.trim()
                  ? 'bg-primary text-on-primary hover:bg-primary-container shadow-xs cursor-pointer'
                  : 'bg-surface-container text-on-surface-variant/40 cursor-not-allowed'
              }`}
              title="Send message (Enter)"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </form>
        </footer>

        {/* FLOATING PICTURE-IN-PICTURE FOR MINIMIZED VIDEO CALL */}
        {activeCall && activeCall.type === 'video' && isCallMinimized && (
          <GroupVideoCallStage
            chat={currentChat}
            invitedParticipantIds={selectedCallMembers}
            onEndCall={handleEndVideoCall}
            isMinimized={true}
            setIsMinimized={setIsCallMinimized}
          />
        )}
      </>
    )}
  </section>

      {/* 3. CONVERSATION-SCOPED DETAILS & ACTIVITY PANEL (RIGHT DRAWER) */}
      {isDrawerOpen && (
        <>
          {/* Backdrop on smaller screens */}
          <div
            onClick={() => setIsDrawerOpen(false)}
            className="fixed inset-0 bg-black/20 z-30 xl:hidden pl-[68px]"
            aria-hidden="true"
          />

          <aside className="w-[330px] sm:w-[370px] xl:w-[380px] max-w-[calc(100vw-68px)] flex-shrink-0 bg-surface-container-lowest h-full overflow-y-auto flex flex-col border-l border-surface-container-high/60 shadow-xl xl:shadow-none z-40 fixed xl:relative right-0 top-0 bottom-0 transition-all duration-300">
            {/* Drawer Header with Dual Tabs */}
            <div className="p-3 border-b border-surface-container-low flex items-center justify-between bg-surface-container-lowest sticky top-0 z-10">
              <div className="flex items-center gap-1 bg-surface-container p-0.5 rounded-lg overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setDrawerTab('info')}
                  className={`px-2.5 py-1 rounded-md font-label-md text-label-md transition-all flex items-center gap-1 whitespace-nowrap ${
                    drawerTab === 'info'
                      ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">group</span>
                  <span>Squad Info</span>
                </button>
                <button
                  onClick={() => setDrawerTab('activity')}
                  className={`px-2.5 py-1 rounded-md font-label-md text-label-md transition-all flex items-center gap-1 whitespace-nowrap ${
                    drawerTab === 'activity'
                      ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px] text-primary">insights</span>
                  <span>AI Activity</span>
                </button>
                <button
                  onClick={() => setDrawerTab('agents')}
                  className={`px-2.5 py-1 rounded-md font-label-md text-label-md transition-all flex items-center gap-1 whitespace-nowrap ${
                    drawerTab === 'agents'
                      ? 'bg-surface-container-lowest text-on-surface font-semibold shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px] text-secondary">smart_toy</span>
                  <span>AGENTS</span>
                </button>
              </div>

              <button 
                onClick={() => setIsDrawerOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                title="Close panel"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>

            {/* TAB 1: SQUAD INFO & DYNAMIC MEMBERS */}
            {drawerTab === 'info' && (
              <div className="p-space-md space-y-space-lg flex-1">
                {/* Squad Overview */}
                <div className="flex flex-col items-center text-center pb-space-sm border-b border-surface-container">
                  <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-on-primary shadow-xs mb-2">
                    <span className="material-symbols-outlined text-[30px]">{currentChat.icon}</span>
                  </div>
                  <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">{currentChat.title}</h3>
                  <p className="font-code-sm text-[11px] text-on-surface-variant mt-0.5">
                    {currentChat.type === 'group' ? `Created by ${currentChat.createdBy} · ${currentChat.createdAt}` : 'Direct Conversation'}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 max-w-xs">
                    {currentChat.description}
                  </p>

                  {/* Dynamic Member Count Summary */}
                  {currentChat.type === 'group' && (
                    <div className="grid grid-cols-3 gap-2 w-full mt-3 pt-3 border-t border-surface-container">
                      <div className="bg-surface-container-low p-2 rounded-lg text-center">
                        <span className="font-code-md text-label-md text-primary font-bold">
                          {currentChat.humans.length + currentChat.agents.length}
                        </span>
                        <p className="font-code-sm text-[10px] text-on-surface-variant">Total Members</p>
                      </div>
                      <div className="bg-surface-container-low p-2 rounded-lg text-center">
                        <span className="font-code-md text-label-md text-secondary font-bold">
                          {currentChat.humans.length}
                        </span>
                        <p className="font-code-sm text-[10px] text-on-surface-variant">Humans</p>
                      </div>
                      <div className="bg-surface-container-low p-2 rounded-lg text-center">
                        <span className="font-code-md text-label-md text-tertiary font-bold">
                          {currentChat.agents.length}
                        </span>
                        <p className="font-code-sm text-[10px] text-on-surface-variant">AI Agents</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* HUMAN MEMBERS SECTION */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold">
                      Human Members ({currentChat.humans.length})
                    </h4>
                    {currentChat.type === 'group' && (
                      <button
                        onClick={() => setAddMemberModal(true)}
                        className="text-primary hover:underline font-label-sm text-label-sm font-medium flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[15px]">person_add</span>
                        <span>Add Member</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {currentChat.humans.map((member) => (
                      <div 
                        key={member.id}
                        className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container/70 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative flex-shrink-0">
                            <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-headline-sm text-xs font-semibold">
                              {member.avatar}
                            </div>
                            {member.online && (
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-container-lowest" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">
                                {member.name}
                              </span>
                              {member.isSelf && (
                                <span className="font-body-sm text-[10px] text-on-surface-variant/80 font-normal">
                                  (You)
                                </span>
                              )}
                              {member.isAdmin && (
                                <span className="px-1.5 py-0.2 rounded bg-surface-container-high text-primary font-code-sm text-[9px] font-semibold">
                                  Admin
                                </span>
                              )}
                            </div>
                            <p className="font-body-sm text-[11px] text-on-surface-variant truncate">{member.role}</p>
                          </div>
                        </div>

                        {/* Member Action Controls */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => startActiveCall('voice', [member.name])}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                            title={`Call ${member.name}`}
                          >
                            <span className="material-symbols-outlined text-[16px]">call</span>
                          </button>
                          <button
                            onClick={() => startActiveCall('video', [member.name])}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                            title={`Video call ${member.name}`}
                          >
                            <span className="material-symbols-outlined text-[16px]">videocam</span>
                          </button>
                          <button
                            onClick={() => {
                              setMessageInput(`@${member.name} `);
                            }}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                            title={`Message ${member.name}`}
                          >
                            <span className="material-symbols-outlined text-[16px]">chat</span>
                          </button>
                          
                          {/* Admin management actions */}
                          {!member.isSelf && (
                            <button
                              onClick={() => {
                                if (window.confirm(`Remove ${member.name} from group?`)) {
                                  store.removeHumanMember(selectedChat, member.id);
                                }
                              }}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-error-container hover:text-error transition-colors"
                              title={`Remove ${member.name}`}
                            >
                              <span className="material-symbols-outlined text-[16px]">person_remove</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI SQUAD MEMBERS SECTION (Clearly distinguished) */}
                {currentChat.agents.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold">
                        AI Squad Members ({currentChat.agents.length})
                      </h4>
                      <span className="px-2 py-0.5 rounded bg-surface-container text-primary font-code-sm text-[10px] font-medium">
                        Autonomous
                      </span>
                    </div>

                    <div className="space-y-2">
                      {currentChat.agents.map((agent) => (
                        <div 
                          key={agent.id}
                          className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container/70 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
                              <span className="material-symbols-outlined text-[18px]">{agent.icon}</span>
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-headline-sm text-label-md text-on-surface font-semibold truncate">
                                  {agent.name}
                                </span>
                                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              </div>
                              <p className="font-body-sm text-[11px] text-on-surface-variant truncate">{agent.role}</p>
                              <span className="font-code-sm text-[9px] text-secondary font-medium block truncate">
                                {agent.permissions}
                              </span>
                            </div>
                          </div>

                          {/* Agent-specific actions */}
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              onClick={() => {
                                setDrawerTab('activity');
                              }}
                              className="px-2 py-1 rounded bg-surface-container-high hover:bg-surface-container text-primary font-label-sm text-[11px] transition-colors"
                              title="Inspect Agent Activity & Telemetry"
                            >
                              Activity
                            </button>
                            <button
                              onClick={() => setAgentConfigModal(agent)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
                              title="Agent Permissions"
                            >
                              <span className="material-symbols-outlined text-[16px]">settings</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* CONNECTED MCP TOOLS SECTION */}
                {currentChat.tools?.length > 0 && (
                  <div>
                    <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold mb-2">
                      Connected Tools ({currentChat.tools.length})
                    </h4>
                    <div className="space-y-2">
                      {currentChat.tools.map((tool) => (
                        <div 
                          key={tool.id}
                          className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container/70 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded bg-surface-container-lowest flex items-center justify-center text-primary shadow-xs">
                              <span className="material-symbols-outlined text-[16px]">{tool.icon}</span>
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-body-sm text-on-surface truncate">{tool.name}</p>
                              <p className="font-code-sm text-[10px] text-on-surface-variant truncate">{tool.desc}</p>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px] font-semibold">
                            {tool.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: AI ACTIVITY & TELEMETRY */}
            {drawerTab === 'activity' && (
              <div className="p-space-md space-y-space-md flex-1">
                {/* Active Orchestration Status */}
                <div className="p-space-sm rounded-xl bg-surface-container-low border border-surface-container">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-headline-sm text-body-sm font-semibold text-on-surface flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Active Orchestration Session
                    </span>
                    <span className="font-code-sm text-[10px] text-primary bg-surface-container px-2 py-0.5 rounded">
                      #sess-402
                    </span>
                  </div>
                  <div className="font-body-sm text-body-sm text-on-surface-variant space-y-1">
                    <p><strong className="text-on-surface">Topic:</strong> Database Architecture & Ingest</p>
                    <p><strong className="text-on-surface">Intent:</strong> Technical Consensus</p>
                    <p><strong className="text-on-surface">Tone:</strong> High-Precision Analytical</p>
                    <p><strong className="text-on-surface">Intervention:</strong> Autonomous Deliberation Active</p>
                  </div>
                </div>

                {/* Routing Flow Trace */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider">
                      Flow Trace & Routing
                    </h4>
                    <button
                      onClick={() => setShowReasoningModal(true)}
                      className="text-primary hover:underline font-label-sm text-label-sm flex items-center gap-0.5"
                    >
                      <span>Full Trace</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </button>
                  </div>

                  <div className="space-y-2 relative before:absolute before:top-2 before:bottom-2 before:left-3.5 before:w-0.5 before:bg-surface-container">
                    <div className="flex items-start gap-2.5 relative">
                      <div className="w-7 h-7 rounded-full bg-surface-container-high text-primary flex items-center justify-center flex-shrink-0 z-10">
                        <span className="material-symbols-outlined text-[14px]">person</span>
                      </div>
                      <div className="min-w-0 flex-1 bg-surface-container-low p-2 rounded-lg border border-surface-container text-body-sm">
                        <p className="font-semibold text-on-surface">Human Query Trigger</p>
                        <p className="text-on-surface-variant text-[11px]">Sachin Varma initiated ingest architecture discussion.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 relative">
                      <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0 z-10">
                        <span className="material-symbols-outlined text-[14px]">bolt</span>
                      </div>
                      <div className="min-w-0 flex-1 bg-surface-container-low p-2 rounded-lg border border-surface-container text-body-sm">
                        <p className="font-semibold text-on-surface">Conversation Intelligence Routing</p>
                        <p className="text-on-surface-variant text-[11px]">Routed to Tech Lead Agent (Permanent Squad Member).</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 relative">
                      <div className="w-7 h-7 rounded-full bg-secondary text-on-secondary flex items-center justify-center flex-shrink-0 z-10">
                        <span className="material-symbols-outlined text-[14px]">call_split</span>
                      </div>
                      <div className="min-w-0 flex-1 bg-surface-container-low p-2 rounded-lg border border-surface-container text-body-sm">
                        <p className="font-semibold text-on-surface">Specialist Activated</p>
                        <p className="text-on-surface-variant text-[11px]">Data Architect requested for schema variability (Session #402).</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 relative">
                      <div className="w-7 h-7 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center flex-shrink-0 z-10">
                        <span className="material-symbols-outlined text-[14px]">extension</span>
                      </div>
                      <div className="min-w-0 flex-1 bg-surface-container-low p-2 rounded-lg border border-surface-container text-body-sm">
                        <p className="font-semibold text-on-surface">MCP Action Proposal</p>
                        <p className="text-on-surface-variant text-[11px]">GitHub Issue #841 drafted for benchmark validation.</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* MCP Tool Execution Logs */}
                <div>
                  <h4 className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider mb-2">
                    MCP Tool Executions
                  </h4>
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container flex items-center justify-between text-body-sm">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[18px]">database</span>
                        <div>
                          <p className="font-medium text-on-surface text-[12px]">PostgreSQL MCP</p>
                          <p className="text-on-surface-variant text-[10px]">hypertable_compression_explain</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px] font-semibold">
                        200 OK · 18ms
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container flex items-center justify-between text-body-sm">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[18px]">code_blocks</span>
                        <div>
                          <p className="font-medium text-on-surface text-[12px]">GitHub MCP Server</p>
                          <p className="text-on-surface-variant text-[10px]">create_issue (#GH-841)</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px] font-semibold">
                        Ready
                      </span>
                    </div>
                  </div>
                </div>

                {/* Telemetry & Metrics */}
                <div>
                  <h4 className="font-headline-sm text-label-md text-on-surface font-semibold uppercase tracking-wider mb-2">
                    System Telemetry & Evaluation
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container">
                      <span className="font-code-md text-label-md text-primary font-bold">14k/s</span>
                      <p className="font-code-sm text-[10px] text-on-surface-variant mt-0.5">Ingest Evaluation</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container">
                      <span className="font-code-md text-label-md text-secondary font-bold">&lt;22ms</span>
                      <p className="font-code-sm text-[10px] text-on-surface-variant mt-0.5">P99 Query Latency</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container">
                      <span className="font-code-md text-label-md text-tertiary font-bold">42%</span>
                      <p className="font-code-sm text-[10px] text-on-surface-variant mt-0.5">Consensus Delta</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container">
                      <span className="font-code-md text-label-md text-primary font-bold">342ms</span>
                      <p className="font-code-sm text-[10px] text-on-surface-variant mt-0.5">Deliberation Time</p>
                    </div>
                  </div>
                </div>

                {/* Security Spec */}
                <div className="p-space-sm rounded-lg bg-surface-container text-body-sm font-code-sm text-[11px] text-on-surface-variant space-y-1">
                  <div className="flex items-center gap-1.5 text-primary font-semibold">
                    <span className="material-symbols-outlined text-[14px]">lock</span>
                    <span>Zero-Retention Mode Active</span>
                  </div>
                  <p>In-memory orchestration scratchpad. End-to-end encrypted tenant transit.</p>
                </div>
              </div>
            )}

            {/* TAB 3: AGENTS SELECTOR & DIRECTORY */}
            {drawerTab === 'agents' && (
              <div className="p-space-md space-y-space-md flex-1 overflow-y-auto">
                <div className="flex items-center justify-between pb-space-xs border-b border-surface-container">
                  <div>
                    <h4 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                      AI Agent Selector
                    </h4>
                    <p className="font-body-sm text-[11px] text-on-surface-variant">
                      Select an agent to prompt, configure permissions, or invite to call session.
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px] font-semibold flex-shrink-0">
                    {currentChat.agents.length} Active
                  </span>
                </div>

                {/* Squad Active Agents */}
                <div className="space-y-space-xs">
                  <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline font-semibold">
                    Squad Agents ({currentChat.agents.length})
                  </span>

                  {currentChat.agents.map((agent) => (
                    <div
                      key={agent.id}
                      className="p-space-sm rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container transition-all flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0 shadow-xs">
                            <span className="material-symbols-outlined text-[20px]">{agent.icon}</span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h5 className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">
                                {agent.name}
                              </h5>
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                            </div>
                            <p className="font-body-sm text-[11px] text-on-surface-variant truncate">{agent.role}</p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-surface-container-high text-primary font-code-sm text-[10px] font-medium flex-shrink-0">
                          {agent.status}
                        </span>
                      </div>

                      {/* Permissions Tag */}
                      <div className="p-1.5 rounded bg-surface-container text-code-sm text-[10px] text-on-surface-variant flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px] text-secondary">vpn_key</span>
                        <span className="truncate">{agent.permissions}</span>
                      </div>

                      {/* Agent Action Controls */}
                      <div className="grid grid-cols-3 gap-1 pt-1 border-t border-surface-container/60 text-label-sm font-label-sm">
                        <button
                          onClick={() => {
                            setMessageInput(`@${agent.name} `);
                          }}
                          className="py-1 px-2 rounded bg-surface-container-lowest hover:bg-surface-variant text-primary font-medium flex items-center justify-center gap-1 transition-colors border border-surface-container"
                          title={`Prompt ${agent.name}`}
                        >
                          <span className="material-symbols-outlined text-[14px]">alternate_email</span>
                          <span>Prompt</span>
                        </button>
                        <button
                          onClick={() => setAgentConfigModal(agent)}
                          className="py-1 px-2 rounded bg-surface-container-lowest hover:bg-surface-variant text-on-surface font-medium flex items-center justify-center gap-1 transition-colors border border-surface-container"
                          title="Configure Agent"
                        >
                          <span className="material-symbols-outlined text-[14px]">settings</span>
                          <span>Config</span>
                        </button>
                        <button
                          onClick={() => startActiveCall('voice', [agent.name])}
                          className="py-1 px-2 rounded bg-surface-container-lowest hover:bg-surface-variant text-secondary font-medium flex items-center justify-center gap-1 transition-colors border border-surface-container"
                          title="Invite to Call"
                        >
                          <span className="material-symbols-outlined text-[14px]">call</span>
                          <span>Call</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Available Specialist Agents Directory */}
                <div className="space-y-space-xs pt-space-xs border-t border-surface-container">
                  <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline font-semibold">
                    Available Specialists Directory
                  </span>
                  {[
                    { id: 'a-infra', name: 'Infra Ops Agent', role: 'Kubernetes Cluster Coordinator', icon: 'deployed_code', status: 'Available', permissions: 'Kubernetes MCP' },
                    { id: 'a-sentinel', name: 'Sentinel Agent', role: 'Zero-Trust Policy Enforcer', icon: 'security', status: 'Guarding', permissions: 'KMS Vault MCP' },
                    { id: 'a-token', name: 'Design Token Bot', role: 'Figma Synchronizer', icon: 'palette', status: 'Idle', permissions: 'Figma MCP' }
                  ].map((spec) => (
                    <div
                      key={spec.id}
                      className="p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container/70 flex items-center justify-between gap-2 transition-all"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface flex items-center justify-center flex-shrink-0">
                          <span className="material-symbols-outlined text-[18px]">{spec.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">{spec.name}</p>
                          <p className="font-code-sm text-[10px] text-on-surface-variant truncate">{spec.role}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setMessageInput(`@${spec.name} `);
                        }}
                        className="px-2.5 py-1 rounded bg-primary text-on-primary font-label-sm text-[11px] font-semibold flex items-center gap-1 shadow-xs hover:bg-primary-container transition-colors flex-shrink-0"
                      >
                        <span className="material-symbols-outlined text-[13px]">add</span>
                        <span>Select</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </>
      )}

      {/* MODAL: GROUP CALL PARTICIPANT SELECTION (Strictly scoped to current group) */}
      {groupCallModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-2xl border border-surface-container-high space-y-space-md">
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">
                  {pendingCallType === 'video' ? 'videocam' : 'call'}
                </span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Start Group {pendingCallType === 'video' ? 'Video' : 'Voice'} Call
                </h3>
              </div>
              <button 
                onClick={() => setGroupCallModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>

            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Invite members from <strong className="text-on-surface font-semibold">{currentChat.title}</strong> to this call:
            </p>

            {/* Scoped Member Checkbox List */}
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {currentChat.humans.map((member) => {
                const isSelected = selectedCallMembers.includes(member.id);
                return (
                  <label 
                    key={member.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected 
                        ? 'bg-primary-container/10 border-primary text-on-surface' 
                        : 'bg-surface-container-low border-surface-container text-on-surface-variant'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-xs font-semibold">
                        {member.avatar}
                      </div>
                      <div>
                        <p className="font-headline-sm text-body-sm font-semibold">{member.name}</p>
                        <p className="font-code-sm text-[10px] text-on-surface-variant">{member.role}</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedCallMembers((prev) => [...prev, member.id]);
                        } else {
                          setSelectedCallMembers((prev) => prev.filter((id) => id !== member.id));
                        }
                      }}
                      className="w-4 h-4 rounded text-primary focus:ring-primary"
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-surface-container">
              <button
                onClick={() => setGroupCallModal(false)}
                className="px-3.5 py-1.5 rounded-lg bg-surface-container text-on-surface font-label-md text-label-md"
              >
                Cancel
              </button>
              <button
                disabled={selectedCallMembers.length === 0}
                onClick={() => {
                  const selectedNames = currentChat.humans
                    .filter((h) => selectedCallMembers.includes(h.id))
                    .map((h) => h.name);
                  startActiveCall(pendingCallType, selectedNames);
                }}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors disabled:opacity-50"
              >
                Start Call ({selectedCallMembers.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD MEMBER TO GROUP */}
      {addMemberModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form 
            onSubmit={handleAddMemberSubmit}
            className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-2xl border border-surface-container-high space-y-space-md"
          >
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">person_add</span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Add Member to Group
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setAddMemberModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-label-md text-label-sm text-on-surface-variant block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="e.g. Maya Chen"
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container text-body-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="font-label-md text-label-sm text-on-surface-variant block mb-1">
                  Engineering Role
                </label>
                <input
                  type="text"
                  required
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  placeholder="e.g. Sensor Pipeline Engineer"
                  className="w-full px-3 py-2 rounded-lg bg-surface-container-low border border-surface-container text-body-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-surface-container">
              <button
                type="button"
                onClick={() => setAddMemberModal(false)}
                className="px-3.5 py-1.5 rounded-lg bg-surface-container text-on-surface font-label-md text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors"
              >
                Add to Squad
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: REASONING TRACE */}
      {showReasoningModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-2xl border border-surface-container-high space-y-space-md">
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">account_tree</span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Deliberation Flow Trace
                </h3>
              </div>
              <button 
                onClick={() => setShowReasoningModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>
            <div className="space-y-2 text-body-sm text-on-surface font-code-sm bg-surface-container-low p-space-md rounded-xl max-h-64 overflow-y-auto">
              <p className="text-primary font-semibold">1. Telemetry Ingest Analysis:</p>
              <p className="text-on-surface-variant">14,000 packets/sec = ~28 MB/sec burst bandwidth across edge CAN bus.</p>
              <p className="text-primary font-semibold pt-1">2. Transactional Consistency Verification:</p>
              <p className="text-on-surface-variant">PostgreSQL TimescaleDB hypertable chunking handles 15k/sec with zero loss and 90-day retention policies.</p>
              <p className="text-primary font-semibold pt-1">3. Schema Resilience Recommendation:</p>
              <p className="text-on-surface-variant">Wrap variable sensor fields in typed JSONB columns; strict columns for timestamp, vehicle_id, acceleration_vector.</p>
            </div>
            <div className="flex justify-end pt-2">
              <button 
                onClick={() => setShowReasoningModal(false)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors"
              >
                Close Trace
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ARBITRATE ARCHITECTURE */}
      {arbitrateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-xl w-full p-space-lg shadow-2xl border border-surface-container-high space-y-space-md">
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">gavel</span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Consensus Matrix: TimescaleDB vs MongoDB
                </h3>
              </div>
              <button 
                onClick={() => setArbitrateModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container">
                <h4 className="font-headline-sm text-primary font-bold mb-1">TimescaleDB</h4>
                <ul className="list-disc pl-4 space-y-1 text-on-surface-variant text-[12px]">
                  <li>ACID transactional safety for crash verification</li>
                  <li>Native hypertable compression (85% footprint reduction)</li>
                  <li>Roll-over window aggregation functions</li>
                </ul>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container">
                <h4 className="font-headline-sm text-secondary font-bold mb-1">MongoDB</h4>
                <ul className="list-disc pl-4 space-y-1 text-on-surface-variant text-[12px]">
                  <li>Dynamic nested document schema</li>
                  <li>Zero-migration firmware schema evolutions</li>
                  <li>Native horizontal sharding</li>
                </ul>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-surface-container">
              <button 
                onClick={() => setArbitrateModal(false)}
                className="px-3.5 py-1.5 rounded-lg bg-surface-container text-on-surface font-label-md"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  const decisionMsg = currentChat.messages.find((m) => m.type === 'decision-card');
                  if (decisionMsg) {
                    store.updateMessage(selectedChat, decisionMsg.id, { status: 'resolved' });
                  }
                  setArbitrateModal(false);
                }}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md shadow-xs hover:bg-primary-container transition-colors"
              >
                Confirm TimescaleDB Choice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SECURITY & ENCRYPTION */}
      {showSecurityModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-2xl border border-surface-container-high space-y-space-md">
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">verified_user</span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Security & Data Privacy
                </h3>
              </div>
              <button 
                onClick={() => setShowSecurityModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>
            <div className="space-y-2.5 text-body-sm text-on-surface">
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <p className="font-semibold text-primary">Zero-Retention Orchestration</p>
                <p className="text-on-surface-variant text-[12px]">Agent reasoning traces are maintained ephemerally in-memory and discarded post-deliberation.</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <p className="font-semibold text-primary">End-to-End Encryption (E2EE)</p>
                <p className="text-on-surface-variant text-[12px]">Messages and MCP payloads transit over TLS 1.3 with ChaCha20-Poly1305 forward secrecy.</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <p className="font-semibold text-primary">Data Residency</p>
                <p className="text-on-surface-variant text-[12px]">Processing restricted to Mumbai Central (IN-South) sovereign enclave.</p>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button 
                onClick={() => setShowSecurityModal(false)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURE AGENT */}
      {agentConfigModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-space-lg shadow-2xl border border-surface-container-high space-y-space-md">
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">{agentConfigModal.icon}</span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  {agentConfigModal.name}
                </h3>
              </div>
              <button 
                onClick={() => setAgentConfigModal(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>
            <div className="space-y-3 text-body-sm text-on-surface">
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <p className="font-semibold text-on-surface">Autonomous Capabilities</p>
                <p className="text-on-surface-variant text-[12px]">{agentConfigModal.role}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <p className="font-semibold text-on-surface">Assigned MCP Toolsets</p>
                <p className="text-secondary font-code-sm text-[12px]">{agentConfigModal.permissions}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <p className="font-semibold text-on-surface">Current Status</p>
                <span className="px-2 py-0.5 rounded bg-surface-container font-code-sm text-xs text-primary font-medium">
                  {agentConfigModal.status}
                </span>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button 
                onClick={() => setAgentConfigModal(null)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs hover:bg-primary-container transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
