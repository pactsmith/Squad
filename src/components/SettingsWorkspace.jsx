import React, { useState } from 'react';

export default function SettingsWorkspace() {
  const [activeMode, setActiveMode] = useState('multi-agent');
  const [toggles, setToggles] = useState({
    processMessages: true,
    requireApproval: true,
    askSpecialist: true,
    quietNotifications: false,
    showActivityLog: true,
  });
  const [specialistExpiresIn, setSpecialistExpiresIn] = useState('1h 48m');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const toggleSwitch = (key) => {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden">
      {/* LEFT SETTINGS MASTER LIST */}
      <aside className="w-[260px] md:w-[280px] lg:w-[320px] xl:w-[350px] flex-shrink-0 bg-surface-container-lowest border-r border-surface-container-high/60 h-full overflow-y-auto flex flex-col z-20 shadow-[0_1px_3px_rgba(43,58,74,0.03)]">
        {/* Settings Header & Search */}
        <div className="p-space-md pb-space-xs sticky top-0 bg-surface-container-lowest z-10 space-y-space-xs border-b border-surface-container-low">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-md text-headline-md text-on-surface font-semibold">Settings</h2>
            <span className="px-2 py-0.5 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant font-medium">
              v1.0.0
            </span>
          </div>
          <div className="flex items-center gap-space-xs px-space-sm py-1.5 rounded-lg bg-surface-container-low">
            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">search</span>
            <input
              className="w-full bg-transparent border-0 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              placeholder="Search settings, agents, permissions..."
              type="text"
            />
          </div>
        </div>

        {/* Profile Summary Card (Sachin Varma) */}
        <div className="p-space-md border-b border-surface-container-low bg-surface-container-low/40">
          <div className="flex items-center gap-3">
            <div className="relative flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline-sm text-body-lg font-semibold shadow-sm">
                SV
              </div>
              <span
                className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-tertiary-fixed border-2 border-surface-container-lowest"
                title="Active"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="font-headline-sm text-label-md text-on-surface truncate font-semibold">
                  Sachin Varma
                </h3>
                <span className="px-1.5 py-0.2 rounded bg-primary-container text-on-primary-container font-code-sm text-[10px] font-semibold">
                  Staff Eng
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                Building AI-powered products
              </p>
              <button 
                onClick={() => alert('Editing profile: Sachin Varma · Staff Systems Engineer')}
                className="inline-flex items-center gap-0.5 font-label-sm text-[11px] text-secondary hover:underline mt-0.5"
              >
                Edit profile <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>

        {/* Settings Navigation Items */}
        <div className="flex-1 overflow-y-auto px-space-xs py-space-xs space-y-space-sm">
          {/* Section: AI & Collaboration (Highlighted) */}
          <div className="space-y-0.5">
            <div className="flex items-center justify-between px-3 py-1">
              <span className="font-code-sm text-[10px] text-secondary uppercase tracking-wider font-semibold">
                AI & Collaboration
              </span>
              <span className="px-1.5 py-0.2 rounded bg-secondary-fixed text-on-secondary-fixed font-code-sm text-[9px] font-bold">
                Synapse Core
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container text-primary font-medium border-l-2 border-primary shadow-sm cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-secondary text-[20px]">smart_toy</span>
                <div className="min-w-0 text-left">
                  <p className="font-label-md text-label-md text-on-surface leading-tight font-semibold">
                    AI & Agents
                  </p>
                  <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                    Participation modes & permissions
                  </p>
                </div>
              </div>
              <span className="material-symbols-outlined text-primary text-[18px]">chevron_right</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-on-surface-variant text-[20px]">extension</span>
                <div className="min-w-0 text-left">
                  <p className="font-label-md text-label-md text-on-surface leading-tight">MCP & Tools</p>
                  <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                    GitHub, PostgreSQL, Project Files
                  </p>
                </div>
              </div>
              <span className="px-1.5 py-0.2 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant font-medium">
                2 active
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-on-surface-variant text-[20px]">security</span>
                <div className="min-w-0 text-left">
                  <p className="font-label-md text-label-md text-on-surface leading-tight">AI Privacy & Consent</p>
                  <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                    Zero-retention & prompt guardrails
                  </p>
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-on-surface-variant text-[20px]">history_edu</span>
                <div className="min-w-0 text-left">
                  <p className="font-label-md text-label-md text-on-surface leading-tight">Activity & Audit Logs</p>
                  <p className="font-body-sm text-[11px] text-on-surface-variant truncate">
                    Agent decision & tool call traces
                  </p>
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span>
            </div>
          </div>

          {/* Section: Account & Communication */}
          <div className="space-y-0.5 pt-1">
            <div className="px-3 py-1 font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
              Account & Communication
            </div>

            {[
              { icon: 'manage_accounts', label: 'Account & Security' },
              { icon: 'lock', label: 'Privacy & Disappearing Messages' },
              { icon: 'chat', label: 'Chats' },
              { icon: 'notifications', label: 'Notifications' },
              { icon: 'call', label: 'Calls' }
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between p-2 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-on-surface-variant text-[20px]">{item.icon}</span>
                  <span className="font-label-md text-label-md text-on-surface">{item.label}</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span>
              </div>
            ))}

            <div className="flex items-center justify-between p-2 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-on-surface-variant text-[20px]">database</span>
                <div className="min-w-0 text-left">
                  <p className="font-label-md text-label-md text-on-surface leading-tight">Storage & Data</p>
                  <p className="font-code-sm text-[10px] text-on-surface-variant truncate">
                    4.2 GB used · 2.4M tokens
                  </p>
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span>
            </div>

            <div className="flex items-center justify-between p-2 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-on-surface-variant text-[20px]">devices</span>
                <div className="min-w-0 text-left">
                  <p className="font-label-md text-label-md text-on-surface leading-tight">Linked Devices</p>
                  <p className="font-code-sm text-[10px] text-on-surface-variant truncate">
                    2 active (MacBook, Linux dev)
                  </p>
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span>
            </div>
          </div>

          {/* Section: Preferences & Support */}
          <div className="space-y-0.5 pt-1 pb-4">
            <div className="px-3 py-1 font-code-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
              Preferences & Support
            </div>
            {[
              { icon: 'palette', label: 'Appearance (Ivory / Dark)' },
              { icon: 'language', label: 'Language & Accessibility' },
              { icon: 'help', label: 'Help & System Health' }
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between p-2 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-on-surface-variant text-[20px]">{item.icon}</span>
                  <span className="font-label-md text-label-md text-on-surface">{item.label}</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant text-[18px]">chevron_right</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* RIGHT DETAIL PANE: AI & AGENTS SETTINGS */}
      <main className="flex-1 h-full overflow-y-auto bg-surface px-3 sm:px-space-md lg:px-gutter-lg py-space-md space-y-space-lg min-w-0">
        <div className="max-w-4xl mx-auto space-y-space-lg pb-12">
          {/* DETAIL HEADER */}
          <div className="border-b border-surface-container-high pb-space-md space-y-space-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-code-sm text-code-sm font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[13px]">tune</span>
                Scope: Workspace (Hackathon & Squads)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-code-sm text-[11px]">
                Updated: Today 10:40 AM
              </span>
              {saveSuccess && (
                <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[11px] font-bold flex items-center gap-1 animate-pulse">
                  <span className="material-symbols-outlined text-[14px]">check</span>
                  Changes Saved!
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h1 className="font-headline-lg text-headline-sm sm:text-headline-lg text-on-surface font-semibold">
                AI & Agents
              </h1>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => {
                    setActiveMode('multi-agent');
                    setToggles({
                      processMessages: true,
                      requireApproval: true,
                      askSpecialist: true,
                      quietNotifications: false,
                      showActivityLog: true,
                    });
                    alert('Settings reset to system defaults.');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                  type="button"
                >
                  Reset Defaults
                </button>
                <button
                  onClick={handleSave}
                  className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                  type="button"
                >
                  Save Changes
                </button>
              </div>
            </div>

            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed max-w-3xl">
              Control how persistent AI teammates participate across your team channels, which tools and code repositories they can access, and where human sign-off is mandatory before executing actions.
            </p>
          </div>

          {/* SECTION 1: AI PARTICIPATION MODES */}
          <section className="space-y-space-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                AI Participation Modes
              </h2>
              <span className="font-code-sm text-code-sm text-on-surface-variant">Default for new squads</span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Select how autonomously AI agents participate in team discussions and squad threads.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-space-sm pt-1">
              {[
                { id: 'silent', icon: 'hearing', title: 'Silent', desc: 'AI observes context but does not respond', badge: 'Passive' },
                { id: 'hint', icon: 'lightbulb', title: 'Hint', desc: 'Lightweight suggestions when prompted', badge: 'Opt-in' },
                { id: 'correction', icon: 'fact_check', title: 'Correction', desc: 'Flags architectural or schema conflicts', badge: 'Guardrail' },
                { id: 'full-response', icon: 'chat', title: 'Full Response', desc: 'Agents answer directly in squad conversation', badge: 'Standard' },
                { id: 'multi-agent', icon: 'hub', title: 'Multi-Agent', desc: 'Tech Lead + Specialists deliberate autonomously', badge: 'Current Mode', isHighlight: true }
              ].map((mode) => {
                const isSelected = activeMode === mode.id;
                return (
                  <div
                    key={mode.id}
                    onClick={() => setActiveMode(mode.id)}
                    className={`p-space-sm rounded-xl cursor-pointer transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-2 border-primary bg-surface-container-lowest shadow-sm relative'
                        : 'border border-surface-container-high bg-surface-container-lowest hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className={`material-symbols-outlined text-[20px] ${isSelected ? 'text-secondary' : 'text-on-surface-variant'}`}>
                          {mode.icon}
                        </span>
                        {isSelected ? (
                          <span className="w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                            <span className="material-symbols-outlined text-on-primary text-[12px]">check</span>
                          </span>
                        ) : (
                          <span className="w-3 h-3 rounded-full border border-outline-variant" />
                        )}
                      </div>
                      <h3 className={`font-headline-sm text-body-sm font-semibold ${isSelected ? 'text-primary' : 'text-on-surface'}`}>
                        {mode.title}
                      </h3>
                      <p className="font-body-sm text-[11px] text-on-surface-variant leading-snug">
                        {mode.desc}
                      </p>
                    </div>
                    <span
                      className={`font-code-sm text-[9px] mt-2 self-start rounded px-1.5 py-0.5 font-semibold ${
                        isSelected
                          ? 'bg-primary-container text-on-primary'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {mode.badge}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* SECTION 2: GLOBAL AGENT DEFAULTS & GUARDRAILS */}
          <section className="space-y-space-sm">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
              Global Agent Defaults & Guardrails
            </h2>
            <div className="bg-surface-container-lowest rounded-xl border border-surface-container-high divide-y divide-surface-container-low shadow-xs">
              {/* Toggle 1 */}
              <div className="p-space-md flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">
                      Allow AI agents to process messages in conversations
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant">
                      Workspace Scope
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    Permits squad agents to parse stream context for real-time telemetry analysis and code consensus.
                  </p>
                </div>
                <div 
                  onClick={() => toggleSwitch('processMessages')}
                  className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative flex items-center p-0.5 ${
                    toggles.processMessages ? 'bg-primary' : 'bg-surface-container-highest'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${
                      toggles.processMessages ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Toggle 2 */}
              <div className="p-space-md flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">
                      Require human approval before external MCP actions
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed font-code-sm text-[10px] font-semibold">
                      Safety Gate
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    Mandatory confirmation modal before writing GitHub issues, executing DB migrations, or triggering webhooks.
                  </p>
                </div>
                <div 
                  onClick={() => toggleSwitch('requireApproval')}
                  className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative flex items-center p-0.5 ${
                    toggles.requireApproval ? 'bg-primary' : 'bg-surface-container-highest'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${
                      toggles.requireApproval ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Toggle 3 */}
              <div className="p-space-md flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">
                    Ask before adding a temporary specialist to a squad
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    Notifies squad administrators when a lead agent requests a time-boxed expert (e.g. Data Architect, Security Auditor).
                  </p>
                </div>
                <div 
                  onClick={() => toggleSwitch('askSpecialist')}
                  className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative flex items-center p-0.5 ${
                    toggles.askSpecialist ? 'bg-primary' : 'bg-surface-container-highest'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${
                      toggles.askSpecialist ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Toggle 4 */}
              <div className="p-space-md flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">
                    Quiet AI Activity (Notification Filter)
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    Only send desktop and mobile alerts when human intervention or action approval is required.
                  </p>
                </div>
                <div 
                  onClick={() => toggleSwitch('quietNotifications')}
                  className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative flex items-center p-0.5 ${
                    toggles.quietNotifications ? 'bg-primary' : 'bg-surface-container-highest'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${
                      toggles.quietNotifications ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Toggle 5 */}
              <div className="p-space-md flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">
                    Log AI Activity Events (Observability)
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    Record operational events (invocations, tool usage, duration) in the AI Activity drawer without exposing private reasoning traces.
                  </p>
                </div>
                <div 
                  onClick={() => toggleSwitch('showActivityLog')}
                  className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative flex items-center p-0.5 ${
                    toggles.showActivityLog ? 'bg-primary' : 'bg-surface-container-highest'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 bg-on-primary rounded-full shadow-md transform transition-transform ${
                      toggles.showActivityLog ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 3: ACTIVE SQUAD AGENTS & LIFECYCLE */}
          <section className="space-y-space-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                Active Squad Agents & Lifecycle
              </h2>
              <button 
                onClick={() => alert('Add specialist agent dialog: Security Auditor, Database Tuning Specialist, or Frontend QA.')}
                className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-label-sm flex items-center gap-1 transition-colors font-medium"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                Add Specialist Agent
              </button>
            </div>

            <div className="space-y-2">
              {/* Agent 1: Tech Lead */}
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[22px]">terminal</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-headline-sm text-body-lg text-on-surface font-semibold">
                        Tech Lead Agent
                      </h3>
                      <span className="px-2 py-0.2 rounded bg-surface-container font-code-sm text-[10px] text-primary uppercase font-bold">
                        Permanent Member
                      </span>
                      <span className="w-2 h-2 rounded-full bg-tertiary-fixed" title="Status: Active" />
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Autonomous Systems & Code Deliberation node for architecture review
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-surface-container-low font-code-sm text-[11px] text-on-surface-variant">
                        MCP: GitHub (Write)
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container-low font-code-sm text-[11px] text-on-surface-variant">
                        MCP: PostgreSQL (Read)
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container-low font-code-sm text-[11px] text-on-surface-variant">
                        Autonomous Specialist Invite
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button 
                    onClick={() => alert('Configuring Tech Lead Agent parameters')}
                    className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface font-label-sm text-label-sm transition-colors"
                  >
                    Configure
                  </button>
                  <button className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container">
                    <span className="material-symbols-outlined text-[18px]">more_vert</span>
                  </button>
                </div>
              </div>

              {/* Agent 2: QA Verification */}
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-surface-container-high flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-container text-on-surface flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[22px]">flaky</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-headline-sm text-body-lg text-on-surface font-semibold">
                        QA Verification Agent
                      </h3>
                      <span className="px-2 py-0.2 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant uppercase font-bold">
                        Permanent Member
                      </span>
                      <span className="w-2 h-2 rounded-full bg-surface-variant" title="Status: Idle awaiting PR" />
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Runs automated regression specs, benchmark comparison, and PR health checks
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-surface-container-low font-code-sm text-[11px] text-on-surface-variant">
                        MCP: Project Files (Sync)
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container-low font-code-sm text-[11px] text-on-surface-variant">
                        Status: Awaiting PR Review
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button 
                    onClick={() => alert('Configuring QA Agent parameters')}
                    className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface font-label-sm text-label-sm transition-colors"
                  >
                    Configure
                  </button>
                  <button className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container">
                    <span className="material-symbols-outlined text-[18px]">more_vert</span>
                  </button>
                </div>
              </div>

              {/* Agent 3: Data Architect (Temporary) */}
              <div className="p-space-md rounded-xl bg-secondary-fixed/20 border border-secondary-fixed flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-secondary text-on-secondary flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[22px]">schema</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-headline-sm text-body-lg text-on-surface font-semibold">
                        Data Architect Agent
                      </h3>
                      <span className="px-2 py-0.2 rounded bg-secondary-fixed text-on-secondary-fixed font-code-sm text-[10px] uppercase font-bold">
                        Temporary Specialist
                      </span>
                      <span className="px-2 py-0.2 rounded-full bg-secondary text-on-secondary font-code-sm text-[10px]">
                        Expires in {specialistExpiresIn}
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Invited by Tech Lead for high-velocity telemetry schema benchmark & TimescaleDB evaluation
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-surface-container-lowest font-code-sm text-[11px] text-secondary font-medium">
                        Session #402 (2h allotment)
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container-lowest font-code-sm text-[11px] text-on-surface-variant">
                        Auto-revoking MCP access
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button 
                    onClick={() => {
                      setSpecialistExpiresIn('3h 48m');
                      alert('Data Architect session extended by +2 hours.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-surface-container text-on-surface font-label-sm text-label-sm border border-secondary-fixed transition-colors font-medium"
                  >
                    Extend Time
                  </button>
                  <button 
                    onClick={() => {
                      alert('Data Architect session revoked and specialist removed from squad.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary-container text-on-secondary font-label-sm text-label-sm transition-colors font-medium"
                  >
                    Revoke Now
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 4: PRIVACY VS AI PROCESSING EDUCATIONAL CALLOUT */}
          <section className="bg-surface-container-low rounded-xl p-space-md border border-surface-container-high space-y-space-sm shadow-xs">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-secondary text-[24px] flex-shrink-0 mt-0.5">
                shield_with_heart
              </span>
              <div className="space-y-1">
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                  End-to-End Encryption vs. AI Collaboration Mode
                </h3>
                <p className="font-body-sm text-body-md text-on-surface-variant leading-relaxed">
                  Synapse allows teams to choose between pure client-side E2EE (where no server or AI can decipher messages) and Server-Processed AI Collaboration (where an isolated, zero-retention enclave deliberates on squad discussions).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-sm pt-2">
              <div className="p-space-sm rounded-lg bg-surface-container-lowest border border-surface-container-high">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 font-headline-sm text-body-sm text-on-surface font-semibold">
                    <span className="material-symbols-outlined text-primary text-[18px]">lock</span>
                    Maximum Privacy (Pure E2EE)
                  </div>
                  <span className="font-code-sm text-[11px] text-on-surface-variant">No AI</span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant leading-normal">
                  Cryptographic keys stay exclusively on member devices. AI agents, MCP automated integrations, and orchestration streams are disabled.
                </p>
              </div>

              <div className="p-space-sm rounded-lg bg-surface-container-lowest border-2 border-primary shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 font-headline-sm text-body-sm text-primary font-bold">
                    <span className="material-symbols-outlined text-secondary text-[18px]">verified_user</span>
                    AI Collaboration Enclave (Active)
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-primary text-on-primary font-code-sm text-[9px] font-semibold">
                    Selected
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface leading-normal">
                  Zero data retention enclave. Messages decrypted solely for ephemeral runtime processing and discarded immediately after response generation.
                </p>
              </div>
            </div>
          </section>

          {/* SECTION 5: DATA RESIDENCY & AUDIT SUMMARY */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-space-sm rounded-lg bg-surface-container text-on-surface-variant font-code-sm text-code-sm border border-surface-container-high">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-primary font-medium">
                <span className="material-symbols-outlined text-[16px] text-tertiary">dns</span>
                Primary Storage: India (Mumbai Central)
              </span>
              <span>·</span>
              <span>Audit Logging: 100% of Agent Calls Logged</span>
            </div>
            <button 
              onClick={() => alert('Downloading India Data Residency & ISO/IEC 27001 Cryptographic Audit Report (PDF)...')}
              className="text-secondary hover:underline font-label-sm text-label-sm flex items-center gap-1 font-medium"
            >
              Download Compliance Audit Report <span className="material-symbols-outlined text-[14px]">download</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
