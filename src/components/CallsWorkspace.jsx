import React, { useState, useEffect } from 'react';

export default function CallsWorkspace() {
  const [leftTab, setLeftTab] = useState('calls'); // 'calls' | 'contacts'
  const [callFilter, setCallFilter] = useState('all');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isAiActive, setIsAiActive] = useState(true);
  const [callSeconds, setCallSeconds] = useState(261); // 04:21
  const [inCall, setInCall] = useState(true);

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
      <div className="flex flex-col lg:flex-row w-full h-full p-space-md gap-gutter-md bg-surface overflow-hidden">
        {/* LEFT PANEL: Calls & Contacts Hub (380px) */}
        <div className="w-full lg:w-[380px] xl:w-[400px] flex-shrink-0 flex flex-col gap-space-md h-full overflow-hidden">
          {/* Top Switcher & Action Header */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col gap-space-sm flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="inline-flex p-1 bg-surface-container rounded-lg">
                <button
                  onClick={() => setLeftTab('calls')}
                  className={`px-space-md py-1.5 rounded text-label-md font-label-md transition-all flex items-center gap-1.5 ${
                    leftTab === 'calls'
                      ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]">call</span>
                  <span>Calls</span>
                  <span className="w-2 h-2 rounded-full bg-secondary-container" />
                </button>
                <button
                  onClick={() => setLeftTab('contacts')}
                  className={`px-space-md py-1.5 rounded text-label-md font-label-md transition-all flex items-center gap-1.5 ${
                    leftTab === 'contacts'
                      ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]">contacts</span>
                  <span>Contacts</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  className="w-8 h-8 rounded-lg bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-primary transition-colors"
                  title="New Group Call"
                >
                  <span className="material-symbols-outlined text-[19px]">group_add</span>
                </button>
                <button
                  className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container transition-colors shadow-sm"
                  title="Dial Pad / New Call"
                >
                  <span className="material-symbols-outlined text-[19px]">add_call</span>
                </button>
              </div>
            </div>

            {/* Action Bar: Call Links & New Directs */}
            <div className="grid grid-cols-2 gap-space-xs pt-space-xs">
              <button 
                onClick={() => alert('Call invitation link copied to clipboard.')}
                className="flex items-center justify-center gap-1.5 py-1.5 px-space-sm rounded bg-surface-container-low hover:bg-surface-container text-on-surface-variant text-label-sm font-label-sm transition-colors"
              >
                <span className="material-symbols-outlined text-[16px] text-secondary">link</span>
                <span>Create Link</span>
              </button>
              <button 
                onClick={() => alert('Opening new contact modal.')}
                className="flex items-center justify-center gap-1.5 py-1.5 px-space-sm rounded bg-surface-container-low hover:bg-surface-container text-on-surface-variant text-label-sm font-label-sm transition-colors"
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
                  className={`px-2.5 py-1 rounded-full whitespace-nowrap capitalize transition-colors flex items-center gap-1 ${
                    callFilter === f
                      ? 'bg-primary text-on-primary font-medium shadow-xs'
                      : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {f === 'ai-squad' && (
                    <span className="material-symbols-outlined text-[13px] text-secondary">smart_toy</span>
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
                    <span className="uppercase tracking-wider font-semibold">Favorites & Frequent</span>
                    <span className="text-secondary cursor-pointer hover:underline">Manage</span>
                  </div>

                  {/* Favorite Item 1: Active Call Contact */}
                  <div className="p-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer flex items-center justify-between group border border-surface-container">
                    <div className="flex items-center gap-2.5">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-headline-sm text-headline-sm font-bold">
                          RS
                        </div>
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-tertiary-fixed border-2 border-surface-container-lowest" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-body-md font-body-md text-on-surface font-medium truncate">
                            Rahul Sharma
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px] font-semibold">
                            Staff Eng
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-label-sm font-label-sm text-tertiary font-medium">
                          <span className="material-symbols-outlined text-[14px]">call</span>
                          <span>Active Now · {formatTimer(callSeconds)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button className="w-8 h-8 rounded-full bg-surface-container-highest hover:bg-surface-variant flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-[17px]">videocam</span>
                      </button>
                    </div>
                  </div>

                  {/* Favorite Item 2 */}
                  <div className="p-space-sm rounded-lg hover:bg-surface-container-low transition-colors cursor-pointer flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center font-headline-sm text-headline-sm font-bold">
                          AP
                        </div>
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-outline border-2 border-surface-container-lowest" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-body-md font-body-md text-on-surface font-medium truncate">
                          Anjali Patel
                        </span>
                        <div className="flex items-center gap-1 text-label-sm font-label-sm text-on-surface-variant">
                          <span className="material-symbols-outlined text-[14px]">videocam</span>
                          <span>Yesterday · 12 min</span>
                        </div>
                      </div>
                    </div>
                    <button className="w-7 h-7 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-[15px]">call</span>
                    </button>
                  </div>
                </div>

                {/* Recent Calls Log */}
                <div className="flex flex-col gap-space-xs">
                  <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline px-1 font-semibold">
                    Recent Calls Log
                  </span>

                  {/* Log 1: Rahul Sharma */}
                  <div className="p-space-sm rounded-lg bg-surface-container-low/70 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-headline-sm text-headline-sm font-bold">
                        RS
                      </div>
                      <div className="flex flex-col">
                        <span className="text-body-md font-body-md text-on-surface font-medium">Rahul Sharma</span>
                        <div className="flex items-center gap-1 text-label-sm font-label-sm text-secondary">
                          <span className="material-symbols-outlined text-[15px]">call_made</span>
                          <span>Outgoing · Active</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end text-label-sm font-label-sm">
                      <span className="text-outline">10:42 AM</span>
                      <span className="font-code-sm text-[11px] text-secondary font-medium">In Call</span>
                    </div>
                  </div>

                  {/* Log 2: Missed Group Call */}
                  <div className="p-space-sm rounded-lg hover:bg-surface-container-low transition-colors cursor-pointer flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-[20px]">groups</span>
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-body-md font-body-md text-on-surface font-medium">
                            Accident Detection Team
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-error-container text-error text-[10px] font-label-sm font-semibold">
                            Missed
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-label-sm font-label-sm text-error">
                          <span className="material-symbols-outlined text-[15px]">call_missed</span>
                          <span className="truncate max-w-[180px]">9:20 AM · 8 participants</span>
                        </div>
                      </div>
                    </div>
                    <button className="w-7 h-7 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[15px]">replay</span>
                    </button>
                  </div>

                  {/* Log 3: Anjali Patel */}
                  <div className="p-space-sm rounded-lg hover:bg-surface-container-low transition-colors cursor-pointer flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center font-headline-sm text-headline-sm font-bold">
                        AP
                      </div>
                      <div className="flex flex-col">
                        <span className="text-body-md font-body-md text-on-surface font-medium">Anjali Patel</span>
                        <div className="flex items-center gap-1.5 text-label-sm font-label-sm text-on-surface-variant">
                          <span className="material-symbols-outlined text-[15px] text-tertiary">call_made</span>
                          <span>Outgoing · Video</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end text-label-sm font-label-sm text-outline">
                      <span>Yesterday</span>
                      <span className="font-code-sm text-[11px]">12 min</span>
                    </div>
                  </div>

                  {/* Log 4: Biplab Roy */}
                  <div className="p-space-sm rounded-lg hover:bg-surface-container-low transition-colors cursor-pointer flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center font-headline-sm text-headline-sm font-bold">
                        BR
                      </div>
                      <div className="flex flex-col">
                        <span className="text-body-md font-body-md text-on-surface font-medium">Biplab Roy</span>
                        <div className="flex items-center gap-1.5 text-label-sm font-label-sm text-on-surface-variant">
                          <span className="material-symbols-outlined text-[15px] text-primary">call_received</span>
                          <span>Incoming · Voice</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end text-label-sm font-label-sm text-outline">
                      <span>Oct 23</span>
                      <span className="font-code-sm text-[11px]">8 min</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* CONTACTS TAB VIEW */
              <div className="flex flex-col gap-space-md">
                {/* AI Teammates Subsection */}
                <div className="flex flex-col gap-space-xs">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-secondary">smart_toy</span>
                      <span className="text-label-sm font-label-sm uppercase tracking-wider text-secondary font-semibold">
                        AI Teammates
                      </span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[10px]">
                      3 Available
                    </span>
                  </div>

                  {/* Tech Lead Agent */}
                  <div className="p-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-[20px]">architecture</span>
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-body-md font-body-md text-on-surface font-medium">Tech Lead Agent</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixed" />
                        </div>
                        <span className="text-label-sm font-label-sm text-on-surface-variant truncate max-w-[200px]">
                          System specs & RFCs
                        </span>
                      </div>
                    </div>
                    <button className="w-8 h-8 rounded bg-surface-container-lowest hover:bg-surface-variant flex items-center justify-center text-primary" title="Invite to Call">
                      <span className="material-symbols-outlined text-[18px]">add_call</span>
                    </button>
                  </div>

                  {/* QA Agent */}
                  <div className="p-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-secondary text-on-secondary flex items-center justify-center">
                        <span className="material-symbols-outlined text-[20px]">verified</span>
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-body-md font-body-md text-on-surface font-medium">QA Agent</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixed" />
                        </div>
                        <span className="text-label-sm font-label-sm text-on-surface-variant truncate max-w-[200px]">
                          Test suites & benchmarks
                        </span>
                      </div>
                    </div>
                    <button className="w-8 h-8 rounded bg-surface-container-lowest hover:bg-surface-variant flex items-center justify-center text-primary" title="Invite to Call">
                      <span className="material-symbols-outlined text-[18px]">add_call</span>
                    </button>
                  </div>

                  {/* Data Architect Agent */}
                  <div className="p-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-surface-container-highest text-on-surface flex items-center justify-center">
                        <span className="material-symbols-outlined text-[20px]">database</span>
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="text-body-md font-body-md text-on-surface font-medium">Data Architect</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixed" />
                        </div>
                        <span className="text-label-sm font-label-sm text-on-surface-variant truncate max-w-[200px]">
                          Hypertables & indexes
                        </span>
                      </div>
                    </div>
                    <button className="w-8 h-8 rounded bg-surface-container-lowest hover:bg-surface-variant flex items-center justify-center text-primary" title="Invite to Call">
                      <span className="material-symbols-outlined text-[18px]">add_call</span>
                    </button>
                  </div>
                </div>

                {/* People Directory */}
                <div className="flex flex-col gap-space-xs pt-space-xs">
                  <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline px-1 font-semibold">
                    People Directory
                  </span>
                  {[
                    { name: 'Aman Sharma', initials: 'AS', status: 'Available', color: 'bg-primary-fixed text-on-primary-fixed' },
                    { name: 'Anjali Patel', initials: 'AP', status: 'Offline · Last seen 2h ago', color: 'bg-secondary-fixed text-on-secondary-fixed' },
                    { name: 'Biplab Roy', initials: 'BR', status: 'Available', color: 'bg-surface-container-high text-on-surface' },
                    { name: 'Rahul Sharma', initials: 'RS', status: 'In Call', inCall: true, color: 'bg-primary text-on-primary' }
                  ].map((p) => (
                    <div key={p.name} className="p-space-sm rounded-lg hover:bg-surface-container-low flex items-center justify-between transition-colors">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-full ${p.color} flex items-center justify-center font-label-md font-semibold`}>
                          {p.initials}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-body-md font-body-md text-on-surface font-medium">{p.name}</span>
                          <span className={`text-body-sm font-body-sm ${p.inCall ? 'text-secondary font-semibold' : 'text-on-surface-variant'}`}>
                            {p.status}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button className="w-7 h-7 rounded hover:bg-surface-container flex items-center justify-center text-on-surface-variant">
                          <span className="material-symbols-outlined text-[16px]">call</span>
                        </button>
                        <button className="w-7 h-7 rounded hover:bg-surface-container flex items-center justify-center text-on-surface-variant">
                          <span className="material-symbols-outlined text-[16px]">videocam</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CENTER PANEL: Focused Active Call Screen */}
        <div className="flex-1 flex flex-col gap-space-md min-w-0 h-full overflow-hidden">
          {/* Top Call Banner / State Info */}
          <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm flex-shrink-0">
            <div className="flex items-center gap-space-sm">
              <div className="w-3 h-3 rounded-full bg-tertiary-fixed animate-pulse" />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-headline-md font-headline-md text-on-surface font-semibold">
                    Accident Detection Sync
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-code-sm text-[11px]">
                    Direct + AI Specialist
                  </span>
                </div>
                <p className="text-body-sm font-body-sm text-on-surface-variant">
                  Host: Sachin Varma · Audio/Video Encryption Verified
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
              {/* Participant 1: Rahul Sharma (Active Speaker) */}
              <div className="relative bg-primary-container rounded-xl overflow-hidden flex flex-col items-center justify-center p-space-md shadow-inner group">
                <div className="relative flex flex-col items-center gap-space-sm">
                  <div className="relative w-28 h-28 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center text-display-lg font-display-lg shadow-lg font-bold">
                    <span>RS</span>
                    {/* Audio wave pulse */}
                    <div className="absolute inset-0 rounded-full border border-secondary animate-ping opacity-30" />
                    <div className="absolute -inset-2 rounded-full border border-tertiary-fixed opacity-20" />
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-headline-sm font-headline-sm text-on-primary font-semibold">Rahul Sharma</span>
                    <span className="text-body-sm font-body-sm text-on-primary-container">Staff Software Engineer</span>
                  </div>
                </div>

                {/* Participant Pill */}
                <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-inverse-surface/80 backdrop-blur text-inverse-on-surface text-label-sm font-label-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-tertiary-fixed">mic</span>
                  <span>Rahul Sharma (Speaking)</span>
                  {/* Audio Meter */}
                  <div className="flex items-end gap-0.5 h-3 ml-1">
                    <div className="w-1 bg-tertiary-fixed h-2 animate-bounce" />
                    <div className="w-1 bg-tertiary-fixed h-3 animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-1 bg-tertiary-fixed h-1 animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                </div>

                {/* Video Status Chip */}
                <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-inverse-surface/60 text-inverse-on-surface font-code-sm text-[11px] flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">videocam_off</span>
                  <span>Audio Only</span>
                </div>
              </div>

              {/* Participant 2: AI Tech Lead Agent */}
              <div className="relative bg-surface-container-highest/15 backdrop-blur border border-outline-variant/20 rounded-xl overflow-hidden flex flex-col items-center justify-center p-space-md">
                <div className="relative flex flex-col items-center gap-space-sm text-center">
                  <div className="w-24 h-24 rounded-2xl bg-primary text-tertiary-fixed flex items-center justify-center shadow-lg relative border border-tertiary-fixed/30">
                    <span className="material-symbols-outlined text-[48px]">neurology</span>
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-tertiary-fixed opacity-75" />
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-tertiary-fixed" />
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-headline-sm font-headline-sm text-on-primary font-semibold">Tech Lead AI</span>
                    <span className="text-label-sm font-label-sm text-tertiary-fixed">Agent Specialist · Active Listener</span>
                  </div>

                  {/* Live AI Audio Processing Subtitle */}
                  <div className="px-3 py-1.5 rounded-lg bg-inverse-surface/90 text-inverse-on-surface text-body-sm font-body-sm max-w-xs text-center border border-outline/30 mt-space-xs">
                    <div className="flex items-center justify-center gap-1 text-[11px] text-tertiary-fixed uppercase font-code-sm mb-0.5">
                      <span className="material-symbols-outlined text-[13px]">hearing</span>
                      <span>Synthesizing Context</span>
                    </div>
                    “Monitoring TimescaleDB ingestion rates against 15k packet/sec SLA...”
                  </div>
                </div>

                {/* Agent Pill */}
                <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-inverse-surface/80 backdrop-blur text-inverse-on-surface text-label-sm font-label-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-secondary">memory</span>
                  <span>Autonomous Observer (Synthesizing)</span>
                </div>
              </div>
            </div>

            {/* Floating Self View (Sachin Varma) */}
            <div className="absolute top-space-md left-space-md w-36 h-28 bg-surface-container-lowest rounded-lg shadow-xl overflow-hidden border border-outline-variant/40 flex flex-col items-center justify-center p-2 z-20">
              <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center text-label-md font-label-md font-bold">
                SV
              </div>
              <span className="text-body-sm font-body-sm text-on-surface font-medium mt-1">Sachin (You)</span>
              <div className="absolute bottom-1 right-2 flex items-center gap-1">
                <span className={`material-symbols-outlined text-[13px] font-bold ${isMuted ? 'text-error' : 'text-tertiary'}`}>
                  {isMuted ? 'mic_off' : 'mic'}
                </span>
              </div>
            </div>

            {/* Floating Bottom Call Controls Bar */}
            <div className="relative z-20 mt-space-md flex flex-col items-center gap-space-xs">
              <div className="bg-inverse-surface/95 backdrop-blur-xl px-space-md py-space-sm rounded-2xl shadow-2xl flex items-center gap-space-sm border border-outline-variant/20">
                {/* Mic */}
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                    isMuted ? 'bg-error text-on-error' : 'bg-surface-container-highest/20 hover:bg-surface-container-highest/40 text-on-primary'
                  }`}
                  title={isMuted ? 'Unmute' : 'Mute Microphone'}
                >
                  <span className="material-symbols-outlined text-[20px]">{isMuted ? 'mic_off' : 'mic'}</span>
                </button>

                {/* Camera */}
                <button
                  onClick={() => setIsVideoOff(!isVideoOff)}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                    !isVideoOff ? 'bg-primary-container text-on-primary' : 'bg-surface-container-highest/20 hover:bg-surface-container-highest/40 text-on-primary'
                  }`}
                  title={isVideoOff ? 'Turn on Camera' : 'Turn off Camera'}
                >
                  <span className="material-symbols-outlined text-[20px]">{isVideoOff ? 'videocam_off' : 'videocam'}</span>
                </button>

                {/* Screen Share */}
                <button
                  onClick={() => setIsScreenSharing(!isScreenSharing)}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                    isScreenSharing ? 'bg-secondary text-on-secondary' : 'bg-surface-container-highest/20 hover:bg-surface-container-highest/40 text-on-primary'
                  }`}
                  title="Share Screen"
                >
                  <span className="material-symbols-outlined text-[20px]">present_to_all</span>
                </button>

                {/* Add Person */}
                <button
                  onClick={() => alert('Invite member or specialist agent dialog.')}
                  className="w-11 h-11 rounded-xl bg-surface-container-highest/20 hover:bg-surface-container-highest/40 text-on-primary flex items-center justify-center transition-colors"
                  title="Add Participant or AI Agent"
                >
                  <span className="material-symbols-outlined text-[20px]">person_add</span>
                </button>

                {/* AI Intelligence Toggle */}
                <button
                  onClick={() => setIsAiActive(!isAiActive)}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                    isAiActive ? 'bg-secondary text-on-secondary shadow-sm' : 'bg-surface-container-highest/20 text-on-primary'
                  }`}
                  title="Live AI Intelligence Panel Active"
                >
                  <span className="material-symbols-outlined text-[20px]">psychology</span>
                </button>

                {/* Volume */}
                <button
                  className="w-11 h-11 rounded-xl bg-surface-container-highest/20 hover:bg-surface-container-highest/40 text-on-primary flex items-center justify-center transition-colors"
                  title="Audio Output Settings"
                >
                  <span className="material-symbols-outlined text-[20px]">volume_up</span>
                </button>

                <div className="h-6 w-px bg-outline-variant/30 mx-1" />

                {/* Leave */}
                <button
                  onClick={() => {
                    setInCall(false);
                    alert('Call ended.');
                  }}
                  className="h-11 px-5 rounded-xl bg-error hover:bg-error/90 text-on-error flex items-center justify-center gap-1.5 transition-colors shadow-sm font-label-md font-semibold"
                >
                  <span className="material-symbols-outlined text-[20px]">call_end</span>
                  <span>Leave</span>
                </button>
              </div>
            </div>
          </div>

          {/* Privacy & Zero-Retention Security Banner */}
          <div className="p-space-sm rounded-xl bg-surface-container-lowest shadow-sm border border-surface-container-high/60 flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-tertiary text-[18px]">verified_user</span>
              <span>
                <strong>AI Call Intelligence Active:</strong> Real-time notes and action item capture enabled by consent. Ephemeral token processing with India IN-South zero retention.
              </span>
            </div>
            <button 
              onClick={() => alert('Privacy Specs: Zero-retention secure enclaves in Mumbai IN-South, ephemeral GPU memory wiped post-call.')}
              className="text-label-sm font-label-sm text-primary hover:underline font-semibold flex-shrink-0 ml-2"
            >
              Privacy Specs
            </button>
          </div>
        </div>

        {/* RIGHT PANEL: Meeting Intelligence & Real-Time Action Items Drawer */}
        <div className="w-full lg:w-[360px] xl:w-[390px] flex-shrink-0 flex flex-col gap-space-md h-full overflow-hidden">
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
                Call Roster (3)
              </span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2.5 py-1 rounded bg-surface-container text-on-surface text-label-sm font-label-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-tertiary-fixed" />
                  <span>Sachin Varma (Host)</span>
                </span>
                <span className="px-2.5 py-1 rounded bg-surface-container text-on-surface text-label-sm font-label-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-tertiary-fixed" />
                  <span>Rahul Sharma (Staff Eng)</span>
                </span>
                <span className="px-2.5 py-1 rounded bg-secondary-fixed text-on-secondary-fixed text-label-sm font-label-sm flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[13px]">smart_toy</span>
                  <span>Tech Lead AI</span>
                </span>
              </div>
            </div>

            {/* Captured Decisions */}
            <div className="flex flex-col gap-space-sm pt-space-xs">
              <div className="flex items-center justify-between text-label-sm font-label-sm text-outline">
                <span className="uppercase tracking-wider font-semibold">Captured Decisions (1)</span>
                <span className="font-code-sm text-[11px] text-tertiary">Logged 10:44 AM</span>
              </div>
              <div className="p-space-sm rounded-lg bg-surface-container-low border-l-4 border-primary flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-label-sm font-label-sm text-primary font-semibold">
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  <span>Architecture Resolution</span>
                </div>
                <p className="text-body-sm font-body-sm text-on-surface">
                  “Retain TimescaleDB hypertable aggregation for sensor burst traffic during high-load highway accident scenarios.”
                </p>
              </div>
            </div>

            {/* Live Action Items */}
            <div className="flex flex-col gap-space-sm pt-space-xs">
              <div className="flex items-center justify-between text-label-sm font-label-sm text-outline">
                <span className="uppercase tracking-wider font-semibold">Live Action Items (2)</span>
                <span className="font-code-sm text-[11px] text-secondary">Auto-linking via MCP</span>
              </div>

              {/* Action Item 1 */}
              <div className="p-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-2 border border-surface-container">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded bg-primary text-on-primary flex items-center justify-center font-code-sm text-[10px] font-bold">
                      #1
                    </span>
                    <span className="text-label-sm font-label-sm font-semibold text-on-surface">
                      Ingestion Load Benchmark
                    </span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed font-code-sm text-[10px] font-medium">
                    GitHub MCP
                  </span>
                </div>
                <p className="text-body-sm font-body-sm text-on-surface-variant">
                  <span className="text-primary font-medium">@Sachin</span> to benchmark TimescaleDB ingest at 15,000 pkgs/sec using local runner mock.
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-label-sm font-label-sm text-outline">Due: Oct 26</span>
                  <button 
                    onClick={() => alert('Issue #842 created on GitHub repo acme/telemetry-core!')}
                    className="text-label-sm font-label-sm text-secondary hover:underline font-medium"
                  >
                    Create Issue →
                  </button>
                </div>
              </div>

              {/* Action Item 2 */}
              <div className="p-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-2 border border-surface-container">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded bg-primary text-on-primary flex items-center justify-center font-code-sm text-[10px] font-bold">
                      #2
                    </span>
                    <span className="text-label-sm font-label-sm font-semibold text-on-surface">
                      Migration Review
                    </span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-code-sm text-[10px]">
                    Pending
                  </span>
                </div>
                <p className="text-body-sm font-body-sm text-on-surface-variant">
                  <span className="text-primary font-medium">@Rahul</span> to review data migration scripts and verify backward compatibility.
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-label-sm font-label-sm text-outline">Due: Oct 25</span>
                  <button 
                    onClick={() => alert('Issue #843 created on GitHub repo acme/telemetry-core!')}
                    className="text-label-sm font-label-sm text-secondary hover:underline font-medium"
                  >
                    Create Issue →
                  </button>
                </div>
              </div>
            </div>

            {/* Post-Call Dispatch */}
            <div className="flex flex-col gap-space-xs pt-space-sm border-t border-surface-container">
              <span className="text-label-sm font-label-sm uppercase tracking-wider text-outline font-semibold">
                Post-Call Dispatch
              </span>
              <div className="grid grid-cols-2 gap-space-xs pt-1">
                <button 
                  onClick={() => alert('Transcript and summary exported to Slack / Channel stream.')}
                  className="py-2 px-2.5 rounded bg-surface-container-low hover:bg-surface-container text-on-surface text-label-sm font-label-sm flex items-center justify-center gap-1.5 transition-colors border border-surface-container"
                >
                  <span className="material-symbols-outlined text-[15px]">send</span>
                  <span>Send to Squad</span>
                </button>
                <button 
                  onClick={() => alert('Markdown artifact generated with audio timestamps and schema decisions.')}
                  className="py-2 px-2.5 rounded bg-surface-container-low hover:bg-surface-container text-on-surface text-label-sm font-label-sm flex items-center justify-center gap-1.5 transition-colors border border-surface-container"
                >
                  <span className="material-symbols-outlined text-[15px]">description</span>
                  <span>Export MD</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
