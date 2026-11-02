import { useState, useEffect } from 'react';
import { authStore } from '../data/authStore';

export default function SettingsWorkspace() {
  const currentUser = authStore.getCurrentUser() || { name: 'Team Member', role: 'Software Engineer', avatar: 'TM' };
  // Navigation & Search State
  const [activeSection, setActiveSection] = useState('ai-agents');
  const [searchQuery, setSearchQuery] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Resizable Sidebar State
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => {
      // 68px offset for NavigationRail on the left
      const newWidth = Math.min(Math.max(e.clientX - 68, 240), 540);
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  // AI & Guardrails State
  const [activeMode, setActiveMode] = useState('multi-agent');
  const [specialistExpiresIn, setSpecialistExpiresIn] = useState('1h 48m');
  const [dataResidency, setDataResidency] = useState('in-mumbai');

  // Toggle Switches State
  const [toggles, setToggles] = useState({
    processMessages: true,
    requireApproval: true,
    askSpecialist: true,
    quietNotifications: false,
    showActivityLog: true,
    e2eeEnclave: true,
    enterToSend: true,
    autoDownloadMedia: true,
    highContrast: false,
    reducedMotion: false,
    noiseSuppression: true,
    backgroundBlur: false,
    readReceipts: true,
  });

  // Preferences & Customization State
  const [doodleOpacity, setDoodleOpacity] = useState(0.15);
  const [fontScale, setFontScale] = useState(14);
  const [theme, setTheme] = useState('ivory'); // 'ivory' | 'dark' | 'system'
  const [disappearingTimer, setDisappearingTimer] = useState('off');
  const [selectedLanguage, setSelectedLanguage] = useState('en');

  // Modals & Active Data State
  const [showAddMcpModal, setShowAddMcpModal] = useState(false);
  const [newMcpName, setNewMcpName] = useState('');
  const [newMcpUrl, setNewMcpUrl] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);

  // Mock Active Linked Devices
  const [activeSessions, setActiveSessions] = useState([
    { id: 1, name: 'MacBook Pro 16" · Chrome', location: 'Mumbai, India', ip: '103.22.41.12', active: 'Active now (This Device)', icon: 'laptop_mac' },
    { id: 2, name: 'Linux Dev Workstation · VS Code', location: 'Pune, India', ip: '103.22.42.88', active: 'Active 2h ago', icon: 'desktop_windows' }
  ]);

  // Mock Connected MCP Tool Servers
  const [mcpServers, setMcpServers] = useState([
    { id: 'github', name: 'GitHub Integration', status: 'Connected', badge: 'Write', desc: 'Pull requests, issue tracking & code search', icon: 'code', active: true },
    { id: 'postgres', name: 'PostgreSQL Telemetry DB', status: 'Connected', badge: 'Read', desc: 'Read-only analytics query engine', icon: 'database', active: true },
    { id: 'files', name: 'Local Project Workspace', status: 'Syncing', badge: 'Full Access', desc: 'File tree inspection & diff generation', icon: 'folder', active: true }
  ]);

  const toggleSwitch = (key) => {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleSave = () => {
    triggerToast('Settings updated & saved successfully!');
  };

  // Helper for rendering left menu item
  const renderMenuItem = (id, icon, label, subtext, badgeText, badgeColor = 'bg-surface-container text-on-surface-variant') => {
    const isSelected = activeSection === id;
    return (
      <div
        key={id}
        onClick={() => setActiveSection(id)}
        className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all ${
          isSelected
            ? 'glass-card text-primary font-medium border-l-2 border-primary shadow-xs'
            : 'text-on-surface hover:bg-surface-container-low'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${isSelected ? 'glass-icon-btn-active text-white' : 'glass-icon-btn text-on-surface-variant'}`}>
            <span className="material-symbols-outlined text-[18px]">{icon}</span>
          </div>
          <div className="min-w-0 text-left">
            <p className={`font-label-md text-label-md truncate ${isSelected ? 'font-semibold text-on-surface' : 'text-on-surface'}`}>{label}</p>
            {subtext && <p className="font-body-sm text-[11px] text-on-surface-variant truncate">{subtext}</p>}
          </div>
        </div>
        {badgeText ? (
          <span className={`px-1.5 py-0.2 rounded font-code-sm text-[10px] font-medium flex-shrink-0 ${badgeColor}`}>{badgeText}</span>
        ) : (
          <span className={`material-symbols-outlined text-[18px] ${isSelected ? 'text-primary' : 'text-on-surface-variant/60'}`}>chevron_right</span>
        )}
      </div>
    );
  };

  // Menu items list for search filtering
  const allNavSections = [
    { id: 'ai-agents', group: 'AI & Collaboration', icon: 'smart_toy', label: 'AI & Agents', subtext: 'Participation modes & permissions', badge: 'Core' },
    { id: 'mcp-tools', group: 'AI & Collaboration', icon: 'extension', label: 'MCP & Tools', subtext: 'GitHub, PostgreSQL, Files', badge: `${mcpServers.filter(s=>s.active).length} active` },
    { id: 'ai-privacy', group: 'AI & Collaboration', icon: 'security', label: 'AI Privacy & Consent', subtext: 'Zero-retention & prompt guardrails' },
    { id: 'activity-logs', group: 'AI & Collaboration', icon: 'history_edu', label: 'Activity & Audit Logs', subtext: 'Agent decision & tool call traces' },

    { id: 'account-security', group: 'Account & Communication', icon: 'manage_accounts', label: 'Account & Security', subtext: 'Profile, password & keys' },
    { id: 'privacy-messages', group: 'Account & Communication', icon: 'lock', label: 'Privacy & Disappearing Messages', subtext: 'E2EE fingerprints & auto-delete' },
    { id: 'chats-settings', group: 'Account & Communication', icon: 'chat', label: 'Chats & Wallpapers', subtext: 'Vector pattern, text scale, enter key' },
    { id: 'notifications', group: 'Account & Communication', icon: 'notifications', label: 'Notifications', subtext: 'Sound alerts & quiet hours' },
    { id: 'calls-settings', group: 'Account & Communication', icon: 'call', label: 'Calls & Hardware', subtext: 'Mic/camera, AI noise cancellation' },
    { id: 'storage-data', group: 'Account & Communication', icon: 'database', label: 'Storage & Data', subtext: '4.2 GB used · 2.4M tokens', badge: '4.2 GB' },
    { id: 'linked-devices', group: 'Account & Communication', icon: 'devices', label: 'Linked Devices', subtext: '2 active (MacBook, Linux)', badge: `${activeSessions.length} active` },

    { id: 'appearance', group: 'Preferences & Support', icon: 'palette', label: 'Appearance', subtext: 'Ivory Light / Dark Slate theme' },
    { id: 'language', group: 'Preferences & Support', icon: 'language', label: 'Language & Accessibility', subtext: 'Language, contrast & motion' },
    { id: 'help-health', group: 'Preferences & Support', icon: 'help', label: 'Help & System Health', subtext: 'v1.0.0 · Latency & diagnostics' }
  ];

  const filteredSections = allNavSections.filter(s => 
    s.label.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.subtext?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden">
      {/* LEFT SETTINGS MASTER LIST (RESIZABLE) */}
      <aside
        style={{ width: `${sidebarWidth}px` }}
        className="relative flex-shrink-0 bg-surface-container-lowest border-r border-surface-container-high/60 h-full overflow-y-auto flex flex-col z-20 shadow-[0_1px_3px_rgba(0,0,0,0.03)] select-none"
      >
        {/* Resize Handle (Right Border) */}
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          className="absolute top-0 -right-1 w-2.5 h-full cursor-col-resize hover:bg-primary/20 active:bg-primary/40 transition-colors z-40 group flex items-center justify-center"
          title="Drag to resize settings sidebar"
        >
          <div className={`w-0.5 h-10 rounded-full transition-colors ${isDragging ? 'bg-primary' : 'bg-outline/20 group-hover:bg-primary/80'}`} />
        </div>
        {/* Header & Search */}
        <div className="p-space-md pb-space-xs sticky top-0 bg-surface-container-lowest z-10 space-y-space-xs border-b border-surface-container-low">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-md text-headline-md text-on-surface font-semibold">Settings</h2>
            <span className="px-2 py-0.5 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant font-medium">
              v1.0.0
            </span>
          </div>
          <div className="flex items-center gap-space-xs px-space-sm py-1.5 rounded-xl glass-icon-btn focus-within:border-primary/40 transition-all">
            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">search</span>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-0 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              placeholder="Search settings, agents, permissions..."
              type="text"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined text-[16px]">cancel</span>
              </button>
            )}
          </div>
        </div>

        {/* User Profile Card */}
        <div className="p-space-md border-b border-surface-container-low bg-surface-container-low/40">
          <div className="flex items-center gap-3">
            <div className="relative flex-shrink-0">
              <div className="w-11 h-11 rounded-full glass-icon-avatar bg-primary text-on-primary flex items-center justify-center font-headline-sm text-body-md font-semibold shadow-xs">
                {currentUser.avatar || 'ME'}
              </div>
              <span
                className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-tertiary-fixed border-2 border-surface-container-lowest"
                title="Online & Synchronized"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="font-headline-sm text-label-md text-on-surface truncate font-semibold">
                  {currentUser.name}
                </h3>
                <span className="px-1.5 py-0.2 rounded bg-primary-container text-on-primary-container font-code-sm text-[10px] font-semibold">
                  {currentUser.role?.split(' ')?.[0] || 'Member'}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                {currentUser.role || 'Software Engineer'}
              </p>
              <button 
                onClick={() => setActiveSection('account-security')}
                className="inline-flex items-center gap-0.5 font-label-sm text-[11px] text-secondary hover:underline mt-0.5"
              >
                Edit profile <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Nav Menu */}
        <div className="flex-1 overflow-y-auto px-space-xs py-space-xs space-y-space-md">
          {['AI & Collaboration', 'Account & Communication', 'Preferences & Support'].map((groupName) => {
            const groupItems = filteredSections.filter(s => s.group === groupName);
            if (groupItems.length === 0) return null;

            return (
              <div key={groupName} className="space-y-0.5">
                <div className="px-3 py-1 font-code-sm text-[10px] text-secondary uppercase tracking-wider font-semibold">
                  {groupName}
                </div>
                {groupItems.map(item => renderMenuItem(item.id, item.icon, item.label, item.subtext, item.badge))}
              </div>
            );
          })}
        </div>
      </aside>

      {/* RIGHT DETAIL PANE */}
      <main className="flex-1 h-full overflow-y-auto bg-surface px-3 sm:px-space-md lg:px-gutter-lg py-space-md space-y-space-lg min-w-0 relative">
        <div className="max-w-4xl mx-auto space-y-space-lg pb-16">
          {/* Top Save & Notification Banner */}
          <div className="flex items-center justify-between gap-3 border-b border-surface-container-high pb-space-md flex-wrap">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-code-sm text-code-sm font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[13px]">tune</span>
                  Workspace Scope
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-code-sm text-[11px]">
                  Client-side Synapse Core
                </span>
                {saveSuccess && (
                  <span className="px-3 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[11px] font-bold flex items-center gap-1 animate-pulse">
                    <span className="material-symbols-outlined text-[14px]">check_circle</span>
                    {toastMessage || 'Saved!'}
                  </span>
                )}
              </div>
              <h1 className="font-headline-lg text-headline-sm sm:text-headline-lg text-on-surface font-semibold capitalize">
                {allNavSections.find(s => s.id === activeSection)?.label || 'Settings'}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setToggles({
                    processMessages: true,
                    requireApproval: true,
                    askSpecialist: true,
                    quietNotifications: false,
                    showActivityLog: true,
                    e2eeEnclave: true,
                    enterToSend: true,
                    autoDownloadMedia: true,
                    highContrast: false,
                    reducedMotion: false,
                    noiseSuppression: true,
                    backgroundBlur: false,
                    readReceipts: true,
                  });
                  setDoodleOpacity(0.15);
                  setFontScale(14);
                  setTheme('ivory');
                  triggerToast('Settings reset to default!');
                }}
                className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors"
              >
                Reset Defaults
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md shadow-xs transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>

          {/* VIEW 1: AI & AGENTS */}
          {activeSection === 'ai-agents' && (
            <div className="space-y-space-lg">
              {/* Participation Modes */}
              <section className="space-y-space-sm">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">AI Participation Modes</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Select how autonomously AI agents participate in team discussions.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-space-sm pt-1">
                  {[
                    { id: 'silent', icon: 'hearing', title: 'Silent', desc: 'AI observes context but does not respond', badge: 'Passive' },
                    { id: 'hint', icon: 'lightbulb', title: 'Hint', desc: 'Lightweight suggestions when prompted', badge: 'Opt-in' },
                    { id: 'correction', icon: 'fact_check', title: 'Correction', desc: 'Flags schema & architectural conflicts', badge: 'Guardrail' },
                    { id: 'full-response', icon: 'chat', title: 'Full Response', desc: 'Agents answer directly in squad conversation', badge: 'Standard' },
                    { id: 'multi-agent', icon: 'hub', title: 'Multi-Agent', desc: 'Tech Lead + Specialists deliberate autonomously', badge: 'Active', isHighlight: true }
                  ].map((mode) => {
                    const isSelected = activeMode === mode.id;
                    return (
                      <div
                        key={mode.id}
                        onClick={() => setActiveMode(mode.id)}
                        className={`p-space-sm rounded-xl cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected ? 'border-2 border-primary bg-surface-container-lowest shadow-xs' : 'border border-surface-container-high bg-surface-container-lowest hover:bg-surface-container-low'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isSelected ? 'glass-icon-btn-active text-white' : 'glass-icon-badge text-on-surface-variant'}`}>
                              <span className="material-symbols-outlined text-[18px]">{mode.icon}</span>
                            </div>
                            {isSelected ? (
                              <span className="w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                                <span className="material-symbols-outlined text-on-primary text-[12px]">check</span>
                              </span>
                            ) : (
                              <span className="w-3 h-3 rounded-full border border-outline-variant" />
                            )}
                          </div>
                          <h3 className={`font-headline-sm text-body-sm font-semibold ${isSelected ? 'text-primary' : 'text-on-surface'}`}>{mode.title}</h3>
                          <p className="font-body-sm text-[11px] text-on-surface-variant leading-snug">{mode.desc}</p>
                        </div>
                        <span className={`font-code-sm text-[9px] mt-2 self-start rounded px-1.5 py-0.5 font-semibold ${isSelected ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                          {mode.badge}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Guardrails Toggles */}
              <section className="space-y-space-sm">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Global Guardrails</h2>
                <div className="bg-surface-container-lowest rounded-xl border border-surface-container-high divide-y divide-surface-container-low shadow-xs">
                  <div className="p-space-md flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Allow AI agents to process messages</h3>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Permits squad agents to parse stream context for real-time telemetry analysis.</p>
                    </div>
                    <div onClick={() => toggleSwitch('processMessages')} className={`w-11 h-6 rounded-full cursor-pointer relative flex items-center p-0.5 transition-colors ${toggles.processMessages ? 'bg-primary' : 'bg-surface-container-highest'}`}>
                      <span className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${toggles.processMessages ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                  </div>

                  <div className="p-space-md flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Require human approval before external MCP actions</h3>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Mandatory sign-off before writing GitHub issues or executing DB operations.</p>
                    </div>
                    <div onClick={() => toggleSwitch('requireApproval')} className={`w-11 h-6 rounded-full cursor-pointer relative flex items-center p-0.5 transition-colors ${toggles.requireApproval ? 'bg-primary' : 'bg-surface-container-highest'}`}>
                      <span className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${toggles.requireApproval ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                  </div>
                </div>
              </section>

              {/* Specialist Agents Lifecycle */}
              <section className="space-y-space-sm">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Active Agents & Specialist Lifecycle</h2>
                <div className="space-y-2">
                  <div className="p-space-md rounded-xl bg-secondary-fixed/20 border border-secondary-fixed flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl glass-icon-badge text-secondary flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[22px]">schema</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-headline-sm text-body-lg text-on-surface font-semibold">Data Architect Agent</h3>
                          <span className="px-2 py-0.2 rounded bg-secondary-fixed text-on-secondary-fixed font-code-sm text-[10px] uppercase font-bold">Temporary Specialist</span>
                          <span className="px-2 py-0.2 rounded-full bg-secondary text-on-secondary font-code-sm text-[10px]">Expires in {specialistExpiresIn}</span>
                        </div>
                        <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Invited for high-velocity telemetry schema benchmark & TimescaleDB evaluation.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button onClick={() => { setSpecialistExpiresIn('3h 48m'); triggerToast('Specialist time extended by +2 hours'); }} className="px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface font-label-sm text-label-sm border border-secondary-fixed hover:bg-surface-container">Extend Time</button>
                      <button onClick={() => triggerToast('Data Architect agent session revoked')} className="px-3 py-1.5 rounded-lg bg-secondary text-on-secondary font-label-sm text-label-sm hover:bg-secondary-container">Revoke Now</button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* VIEW 2: MCP & TOOLS */}
          {activeSection === 'mcp-tools' && (
            <div className="space-y-space-md">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Connected MCP Server Gateways</h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Manage model context protocol tool endpoints available to squad agents.</p>
                </div>
                <button onClick={() => setShowAddMcpModal(true)} className="px-3.5 py-1.5 rounded-xl glass-icon-btn-active text-white font-label-md text-label-md flex items-center gap-1.5 shadow-xs">
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  <span>Add MCP Server</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                {mcpServers.map((server) => (
                  <div key={server.id} className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-xs shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl glass-icon-badge text-primary flex items-center justify-center">
                          <span className="material-symbols-outlined text-[20px]">{server.icon}</span>
                        </div>
                        <div>
                          <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">{server.name}</h3>
                          <span className="font-code-sm text-[11px] text-tertiary font-medium">● {server.status}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant uppercase font-bold">{server.badge}</span>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">{server.desc}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-surface-container-low">
                      <span className="font-code-sm text-[11px] text-on-surface-variant">JSON-RPC / stdio</span>
                      <button onClick={() => {
                        setMcpServers(prev => prev.map(s => s.id === server.id ? { ...s, active: !s.active } : s));
                        triggerToast(`${server.name} status updated`);
                      }} className={`px-2.5 py-1 rounded-lg text-label-sm font-label-sm ${server.active ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20' : 'bg-surface-container text-on-surface-variant'}`}>
                        {server.active ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 3: AI PRIVACY & CONSENT */}
          {activeSection === 'ai-privacy' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">AI Enclave & Data Residency</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Zero-Data-Retention Enclave Processing</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Stream context is decrypted solely in volatile RAM during execution and purged immediately after response generation.</p>
                  </div>
                  <div onClick={() => toggleSwitch('e2eeEnclave')} className={`w-11 h-6 rounded-full cursor-pointer relative flex items-center p-0.5 transition-colors ${toggles.e2eeEnclave ? 'bg-primary' : 'bg-surface-container-highest'}`}>
                    <span className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${toggles.e2eeEnclave ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </div>

                <div className="pt-space-xs border-t border-surface-container-low space-y-space-xs">
                  <label className="font-label-md text-label-md text-on-surface font-semibold block">Primary Storage & Data Residency Region</label>
                  <select value={dataResidency} onChange={(e) => setDataResidency(e.target.value)} className="w-full sm:w-80 p-2 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none">
                    <option value="in-mumbai">🇮🇳 India (Mumbai Central) - Active</option>
                    <option value="eu-frankfurt">🇪🇺 EU (Frankfurt)</option>
                    <option value="us-east">🇺🇸 US (N. Virginia)</option>
                  </select>
                </div>
              </div>

              <button onClick={() => triggerToast('Compliance Audit PDF downloaded!')} className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-label-md text-label-md flex items-center gap-1.5 shadow-xs">
                <span className="material-symbols-outlined text-[18px]">download</span> Download ISO/IEC 27001 Cryptographic Audit Report
              </button>
            </div>
          )}

          {/* VIEW 4: ACTIVITY & AUDIT LOGS */}
          {activeSection === 'activity-logs' && (
            <div className="space-y-space-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Agent Activity & Decision Audit Trace</h2>
                <button onClick={() => triggerToast('Audit log CSV exported!')} className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm text-label-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">file_download</span> Export CSV
                </button>
              </div>

              <div className="bg-surface-container-lowest rounded-xl border border-surface-container-high divide-y divide-surface-container-low font-code-sm text-[12px] shadow-xs">
                {[
                  { time: '10:42:15 AM', agent: 'Tech Lead Agent', action: 'Invoked MCP GitHub tool: create_issue #841', status: 'Approved', color: 'text-emerald-600' },
                  { time: '10:38:00 AM', agent: 'Data Architect Agent', action: 'Evaluated TimescaleDB hypertable partition schema', status: 'Completed', color: 'text-primary' },
                  { time: '10:15:22 AM', agent: 'QA Verification Agent', action: 'Ran regression suite spec: 142 tests passed', status: 'Passed', color: 'text-emerald-600' },
                  { time: '09:50:11 AM', agent: 'System Sentinel', action: 'Verified zero-retention memory enclave handshake', status: 'Verified', color: 'text-secondary' }
                ].map((log, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between gap-3 hover:bg-surface-container-low/50">
                    <div className="flex items-center gap-3">
                      <span className="text-on-surface-variant/70">{log.time}</span>
                      <span className="font-semibold text-on-surface">{log.agent}:</span>
                      <span className="text-on-surface-variant truncate">{log.action}</span>
                    </div>
                    <span className={`font-semibold ${log.color}`}>{log.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 5: ACCOUNT & SECURITY */}
          {activeSection === 'account-security' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Account & Security Details</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                  <div>
                    <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">Full Name</label>
                    <input defaultValue={currentUser.name || ''} className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none" />
                  </div>
                  <div>
                    <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">Role Title</label>
                    <input defaultValue={currentUser.role || ''} className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none" />
                  </div>
                </div>

                <div className="pt-space-xs border-t border-surface-container-low flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Hardware Passkey Authentication</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">FIDO2 / WebAuthn touch sensor enabled for workspace access.</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 font-code-sm text-[11px] font-semibold">Active</span>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 6: PRIVACY & DISAPPEARING MESSAGES */}
          {activeSection === 'privacy-messages' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Disappearing Messages & Key Fingerprints</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div>
                  <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">Default Disappearing Messages Timer</label>
                  <select value={disappearingTimer} onChange={(e) => { setDisappearingTimer(e.target.value); triggerToast('Disappearing timer updated'); }} className="w-full sm:w-80 p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none">
                    <option value="off">Off (Keep messages indefinitely)</option>
                    <option value="24h">24 Hours</option>
                    <option value="7d">7 Days</option>
                    <option value="90d">90 Days</option>
                  </select>
                </div>

                <div className="pt-space-xs border-t border-surface-container-low flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Read Receipts & Typing Status</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Show when you have read messages or are typing in squad channels.</p>
                  </div>
                  <div onClick={() => toggleSwitch('readReceipts')} className={`w-11 h-6 rounded-full cursor-pointer relative flex items-center p-0.5 transition-colors ${toggles.readReceipts ? 'bg-primary' : 'bg-surface-container-highest'}`}>
                    <span className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${toggles.readReceipts ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 7: CHATS & WALLPAPERS */}
          {activeSection === 'chats-settings' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Chats & Background Customization</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                {/* Background Pattern Slider */}
                <div className="space-y-space-xs">
                  <div className="flex items-center justify-between">
                    <label className="font-headline-sm text-label-md text-on-surface font-semibold">Vector Doodle Background Pattern Opacity</label>
                    <span className="font-code-sm text-[12px] text-primary font-bold">{Math.round(doodleOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="0.4"
                    step="0.01"
                    value={doodleOpacity}
                    onChange={(e) => setDoodleOpacity(parseFloat(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                  <p className="font-body-sm text-[11px] text-on-surface-variant">Adjust intensity of the WhatsApp/Telegram vector pattern overlay in conversation streams.</p>
                </div>

                {/* Font Scaling */}
                <div className="pt-space-xs border-t border-surface-container-low space-y-space-xs">
                  <div className="flex items-center justify-between">
                    <label className="font-headline-sm text-label-md text-on-surface font-semibold">Chat Font Scale ({fontScale}px)</label>
                    <span className="font-code-sm text-[12px] text-secondary font-bold">{fontScale}px</span>
                  </div>
                  <input
                    type="range"
                    min="12"
                    max="18"
                    step="1"
                    value={fontScale}
                    onChange={(e) => setFontScale(parseInt(e.target.value))}
                    className="w-full accent-secondary cursor-pointer"
                  />
                  <p style={{ fontSize: `${fontScale}px` }} className="p-2 rounded bg-surface-container-low text-on-surface transition-all">
                    Sample Message Preview: "Tech Lead Agent created GitHub issue #841."
                  </p>
                </div>

                {/* Enter Key Send Switch */}
                <div className="pt-space-xs border-t border-surface-container-low flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Press Enter to Send Message</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">When disabled, Shift + Enter or clicking Send button dispatches messages.</p>
                  </div>
                  <div onClick={() => toggleSwitch('enterToSend')} className={`w-11 h-6 rounded-full cursor-pointer relative flex items-center p-0.5 transition-colors ${toggles.enterToSend ? 'bg-primary' : 'bg-surface-container-highest'}`}>
                    <span className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${toggles.enterToSend ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 8: NOTIFICATIONS */}
          {activeSection === 'notifications' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Notifications & Sound Preferences</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Quiet AI Activity (Notification Filter)</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Only send desktop alerts when human approval or sign-off is required.</p>
                  </div>
                  <div onClick={() => toggleSwitch('quietNotifications')} className={`w-11 h-6 rounded-full cursor-pointer relative flex items-center p-0.5 transition-colors ${toggles.quietNotifications ? 'bg-primary' : 'bg-surface-container-highest'}`}>
                    <span className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${toggles.quietNotifications ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </div>

                <div className="pt-space-xs border-t border-surface-container-low flex items-center justify-between">
                  <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Test In-App Chime Sound</h3>
                  <button onClick={() => triggerToast('🔊 Playing notification sound chime')} className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-label-sm flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">volume_up</span> Preview Sound
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 9: CALLS & HARDWARE */}
          {activeSection === 'calls-settings' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Calls & Media Hardware Devices</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                  <div>
                    <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">Microphone Input</label>
                    <select className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none">
                      <option>Default - MacBook Pro Microphone</option>
                      <option>External USB Headset</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">Speakers / Headphones</label>
                    <select className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none">
                      <option>Default - MacBook Pro Speakers</option>
                      <option>External Audio Output</option>
                    </select>
                  </div>
                </div>

                <div className="pt-space-xs border-t border-surface-container-low flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">AI Noise Suppression</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Filters ambient background noise during voice and video calls.</p>
                  </div>
                  <div onClick={() => toggleSwitch('noiseSuppression')} className={`w-11 h-6 rounded-full cursor-pointer relative flex items-center p-0.5 transition-colors ${toggles.noiseSuppression ? 'bg-primary' : 'bg-surface-container-highest'}`}>
                    <span className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${toggles.noiseSuppression ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 10: STORAGE & DATA */}
          {activeSection === 'storage-data' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Storage Usage & Data Consumption</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-headline-sm text-label-md text-on-surface font-semibold">Local Storage Usage (4.2 GB of 10 GB)</span>
                    <span className="font-code-sm text-[12px] text-primary font-bold">42% Used</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-surface-container-high overflow-hidden flex">
                    <div className="h-full bg-primary" style={{ width: '25%' }} title="Media & Files (2.5 GB)" />
                    <div className="h-full bg-secondary" style={{ width: '12%' }} title="Chat Logs (1.2 GB)" />
                    <div className="h-full bg-tertiary-fixed" style={{ width: '5%' }} title="Cache (0.5 GB)" />
                  </div>
                  <div className="flex items-center gap-4 mt-2 font-code-sm text-[11px] text-on-surface-variant">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary" /> Media (2.5 GB)</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-secondary" /> Messages (1.2 GB)</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-tertiary-fixed" /> Cache (0.5 GB)</span>
                  </div>
                </div>

                <div className="pt-space-xs border-t border-surface-container-low flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Clear Local Temporary Cache</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Frees temporary cached files without affecting conversation history.</p>
                  </div>
                  <button onClick={() => triggerToast('Local cache cleared (0.5 GB freed)')} className="px-3.5 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md">
                    Clear Cache
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 11: LINKED DEVICES */}
          {activeSection === 'linked-devices' && (
            <div className="space-y-space-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Active Sessions & Linked Devices</h2>
                <button onClick={() => setShowQrModal(true)} className="px-3.5 py-1.5 rounded-xl glass-icon-btn-active text-white font-label-md text-label-md flex items-center gap-1.5 shadow-xs">
                  <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
                  <span>Link New Device</span>
                </button>
              </div>

              <div className="space-y-2">
                {activeSessions.map((session) => (
                  <div key={session.id} className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high flex items-center justify-between gap-4 shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl glass-icon-badge text-primary flex items-center justify-center">
                        <span className="material-symbols-outlined text-[22px]">{session.icon}</span>
                      </div>
                      <div>
                        <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">{session.name}</h3>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">{session.location} · IP: {session.ip}</p>
                        <span className="font-code-sm text-[11px] text-tertiary font-medium">{session.active}</span>
                      </div>
                    </div>
                    {session.id !== 1 && (
                      <button onClick={() => {
                        setActiveSessions(prev => prev.filter(s => s.id !== session.id));
                        triggerToast(`Session revoked: ${session.name}`);
                      }} className="px-3 py-1.5 rounded-xl bg-secondary/10 hover:bg-secondary/20 text-secondary font-label-sm text-label-sm">
                        Revoke Session
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 12: APPEARANCE */}
          {activeSection === 'appearance' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Appearance & UI Theme</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div>
                  <label className="font-headline-sm text-label-md text-on-surface font-semibold block mb-2">Color Palette Theme</label>
                  <div className="grid grid-cols-3 gap-space-sm">
                    {[
                      { id: 'ivory', name: 'Ivory Light (#FAF9F5)', icon: 'light_mode', desc: 'Active Anthropic Ivory Canvas' },
                      { id: 'dark', name: 'Dark Slate', icon: 'dark_mode', desc: 'High contrast dark mode' },
                      { id: 'system', name: 'System Default', icon: 'desktop_windows', desc: 'Match OS preference' }
                    ].map((item) => (
                      <div
                        key={item.id}
                        onClick={() => { setTheme(item.id); triggerToast(`Theme set to ${item.name}`); }}
                        className={`p-space-sm rounded-xl cursor-pointer border transition-all ${
                          theme === item.id ? 'border-2 border-primary bg-surface-container-low shadow-xs' : 'border-surface-container-high hover:bg-surface-container-low'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg glass-icon-badge flex items-center justify-center text-primary mb-1">
                          <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                        </div>
                        <h3 className="font-headline-sm text-body-sm font-semibold text-on-surface">{item.name}</h3>
                        <p className="font-body-sm text-[11px] text-on-surface-variant mt-0.5">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 13: LANGUAGE & ACCESSIBILITY */}
          {activeSection === 'language' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Language & Accessibility Options</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div>
                  <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">Display Language</label>
                  <select value={selectedLanguage} onChange={(e) => { setSelectedLanguage(e.target.value); triggerToast('Language updated'); }} className="w-full sm:w-80 p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none">
                    <option value="en">English (United States)</option>
                    <option value="hi">Hindi (हिंदी)</option>
                    <option value="es">Spanish (Español)</option>
                    <option value="de">German (Deutsch)</option>
                  </select>
                </div>

                <div className="pt-space-xs border-t border-surface-container-low flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Reduced Motion Animations</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Minimizes smooth transit micro-animations across navigation views.</p>
                  </div>
                  <div onClick={() => toggleSwitch('reducedMotion')} className={`w-11 h-6 rounded-full cursor-pointer relative flex items-center p-0.5 transition-colors ${toggles.reducedMotion ? 'bg-primary' : 'bg-surface-container-highest'}`}>
                    <span className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${toggles.reducedMotion ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 14: HELP & SYSTEM HEALTH */}
          {activeSection === 'help-health' && (
            <div className="space-y-space-md">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Help, Version & System Health Matrix</h2>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                <div className="flex items-center justify-between border-b border-surface-container-low pb-3">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Synapse Engine Version</h3>
                    <p className="font-code-sm text-[12px] text-on-surface-variant">v1.0.0-release · React 18 / Vite 6 / Tailwind CSS</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 font-code-sm text-[11px] font-bold">● All Systems Operational</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm pt-1">
                  <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container-high">
                    <span className="font-code-sm text-[11px] text-on-surface-variant">MCP Gateway Latency</span>
                    <p className="font-headline-sm text-headline-sm text-primary font-bold mt-0.5">14 ms</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container-high">
                    <span className="font-code-sm text-[11px] text-on-surface-variant">Enclave Memory Handshake</span>
                    <p className="font-headline-sm text-headline-sm text-secondary font-bold mt-0.5">Zero Retention</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container-high">
                    <span className="font-code-sm text-[11px] text-on-surface-variant">Active Model Enclaves</span>
                    <p className="font-headline-sm text-headline-sm text-tertiary font-bold mt-0.5">Gemini 1.5 Pro</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* MODAL 1: ADD MCP SERVER */}
      {showAddMcpModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl border border-surface-container-high p-space-md w-full max-w-md space-y-space-md shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Add Custom MCP Server</h3>
              <button onClick={() => setShowAddMcpModal(false)} className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-space-xs">
              <label className="font-label-md text-label-md text-on-surface font-semibold block">Server Name</label>
              <input value={newMcpName} onChange={(e) => setNewMcpName(e.target.value)} placeholder="e.g. Redis Cache Gateway" className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none" />
            </div>
            <div className="space-y-space-xs">
              <label className="font-label-md text-label-md text-on-surface font-semibold block">Endpoint URL / Stdio Command</label>
              <input value={newMcpUrl} onChange={(e) => setNewMcpUrl(e.target.value)} placeholder="https://mcp.internal.net/v1 or stdio:npx server" className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none" />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={() => setShowAddMcpModal(false)} className="px-3 py-1.5 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md">Cancel</button>
              <button onClick={() => {
                if (newMcpName) {
                  setMcpServers(prev => [...prev, { id: Date.now().toString(), name: newMcpName, status: 'Connected', badge: 'Custom', desc: newMcpUrl || 'Custom stdio endpoint', icon: 'hub', active: true }]);
                  setNewMcpName('');
                  setNewMcpUrl('');
                  setShowAddMcpModal(false);
                  triggerToast('New MCP Server added successfully!');
                }
              }} className="px-4 py-1.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs">Add Endpoint</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: PAIR DEVICE QR MODAL */}
      {showQrModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-2xl border border-surface-container-high p-space-md w-full max-w-sm text-center space-y-space-md shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Link New Device</h3>
              <button onClick={() => setShowQrModal(false)} className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-4 bg-white rounded-xl inline-block shadow-inner mx-auto border border-surface-container-high">
              <svg width="140" height="140" viewBox="0 0 100 100" className="mx-auto">
                <rect width="100" height="100" fill="white" />
                <path d="M10 10h30v30h-30zM15 15v20h20v-20zM60 10h30v30h-30zM65 15v20h20v-20zM10 60h30v30h-30zM15 65v20h20v-20zM45 10h10v10h-10zM45 30h10v10h-10zM45 50h20v10h-20zM70 50h20v20h-20zM50 70h20v20h-20z" fill="#1C1917" />
              </svg>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Open Synapse mobile or desktop client and scan this QR code to authenticate instantly.</p>
            <button onClick={() => setShowQrModal(false)} className="w-full py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-xs">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
