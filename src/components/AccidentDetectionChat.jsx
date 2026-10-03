import React, { useState } from 'react';

export default function AccidentDetectionChat({ onNavigateCalls }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [activeTopNav, setActiveTopNav] = useState('chat');
  const [selectedChat, setSelectedChat] = useState('accident-detection');
  const [mcpApproved, setMcpApproved] = useState(false);
  const [showReasoningModal, setShowReasoningModal] = useState(false);
  const [arbitrateModal, setArbitrateModal] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [extraMessages, setExtraMessages] = useState([]);

  const chats = [
    {
      id: 'accident-detection',
      title: 'Accident Detection Team',
      time: '10:42 AM',
      unread: true,
      badge: '3 AI agents active',
      preview: 'Telemetry pipeline alert resolved: sensor quorum restored.',
      icon: 'warning',
      isWarning: true
    },
    {
      id: 'core-platform',
      title: 'Core Platform Squad',
      time: '09:15 AM',
      preview: 'Elena: Merged migration scripts for tenant isolation cluster.',
      icon: 'dns'
    },
    {
      id: 'frontend-arch',
      title: 'Frontend Architecture',
      time: 'Yesterday',
      preview: 'Design token validation workflow benchmark passed.',
      icon: 'devices'
    },
    {
      id: 'rahul-ai',
      title: 'Rahul (AI assist)',
      time: 'Yesterday',
      preview: 'Reviewing your PR on MCP streaming backpressure.',
      icon: 'account_circle',
      online: true
    },
    {
      id: 'security-room',
      title: 'Security & Compliance Room',
      time: 'Mon',
      preview: 'Auditor credential rotation scheduled for 02:00 UTC.',
      icon: 'lock'
    }
  ];

  const handleSendMessage = (e) => {
    e?.preventDefault();
    if (!messageInput.trim()) return;

    const newMsg = {
      id: Date.now(),
      sender: 'Sachin Varma',
      role: 'Staff Eng · Systems',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: messageInput.trim(),
      isSelf: true
    };

    setExtraMessages((prev) => [...prev, newMsg]);
    setMessageInput('');

    // Trigger realistic AI deliberation response after short delay if mentioning agent
    if (messageInput.toLowerCase().includes('@') || messageInput.toLowerCase().includes('agent') || messageInput.toLowerCase().includes('timescale') || messageInput.toLowerCase().includes('mongo')) {
      setTimeout(() => {
        const aiResponse = {
          id: Date.now() + 1,
          sender: 'Tech Lead Agent',
          role: 'Autonomous Deliberation Node',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text: `Acknowledged context: "${newMsg.text.slice(0, 50)}...". Telemetry cluster parameters are within nominal tolerance. Benchmarks queued via MCP runner.`,
          isAgent: true,
          agentBadge: 'Permanent Squad'
        };
        setExtraMessages((prev) => [...prev, aiResponse]);
      }, 1200);
    }
  };

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden">
      {/* 1. CHATS SIDEBAR (320px) */}
      <aside className="w-[320px] flex-shrink-0 bg-surface-container-lowest h-full border-r border-surface-container-high/60 flex flex-col z-30 shadow-[0_1px_8px_rgba(0,0,0,0.02)]">
        {/* Chats Header & Search */}
        <div className="p-space-md flex flex-col gap-space-sm bg-surface-container-lowest border-b border-surface-container-low">
          <div className="flex items-center justify-between">
            <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Chats</span>
            <div className="flex items-center gap-space-xs">
              <button 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                title="Filter / More"
              >
                <span className="material-symbols-outlined text-[20px]">tune</span>
              </button>
              <button 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                title="New Conversation or Squad"
              >
                <span className="material-symbols-outlined text-[20px]">edit_square</span>
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex items-center gap-space-xs px-space-sm py-1.5 rounded-lg bg-surface-container-low">
            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">search</span>
            <input
              className="w-full bg-transparent border-0 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              placeholder="Search or start new chat"
              type="text"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 pt-space-xs overflow-x-auto no-scrollbar">
            {['all', 'unread', 'groups', 'private'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-2.5 py-1 rounded-full font-label-sm text-label-sm whitespace-nowrap capitalize transition-colors ${
                  activeTab === tab
                    ? 'bg-primary-container text-on-primary font-semibold'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto px-space-xs py-space-xs space-y-space-xs">
          {chats.map((chat) => {
            const isSelected = selectedChat === chat.id;
            return (
              <div
                key={chat.id}
                onClick={() => setSelectedChat(chat.id)}
                className={`flex items-start gap-space-sm p-space-sm rounded-lg cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-surface-container text-on-surface border-l-2 border-primary shadow-sm'
                    : 'hover:bg-surface-container-low text-on-surface'
                }`}
              >
                <div className="relative flex-shrink-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      chat.isWarning
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container-high text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{chat.icon}</span>
                  </div>
                  {chat.online && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-tertiary-fixed border border-surface-container-lowest" />
                  )}
                  {chat.isWarning && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-tertiary-fixed border border-surface-container-lowest" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="font-headline-sm text-label-md text-on-surface truncate font-medium">
                      {chat.title}
                    </span>
                    <span className="font-code-sm text-code-sm text-on-surface-variant">{chat.time}</span>
                  </div>

                  {chat.badge && (
                    <div className="flex items-center gap-1 mb-1">
                      <span className="px-1.5 py-0.5 rounded bg-surface-variant font-code-sm text-code-sm text-on-surface-variant">
                        {chat.badge}
                      </span>
                    </div>
                  )}

                  <p className="font-body-sm text-body-sm text-on-surface-variant truncate">{chat.preview}</p>
                </div>

                {chat.unread && (
                  <span className="w-2 h-2 rounded-full bg-secondary self-center flex-shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* 2. MAIN WORKSPACE / CHAT COLUMN */}
      <section className="flex flex-col flex-1 h-full min-w-0 bg-surface relative">
        {/* TOP BAR: CONVERSATION META & CONTROLS */}
        <header className="flex-shrink-0 bg-surface-container-lowest px-space-md py-space-sm border-b border-surface-container-high/60 shadow-[0_1px_3px_rgba(43,58,74,0.03)] z-20 flex items-center justify-between">
          <div className="flex items-center gap-space-sm min-w-0">
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-sm text-on-primary">
                <span className="material-symbols-outlined text-[20px]">e911_emergency</span>
              </div>
              <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded-full bg-secondary text-on-secondary font-label-sm text-[9px] tracking-tight font-semibold">
                3 AI
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-headline-sm text-headline-sm text-on-surface truncate font-semibold">
                  Accident Detection Team
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-[10px] flex items-center gap-1">
                  <span className="material-symbols-outlined text-[12px] text-tertiary-fixed-dim">verified_user</span>
                  Server-processed AI
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-[10px] hidden xl:inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixed-dim" />
                  E2EE Active
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                8 participants · <span className="font-medium text-primary">3 AI agents active</span> · 2 MCP toolsets connected
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button 
              aria-label="Search conversation" 
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">search</span>
            </button>
            <button 
              onClick={onNavigateCalls}
              aria-label="Start audio call" 
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              title="Start Audio Call"
            >
              <span className="material-symbols-outlined text-[20px]">call</span>
            </button>
            <button 
              onClick={onNavigateCalls}
              aria-label="Start video call" 
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              title="Start Video Call"
            >
              <span className="material-symbols-outlined text-[20px]">videocam</span>
            </button>
            <button
              onClick={() => setIsDrawerOpen(!isDrawerOpen)}
              aria-label="Toggle group intelligence drawer"
              className={`h-9 px-3 rounded-lg font-label-md text-label-md flex items-center gap-1.5 transition-colors ${
                isDrawerOpen
                  ? 'bg-primary-container text-on-primary font-semibold shadow-sm'
                  : 'bg-surface-container-high text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">info</span>
              <span className="hidden sm:inline">Squad Hub</span>
            </button>
            <button 
              aria-label="More conversation options" 
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">more_vert</span>
            </button>
          </div>
        </header>

        {/* AMBIENT INTELLIGENCE BANNER */}
        <div className="flex-shrink-0 bg-surface-container-low px-space-md py-2 flex flex-wrap items-center justify-between gap-y-1 text-on-surface-variant text-label-sm font-label-sm border-b border-surface-container shadow-[0_1px_2px_rgba(0,0,0,0.02)] z-10">
          <div className="flex items-center gap-3 overflow-hidden text-ellipsis whitespace-nowrap">
            <span className="flex items-center gap-1 text-primary font-medium">
              <span className="material-symbols-outlined text-[15px] text-secondary">insights</span>
              Orchestration Stream
            </span>
            <span className="text-surface-variant">/</span>
            <span>Topic: <strong className="text-on-surface font-medium">Database Architecture & Sensor Ingest</strong></span>
            <span className="text-surface-variant">/</span>
            <span className="hidden md:inline">Intent: <span className="text-on-surface">Technical Consensus</span></span>
            <span className="text-surface-variant hidden md:inline">/</span>
            <span className="hidden lg:inline">Tone: <span className="text-on-surface">High-Precision Analytical</span></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-surface-container-high text-[10px] text-primary font-code-sm font-medium">
              Intervention: Active
            </span>
            <button 
              onClick={() => setShowReasoningModal(true)} 
              className="text-secondary hover:underline font-label-sm text-[11px] flex items-center gap-0.5" 
              type="button"
            >
              Flow Trace
              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
            </button>
          </div>
        </div>

        {/* CHAT MESSAGE CANVAS */}
        <div className="flex-1 overflow-y-auto px-space-md lg:px-gutter-lg py-space-md space-y-space-md bg-gradient-to-b from-surface via-surface-container-low/20 to-surface">
          {/* TIMELINE SEPARATOR */}
          <div className="flex items-center justify-center my-space-xs">
            <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-code-sm uppercase tracking-wider shadow-sm">
              Today · October 24
            </span>
          </div>

          {/* HUMAN MESSAGE: SACHIN */}
          <article className="flex justify-end">
            <div className="max-w-2xl bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/40 relative group">
              <div className="flex items-center justify-between gap-4 mb-1.5">
                <span className="font-headline-sm text-label-md text-primary font-semibold">
                  Sachin Varma <span className="text-on-surface-variant font-body-sm font-normal">(Staff Eng · Systems)</span>
                </span>
                <span className="font-code-sm text-code-sm text-on-surface-variant">10:41 AM</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                Looking at the sensor ingest pipeline for the Accident Detection MVP. We're expecting 14,000 telemetry packets/sec with high payload variability across Tier-1 vendors. Should we stick with PostgreSQL + TimescaleDB or evaluate MongoDB / JSONB document stores?
              </p>
              <div className="flex items-center justify-end gap-1 mt-2 text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                  done_all
                </span>
              </div>
            </div>
          </article>

          {/* ROUTING PILL */}
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-code-sm text-code-sm shadow-sm border border-surface-container">
              <span className="material-symbols-outlined text-secondary text-[16px]">bolt</span>
              <span>Conversation Intelligence routed to <strong className="text-primary font-medium">Tech Lead Agent</strong> (Permanent Squad Member)</span>
            </div>
          </div>

          {/* AI AGENT MESSAGE: TECH LEAD */}
          <article className="flex justify-start">
            <div className="max-w-2xl w-full bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/50">
              <div className="flex items-start justify-between gap-3 mb-space-xs">
                <div className="flex items-center gap-space-xs">
                  <div className="w-7 h-7 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">terminal</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-headline-sm text-label-md text-on-surface font-semibold">Tech Lead Agent</span>
                      <span className="px-1.5 py-0.2 rounded bg-surface-container font-code-sm text-[10px] text-primary uppercase font-medium">
                        Permanent Squad
                      </span>
                    </div>
                    <span className="font-code-sm text-[11px] text-on-surface-variant">Autonomous Deliberation Node</span>
                  </div>
                </div>
                <span className="font-code-sm text-code-sm text-on-surface-variant">10:42 AM</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface leading-relaxed mb-space-sm">
                For the core MVP, <strong>PostgreSQL with TimescaleDB</strong> is our recommended path. Time-bucketed hypertable aggregation for anomaly velocity shifts minimizes operational overhead, and ACID compliance prevents orphaned telemetry states during high-severity crash triggers.
              </p>
              {/* METADATA & QUICK ACTIONS */}
              <div className="bg-surface-container-low rounded-lg p-space-sm flex flex-wrap items-center justify-between gap-2 mt-space-xs border border-surface-container">
                <div className="flex items-center gap-2 text-on-surface-variant font-code-sm text-code-sm">
                  <span className="material-symbols-outlined text-[15px] text-tertiary-fixed-dim">query_stats</span>
                  <span>Evaluated: Ingest load (14k/s) · P99 latency (&lt;25ms)</span>
                </div>
                <div className="flex items-center gap-space-xs">
                  <button 
                    onClick={() => setShowReasoningModal(true)}
                    className="px-2.5 py-1 rounded bg-surface-container-highest hover:bg-surface-variant text-on-surface font-label-sm text-label-sm transition-colors"
                  >
                    Inspect Reasoning
                  </button>
                  <button 
                    onClick={() => alert('Task created in Jira/GitHub: "Benchmark TimescaleDB ingest load"')}
                    className="px-2.5 py-1 rounded bg-primary text-on-primary hover:bg-primary-container font-label-sm text-label-sm transition-colors shadow-sm"
                  >
                    Create Task
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* SPECIALIST SPAWNING PILL */}
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-code-sm shadow-sm border border-surface-container-high">
              <span className="material-symbols-outlined text-[15px] text-secondary">call_split</span>
              <span>Tech Lead Agent requested specialist: <strong className="text-primary font-medium">Data Architect</strong> (Temporary Expert) invited for 2h session</span>
            </div>
          </div>

          {/* AI AGENT MESSAGE: DATA ARCHITECT */}
          <article className="flex justify-start">
            <div className="max-w-2xl w-full bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/50">
              <div className="flex items-start justify-between gap-3 mb-space-xs">
                <div className="flex items-center gap-space-xs">
                  <div className="w-7 h-7 rounded-md bg-secondary text-on-secondary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">schema</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-headline-sm text-label-md text-on-surface font-semibold">Data Architect Agent</span>
                      <span className="px-1.5 py-0.2 rounded bg-secondary-fixed text-on-secondary-fixed font-code-sm text-[10px] uppercase font-semibold">
                        Temporary Expert
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-on-surface-variant font-code-sm text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                      <span>Session expires in 1h 48m</span>
                    </div>
                  </div>
                </div>
                <span className="font-code-sm text-code-sm text-on-surface-variant">10:42 AM</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface leading-relaxed mb-space-sm">
                Given upcoming hardware vendor firmware updates, payload schema variability is high. Unstructured accelerometer & gyro anomalies will fail strict SQL migration gates under production ingest. We should evaluate MongoDB or JSONB-optimized document stores before freezing the schema.
              </p>
              <div className="flex items-center gap-2 mb-space-sm">
                <span className="px-2 py-0.5 rounded bg-surface-container font-code-sm text-code-sm text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">database</span>
                  Accessed: PostgreSQL MCP schema benchmark
                </span>
              </div>
              <div className="flex items-center gap-space-xs">
                <button 
                  onClick={() => alert('Opening Telemetry Projections: 14k packets/s with JSONB payload compression.')}
                  className="px-2.5 py-1 rounded bg-surface-container-high hover:bg-surface-container text-on-surface font-label-sm text-label-sm"
                >
                  View Telemetry Projections
                </button>
                <button 
                  onClick={() => setArbitrateModal(true)}
                  className="px-2.5 py-1 rounded bg-surface-container-high hover:bg-surface-container text-on-surface font-label-sm text-label-sm"
                >
                  Compare Schemas
                </button>
              </div>
            </div>
          </article>

          {/* AGENT DELIBERATION / ARCHITECTURAL CONFLICT CARD */}
          <section className="max-w-2xl mx-auto w-full bg-surface-container-low rounded-xl p-space-md shadow-sm border border-surface-container-high">
            <div className="flex items-center justify-between pb-space-xs mb-space-sm border-b border-surface-container">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[20px]">balance</span>
                <h2 className="font-headline-sm text-label-md text-on-surface font-semibold">
                  Architecture Divergence Detected · Consensus Delta: 42%
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed font-code-sm text-code-sm font-semibold">
                Human Decision Desired
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm mb-space-md">
              <div className="p-space-sm rounded-lg bg-surface-container-lowest border border-surface-container-high/60">
                <div className="flex items-center gap-1.5 mb-1 text-primary font-headline-sm text-body-sm font-semibold">
                  <span className="material-symbols-outlined text-[15px]">verified</span>
                  Tech Lead Stance
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  PostgreSQL + TimescaleDB provides strict ACID boundaries and superior window functions for roll-over crash telemetry.
                </p>
              </div>
              <div className="p-space-sm rounded-lg bg-surface-container-lowest border border-surface-container-high/60">
                <div className="flex items-center gap-1.5 mb-1 text-secondary font-headline-sm text-body-sm font-semibold">
                  <span className="material-symbols-outlined text-[15px]">device_hub</span>
                  Data Architect Stance
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Document model in MongoDB prevents silent pipeline dropping when vendor sensors append dynamic nested fields.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-space-sm flex-wrap">
              <button 
                onClick={() => setArbitrateModal(true)}
                className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md text-label-md"
              >
                Review Comparison Matrix
              </button>
              <button 
                onClick={() => {
                  alert('Consensus Recorded: Arbitrated in favor of PostgreSQL + TimescaleDB with JSONB payload fallback for irregular anomalies.');
                }}
                className="px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container font-label-md text-label-md flex items-center gap-1.5 shadow-sm"
              >
                <span className="material-symbols-outlined text-[16px]">gavel</span>
                Arbitrate Architecture
              </button>
            </div>
          </section>

          {/* HUMAN IN THE LOOP (MCP ACTION PROPOSAL) */}
          <section className="max-w-2xl mx-auto w-full bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/60">
            <div className="flex items-center justify-between mb-space-xs">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-primary-container text-on-primary-container flex items-center justify-center font-code-sm text-xs font-bold">
                  ⚡
                </span>
                <h2 className="font-headline-sm text-label-md text-on-surface font-semibold">
                  Tech Lead Agent proposes action via GitHub MCP
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded bg-surface-container font-code-sm text-code-sm text-on-surface-variant">
                MCP Action #GH-841
              </span>
            </div>
            <div className="bg-surface-container-low rounded-lg p-space-sm mb-space-sm space-y-1 border border-surface-container">
              <div className="font-code-md text-body-sm font-medium text-primary">
                Issue: Benchmark MongoDB vs TimescaleDB ingest at 15k pkg/s
              </div>
              <div className="font-code-sm text-code-sm text-on-surface-variant flex flex-wrap gap-x-3 gap-y-1">
                <span>Repository: <strong className="text-on-surface font-medium">acme/telemetry-core</strong></span>
                <span>Assignees: <strong className="text-on-surface font-medium">@sachin, @tech-lead</strong></span>
                <span>Priority: <span className="text-secondary font-medium">High</span></span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-space-sm flex-wrap">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                {mcpApproved ? '✅ Action approved & executed on GitHub' : 'Requires engineer sign-off to execute API call'}
              </span>
              <div className="flex items-center gap-2">
                {!mcpApproved ? (
                  <>
                    <button 
                      onClick={() => alert('MCP Action #GH-841 Rejected')}
                      className="px-3 py-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high font-label-sm text-label-sm"
                    >
                      Reject
                    </button>
                    <button 
                      onClick={() => alert('Parameters edited.')}
                      className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface font-label-sm text-label-sm"
                    >
                      Edit Parameters
                    </button>
                    <button 
                      onClick={() => setMcpApproved(true)}
                      className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md shadow-sm flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">check_circle</span>
                      Approve Action
                    </button>
                  </>
                ) : (
                  <span className="px-3 py-1.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-xs font-semibold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">check</span>
                    Issue Created #841
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* GENERATED TASK CARD */}
          <div className="max-w-2xl mx-auto w-full bg-surface-container-lowest rounded-xl p-space-sm shadow-sm border border-surface-container-high/40 flex items-center justify-between gap-space-sm">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-surface-container text-primary flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[16px]">task_alt</span>
              </div>
              <div>
                <p className="font-label-md text-label-md text-on-surface font-semibold">
                  Task Spawned: Evaluate TimescaleDB compression policies
                </p>
                <p className="font-code-sm text-code-sm text-on-surface-variant">
                  Assigned to Data Architect Agent · Status: In Progress
                </p>
              </div>
            </div>
            <button 
              onClick={() => alert('Opening Task details: TimescaleDB hypertable compression benchmarks.')}
              className="text-primary hover:underline font-label-sm text-label-sm flex-shrink-0 font-medium"
            >
              View Task
            </button>
          </div>

          {/* HUMAN MESSAGE: PRIYA */}
          <article className="flex justify-start">
            <div className="max-w-2xl bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/40">
              <div className="flex items-center justify-between gap-4 mb-1">
                <span className="font-headline-sm text-label-md text-secondary font-semibold">
                  Priya Shah <span className="text-on-surface-variant font-body-sm font-normal">(Staff Product Manager)</span>
                </span>
                <span className="font-code-sm text-code-sm text-on-surface-variant">10:43 AM</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                Thanks team. Sachin, let's approve the benchmark issue so we have hard numbers before Thursday's sprint review. I'll make sure customer success shares the updated sensor payloads from fleet beta partners today.
              </p>
            </div>
          </article>

          {/* DYNAMIC EXTRA MESSAGES */}
          {extraMessages.map((msg) => (
            <article key={msg.id} className={`flex ${msg.isSelf ? 'justify-end' : 'justify-start'}`}>
              <div className="max-w-2xl bg-surface-container-lowest rounded-xl p-space-md shadow-sm border border-surface-container-high/50">
                <div className="flex items-center justify-between gap-4 mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline-sm text-label-md text-primary font-semibold">
                      {msg.sender}
                    </span>
                    {msg.agentBadge && (
                      <span className="px-1.5 py-0.2 rounded bg-surface-container font-code-sm text-[10px] text-primary uppercase font-medium">
                        {msg.agentBadge}
                      </span>
                    )}
                  </div>
                  <span className="font-code-sm text-code-sm text-on-surface-variant">{msg.time}</span>
                </div>
                <p className="font-body-md text-body-md text-on-surface leading-relaxed">{msg.text}</p>
              </div>
            </article>
          ))}
        </div>

        {/* CHAT COMPOSER DOCK */}
        <footer className="flex-shrink-0 bg-surface-container-lowest p-space-sm border-t border-surface-container-high/60 shadow-[0_-2px_10px_rgba(0,0,0,0.02)] z-20">
          <form onSubmit={handleSendMessage} className="bg-surface-container-low rounded-xl p-space-xs flex flex-col gap-1.5 focus-within:bg-surface-container-lowest focus-within:ring-1 focus-within:ring-primary border border-surface-container transition-all">
            {/* Quick Toolbar */}
            <div className="flex items-center justify-between px-space-xs pt-1">
              <div className="flex items-center gap-1">
                <button 
                  type="button" 
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                  title="Add Attachment"
                >
                  <span className="material-symbols-outlined text-[19px]">add</span>
                </button>
                <button 
                  type="button" 
                  onClick={() => setMessageInput((prev) => prev + '@TechLead ')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                  title="Mention Squad Member or Agent"
                >
                  <span className="material-symbols-outlined text-[19px]">alternate_email</span>
                </button>
                <button 
                  type="button" 
                  onClick={() => setMessageInput((prev) => prev + '```sql\nSELECT * FROM telemetry_stream LIMIT 10;\n```')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                  title="Insert Code Snippet"
                >
                  <span className="material-symbols-outlined text-[19px]">code</span>
                </button>
                <button 
                  type="button" 
                  onClick={() => setMessageInput((prev) => prev + '/mcp run postgres.explain ')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                  title="Invoke Connected MCP Tool"
                >
                  <span className="material-symbols-outlined text-[19px]">extension</span>
                </button>
                <button 
                  type="button" 
                  onClick={() => setMessageInput((prev) => prev + '👍 ')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors" 
                  title="Emoji reaction"
                >
                  <span className="material-symbols-outlined text-[19px]">mood</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant hidden sm:inline">
                  Mode: Multi-Agent Collaboration
                </span>
              </div>
            </div>

            {/* Input Area */}
            <div className="flex items-end gap-2 px-space-xs pb-1">
              <textarea
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                className="w-full bg-transparent border-0 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant resize-none focus:outline-none min-h-[36px] max-h-32 py-1.5"
                placeholder="Message Accident Detection Team or type @ to consult an agent..."
                rows={1}
              />
              <button 
                type="button" 
                aria-label="Record voice note" 
                className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors flex-shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">mic</span>
              </button>
              <button 
                type="submit" 
                aria-label="Send message" 
                className="w-9 h-9 rounded-lg bg-primary hover:bg-primary-container text-on-primary flex items-center justify-center flex-shrink-0 shadow-sm transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">send</span>
              </button>
            </div>
          </form>

          <div className="flex items-center justify-between px-space-xs pt-2 font-code-sm text-[11px] text-on-surface-variant">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[13px] text-tertiary-fixed-dim">lock</span>
              <span>Server-side encrypted zero-retention mode active</span>
            </div>
            <span className="hidden md:inline">Press Enter to send · Shift+Enter for new line</span>
          </div>
        </footer>
      </section>

      {/* 3. RIGHT DRAWER: GROUP INFO & AI CONTROL CENTER */}
      {isDrawerOpen && (
        <aside className="w-[360px] flex-shrink-0 bg-surface-container-lowest h-full overflow-y-auto flex flex-col border-l border-surface-container-high/60 shadow-[-1px_0_4px_rgba(43,58,74,0.03)] z-30 transition-all duration-300">
          {/* Drawer Header */}
          <header className="p-space-md flex items-center justify-between bg-surface-container-lowest sticky top-0 z-10 border-b border-surface-container-low shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Group Hub & AI Center</h2>
            <button 
              onClick={() => setIsDrawerOpen(false)}
              aria-label="Close squad info panel" 
              className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </header>

          {/* Group Summary Card */}
          <div className="p-space-md flex flex-col items-center text-center bg-surface-container-low border-b border-surface-container">
            <div className="relative mb-space-sm">
              <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-on-primary shadow-sm">
                <span className="material-symbols-outlined text-[36px]">e911_emergency</span>
              </div>
              <span className="absolute bottom-0 right-0 p-1 rounded-full bg-secondary text-on-secondary flex items-center justify-center shadow">
                <span className="material-symbols-outlined text-[14px]">smart_toy</span>
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface font-semibold">Accident Detection Team</h3>
            <p className="font-code-sm text-code-sm text-on-surface-variant mt-0.5">squad-accident-detection-core</p>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 max-w-xs">
              Real-time edge ML telemetry processing & collision verdict architecture for commercial connected fleets.
            </p>

            {/* Squad Metrics Row */}
            <div className="grid grid-cols-3 gap-2 w-full mt-space-md pt-space-sm border-t border-surface-container">
              <div className="bg-surface-container-lowest p-2 rounded-lg text-center shadow-xs">
                <span className="font-code-md text-label-md text-primary font-bold">8</span>
                <p className="font-code-sm text-[10px] text-on-surface-variant">Humans</p>
              </div>
              <div className="bg-surface-container-lowest p-2 rounded-lg text-center shadow-xs">
                <span className="font-code-md text-label-md text-secondary font-bold">3</span>
                <p className="font-code-sm text-[10px] text-on-surface-variant">Agents</p>
              </div>
              <div className="bg-surface-container-lowest p-2 rounded-lg text-center shadow-xs">
                <span className="font-code-md text-label-md text-tertiary font-bold">2</span>
                <p className="font-code-sm text-[10px] text-on-surface-variant">MCP Tools</p>
              </div>
            </div>
          </div>

          {/* Squad Controls & Modules */}
          <div className="p-space-md space-y-space-lg flex-1">
            {/* Section: AI Squad Members */}
            <section className="space-y-space-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold">
                  AI Squad Members
                </h4>
                <span className="px-2 py-0.5 rounded bg-surface-container-high text-primary font-code-sm text-code-sm font-medium">
                  3 Active
                </span>
              </div>
              <div className="space-y-2 pt-1">
                {/* Tech Lead */}
                <div className="p-space-sm rounded-lg bg-surface-container-low flex items-start justify-between gap-2 border border-surface-container/60">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[18px]">terminal</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-headline-sm text-label-md text-on-surface font-semibold">Tech Lead Agent</span>
                        <span className="w-2 h-2 rounded-full bg-tertiary-fixed-dim" title="Active" />
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">Permanent Member · Systems & Code</p>
                      <span className="font-code-sm text-[10px] text-secondary font-medium">Granted GitHub MCP Write access</span>
                    </div>
                  </div>
                  <button className="text-on-surface-variant hover:text-on-surface" type="button">
                    <span className="material-symbols-outlined text-[18px]">settings</span>
                  </button>
                </div>

                {/* QA Verification */}
                <div className="p-space-sm rounded-lg bg-surface-container-low flex items-start justify-between gap-2 border border-surface-container/60">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-md bg-surface-container text-on-surface-variant flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[18px]">flaky</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-headline-sm text-label-md text-on-surface font-semibold">QA Verification Agent</span>
                        <span className="w-2 h-2 rounded-full bg-surface-variant" title="Idle" />
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">Permanent Member · Test Suites</p>
                      <span className="font-code-sm text-[10px] text-on-surface-variant">Status: Idle awaiting PR review</span>
                    </div>
                  </div>
                  <button className="text-on-surface-variant hover:text-on-surface" type="button">
                    <span className="material-symbols-outlined text-[18px]">settings</span>
                  </button>
                </div>

                {/* Data Architect (Temporary) */}
                <div className="p-space-sm rounded-lg bg-secondary-fixed/20 border border-secondary-fixed/40 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-md bg-secondary text-on-secondary flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[18px]">schema</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-headline-sm text-label-md text-on-surface font-semibold">Data Architect</span>
                        <span className="w-2 h-2 rounded-full bg-secondary" title="Active Specialist" />
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">Temporary Specialist (Session #402)</p>
                      <span className="font-code-sm text-[10px] text-secondary font-medium">Auto-expires in 1h 48m</span>
                    </div>
                  </div>
                  <button className="text-on-surface-variant hover:text-on-surface" title="Extend Time" type="button">
                    <span className="material-symbols-outlined text-[18px]">schedule</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Section: Connected MCP Tools */}
            <section className="space-y-space-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-headline-sm text-label-md text-on-surface uppercase tracking-wider font-semibold">
                  MCP Workspace Tools
                </h4>
                <span className="px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-code-sm text-code-sm">
                  2 Connected
                </span>
              </div>
              <div className="space-y-2 pt-1">
                {/* Tool 1 */}
                <div className="p-space-sm rounded-lg bg-surface-container-low flex items-center justify-between border border-surface-container/60">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded bg-surface-container-lowest flex items-center justify-center text-primary shadow-xs">
                      <span className="material-symbols-outlined text-[16px]">code_blocks</span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-headline-sm text-body-sm text-on-surface truncate font-semibold">GitHub MCP Server</div>
                      <p className="font-code-sm text-[11px] text-on-surface-variant truncate">Issues, PRs, Tree inspection</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-surface-container-high text-primary font-code-sm text-[10px] font-semibold">
                    Active
                  </span>
                </div>

                {/* Tool 2 */}
                <div className="p-space-sm rounded-lg bg-surface-container-low flex items-center justify-between border border-surface-container/60">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded bg-surface-container-lowest flex items-center justify-center text-primary shadow-xs">
                      <span className="material-symbols-outlined text-[16px]">database</span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-headline-sm text-body-sm text-on-surface truncate font-semibold">PostgreSQL MCP</div>
                      <p className="font-code-sm text-[11px] text-on-surface-variant truncate">Read-only Schema & EXPLAIN</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-surface-container-high text-primary font-code-sm text-[10px] font-semibold">
                    Active
                  </span>
                </div>
              </div>
            </section>
          </div>
        </aside>
      )}

      {/* MODAL: INSPECT REASONING / FLOW TRACE */}
      {showReasoningModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-lg w-full p-space-lg shadow-xl border border-surface-container-high space-y-space-md">
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">account_tree</span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Tech Lead Agent Reasoning Trace
                </h3>
              </div>
              <button 
                onClick={() => setShowReasoningModal(false)}
                className="w-7 h-7 rounded flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="space-y-2 text-body-sm text-on-surface font-code-sm bg-surface-container-low p-space-md rounded-lg max-h-60 overflow-y-auto">
              <p className="text-secondary font-semibold">1. Ingest Analysis:</p>
              <p className="text-on-surface-variant">14,000 packets/sec = ~28 MB/sec burst bandwidth across edge CAN bus.</p>
              <p className="text-secondary font-semibold pt-1">2. Consistency Check:</p>
              <p className="text-on-surface-variant">PostgreSQL TimescaleDB hypertable chunking handles 15k/sec easily with 90-day retention policies.</p>
              <p className="text-secondary font-semibold pt-1">3. Schema Resilience Recommendation:</p>
              <p className="text-on-surface-variant">Wrap variable sensor fields in typed JSONB columns; strict columns for timestamp, vehicle_id, acceleration_vector.</p>
            </div>
            <div className="flex justify-end pt-2">
              <button 
                onClick={() => setShowReasoningModal(false)}
                className="px-4 py-1.5 rounded-lg bg-primary text-on-primary font-label-md text-label-md"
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
          <div className="bg-surface-container-lowest rounded-xl max-w-xl w-full p-space-lg shadow-xl border border-surface-container-high space-y-space-md">
            <div className="flex items-center justify-between border-b border-surface-container pb-space-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">gavel</span>
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Consensus Matrix: TimescaleDB vs MongoDB
                </h3>
              </div>
              <button 
                onClick={() => setArbitrateModal(false)}
                className="w-7 h-7 rounded flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-body-sm">
              <div className="p-3 rounded-lg bg-surface-container-low border border-surface-container">
                <h4 className="font-headline-sm text-primary font-bold mb-1">TimescaleDB</h4>
                <ul className="list-disc pl-4 space-y-1 text-on-surface-variant text-[12px]">
                  <li>ACID transactional safety</li>
                  <li>Native hypertable compression (85% reduction)</li>
                  <li>Roll-over window aggregation functions</li>
                </ul>
              </div>
              <div className="p-3 rounded-lg bg-surface-container-low border border-surface-container">
                <h4 className="font-headline-sm text-secondary font-bold mb-1">MongoDB</h4>
                <ul className="list-disc pl-4 space-y-1 text-on-surface-variant text-[12px]">
                  <li>Dynamic nested document schema</li>
                  <li>Zero migration schema evolutions</li>
                  <li>Native horizontal sharding</li>
                </ul>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-surface-container">
              <button 
                onClick={() => setArbitrateModal(false)}
                className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface font-label-md"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  setArbitrateModal(false);
                  alert('Decision Recorded: Hybrid TimescaleDB + JSONB architecture arbitrated by Sachin Varma.');
                }}
                className="px-4 py-1.5 rounded-lg bg-primary text-on-primary font-label-md shadow-sm"
              >
                Confirm TimescaleDB Choice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
