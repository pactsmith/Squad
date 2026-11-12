import { useState, useEffect, useRef } from 'react';
import { useAuthStore, authStore } from '../data/authStore';
import { apiService } from '../data/apiService';

export default function SettingsWorkspace() {
  const auth = useAuthStore();
  const currentUser = auth.getCurrentUser() || { name: 'Team Member', role: 'Software Engineer', avatar: 'TM' };
  const fileInputRef = useRef(null);

  // Profile Form State
  const [profileName, setProfileName] = useState(currentUser.name || '');
  const [profileUsername, setProfileUsername] = useState(currentUser.username || '');
  const [profileRole, setProfileRole] = useState(currentUser.role || '');
  const [profileBio, setProfileBio] = useState(currentUser.bio || '');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(currentUser.avatarUrl || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Sync profile form state when currentUser updates (e.g., from Supabase on mount or realtime sync)
  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name || '');
      setProfileUsername(currentUser.username || '');
      setProfileRole(currentUser.role || '');
      setProfileBio(currentUser.bio || '');
      setProfileAvatarUrl(currentUser.avatarUrl || '');
    }
  }, [currentUser?.name, currentUser?.username, currentUser?.role, currentUser?.bio, currentUser?.avatarUrl]);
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

  const prefs = currentUser?.preferences || {};

  // AI & Guardrails State
  const [activeMode, setActiveMode] = useState(prefs.activeMode || 'multi-agent');
  const [specialistExpiresIn, setSpecialistExpiresIn] = useState(prefs.specialistExpiresIn || '1h 48m');
  const [dataResidency, setDataResidency] = useState(prefs.dataResidency || 'in-mumbai');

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
    ...(prefs.toggles || {})
  });

  // Preferences & Customization State
  const [doodleOpacity, setDoodleOpacity] = useState(prefs.doodleOpacity ?? 0.15);
  const [fontScale, setFontScale] = useState(prefs.fontScale ?? 14);
  const [theme, setTheme] = useState(prefs.theme || 'ivory-slate'); // Combination 1: Ivory & Slate Navy
  const [disappearingTimer, setDisappearingTimer] = useState(prefs.disappearingTimer || 'off');
  const [selectedLanguage, setSelectedLanguage] = useState(prefs.selectedLanguage || 'en');

  // Live cross-device sync: listen to authStore changes (which gets updated when other devices update profile preferences)
  useEffect(() => {
    const unsub = authStore.subscribe(() => {
      const u = authStore.getCurrentUser();
      if (u?.preferences) {
        const p = u.preferences;
        if (p.theme !== undefined) setTheme(p.theme);
        if (p.fontScale !== undefined) setFontScale(p.fontScale);
        if (p.doodleOpacity !== undefined) setDoodleOpacity(p.doodleOpacity);
        if (p.selectedLanguage !== undefined) setSelectedLanguage(p.selectedLanguage);
        if (p.dataResidency !== undefined) setDataResidency(p.dataResidency);
        if (p.activeMode !== undefined) setActiveMode(p.activeMode);
        if (p.specialistExpiresIn !== undefined) setSpecialistExpiresIn(p.specialistExpiresIn);
        if (p.disappearingTimer !== undefined) setDisappearingTimer(p.disappearingTimer);
        if (p.toggles) setToggles((prev) => ({ ...prev, ...p.toggles }));
      }
    });
    return unsub;
  }, []);

  // Modals & Active Data State
  const [showAddMcpModal, setShowAddMcpModal] = useState(false);
  const [newMcpName, setNewMcpName] = useState('');
  const [newMcpUrl, setNewMcpUrl] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);

  const getDeviceInfo = () => {
    if (typeof window === 'undefined') return 'Desktop Browser';
    const ua = navigator.userAgent;
    const os = ua.includes('Mac') ? 'macOS' : ua.includes('Win') ? 'Windows' : ua.includes('Linux') ? 'Linux' : 'Desktop';
    const browser = ua.includes('Chrome') ? 'Chrome' : ua.includes('Firefox') ? 'Firefox' : ua.includes('Safari') ? 'Safari' : ua.includes('Edge') ? 'Edge' : 'Web';
    return `${os} · ${browser}`;
  };

  // Active Linked Device Session
  const [activeSessions, setActiveSessions] = useState([
    { id: 1, name: getDeviceInfo(), location: 'Primary Web Session', ip: 'Current Device', active: 'Active now (This Device)', icon: 'desktop_windows' }
  ]);

  // Mock Connected MCP Tool Servers
  const [mcpServers, setMcpServers] = useState([
    { id: 'github', name: 'GitHub Integration', status: 'Connected', badge: 'Write', desc: 'Pull requests, issue tracking & code search', icon: 'code', active: true },
    { id: 'postgres', name: 'PostgreSQL Telemetry DB', status: 'Connected', badge: 'Read', desc: 'Read-only analytics query engine', icon: 'database', active: true },
    { id: 'files', name: 'Local Project Workspace', status: 'Syncing', badge: 'Full Access', desc: 'File tree inspection & diff generation', icon: 'folder', active: true }
  ]);

  const toggleSwitch = (key) => {
    setToggles((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      authStore.updatePreferences({ toggles: next });
      return next;
    });
  };

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileError('Please upload a valid image file (PNG, JPG, WebP, GIF).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Image size must be less than 5MB.');
      return;
    }

    setIsUploadingAvatar(true);
    setProfileError('');

    const userId = currentUser.id || currentUser.dbId;
    const { data, error } = await apiService.storage.uploadAvatar(userId, file);
    setIsUploadingAvatar(false);

    if (error) {
      setProfileError(`Avatar upload failed: ${error}`);
      return;
    }

    if (data?.publicUrl) {
      setProfileAvatarUrl(data.publicUrl);
      const res = await authStore.updateProfile({ avatarUrl: data.publicUrl });
      if (res.success) {
        triggerToast('Profile photo updated & saved to Supabase!');
      } else {
        setProfileError(res.error || 'Failed to update avatar URL.');
      }
    }
  };

  const handleRemoveAvatar = async () => {
    setProfileAvatarUrl('');
    const res = await authStore.updateProfile({ avatarUrl: null });
    if (res.success) {
      triggerToast('Profile picture removed (initials restored)');
    }
  };

  const handleSaveProfile = async (e) => {
    e?.preventDefault();
    setProfileError('');

    const trimmedName = profileName.trim();
    const cleanUsername = profileUsername.trim().toLowerCase().replace(/^@/, '');

    if (!trimmedName) {
      setProfileError('Full name is required.');
      return;
    }
    if (!cleanUsername) {
      setProfileError('Username is required.');
      return;
    }

    setIsSavingProfile(true);

    const res = await authStore.updateProfile({
      name: trimmedName,
      username: cleanUsername,
      role: profileRole.trim() || 'Software Engineer',
      bio: profileBio.trim(),
      avatarUrl: profileAvatarUrl || null
    });

    setIsSavingProfile(false);

    if (res.success) {
      triggerToast('Profile successfully saved to Supabase!');
    } else {
      setProfileError(res.error || 'Could not save profile changes.');
    }
  };

  const handleSave = async () => {
    const newPrefs = {
      theme,
      fontScale,
      doodleOpacity,
      selectedLanguage,
      dataResidency,
      activeMode,
      specialistExpiresIn,
      disappearingTimer,
      toggles
    };
    await authStore.updatePreferences(newPrefs);

    if (profileName.trim()) {
      await authStore.updateProfile({
        name: profileName.trim(),
        username: profileUsername.trim().toLowerCase().replace(/^@/, ''),
        role: profileRole.trim(),
        bio: profileBio.trim(),
        avatarUrl: profileAvatarUrl || null
      });
    }

    triggerToast('All settings and profile saved to Supabase & synced!');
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
    { id: 'storage-data', group: 'Account & Communication', icon: 'database', label: 'Storage & Data', subtext: 'Client cache & local database', badge: 'Ready' },
    { id: 'linked-devices', group: 'Account & Communication', icon: 'devices', label: 'Linked Devices', subtext: `${activeSessions.length} active session`, badge: `${activeSessions.length} active` },

    { id: 'appearance', group: 'Preferences & Support', icon: 'palette', label: 'Appearance', subtext: 'Ivory & Slate Navy theme' },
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
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-11 h-11 rounded-full object-cover shadow-xs border border-surface-container-high"
                />
              ) : (
                <div className="w-11 h-11 rounded-full glass-icon-avatar bg-primary text-on-primary flex items-center justify-center font-headline-sm text-body-md font-semibold shadow-xs">
                  {currentUser.avatar || 'ME'}
                </div>
              )}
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
                  setTheme('ivory-slate');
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
                <div className="p-space-md rounded-xl bg-surface-container-lowest border border-dashed border-surface-container-high text-center space-y-2">
                  <div className="w-10 h-10 rounded-xl glass-icon-badge text-primary flex items-center justify-center mx-auto">
                    <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                  </div>
                  <h3 className="font-headline-sm text-body-sm font-semibold text-on-surface">No Temporary Specialist Agents Active</h3>
                  <p className="font-body-sm text-xs text-on-surface-variant max-w-sm mx-auto">
                    Specialist agents temporarily invoked during squad deliberations will appear here with TTL session management.
                  </p>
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
                {mcpServers.filter(Boolean).map((server) => (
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
                <button onClick={() => triggerToast('Audit log is clean')} className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm text-label-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">file_download</span> Export CSV
                </button>
              </div>

              <div className="bg-surface-container-lowest rounded-xl border border-dashed border-surface-container-high p-8 text-center space-y-2 shadow-xs">
                <div className="w-12 h-12 rounded-2xl glass-icon-badge text-primary flex items-center justify-center mx-auto shadow-xs">
                  <span className="material-symbols-outlined text-[24px]">history_toggle_drop_down</span>
                </div>
                <h3 className="font-headline-sm text-body-sm font-semibold text-on-surface">No Audit Logs Recorded Yet</h3>
                <p className="font-body-sm text-xs text-on-surface-variant max-w-sm mx-auto">
                  Autonomous agent tool executions, GitHub PR proposals, and policy approvals will be recorded here in real-time.
                </p>
              </div>
            </div>
          )}

          {/* VIEW 5: ACCOUNT & SECURITY (COMPREHENSIVE SUPABASE PROFILE EDITOR) */}
          {activeSection === 'account-security' && (
            <div className="space-y-space-md">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Account & Profile Settings</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Manage your public profile details, profile picture, and workspace credentials.
                </p>
              </div>

              {/* Profile Card */}
              <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs">
                {/* 1. Profile Picture & Supabase Storage Upload */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-space-md border-b border-surface-container-low">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      {profileAvatarUrl ? (
                        <img
                          src={profileAvatarUrl}
                          alt={profileName}
                          className="w-16 h-16 rounded-full object-cover border-2 border-primary shadow-sm"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xl shadow-sm">
                          {currentUser.avatar || 'SV'}
                        </div>
                      )}
                      {isUploadingAvatar && (
                        <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center text-white">
                          <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-headline-sm text-label-md text-on-surface font-semibold">Profile Photo</h4>
                      <p className="font-body-sm text-[11px] text-on-surface-variant">
                        Stored in Supabase Storage. Supports JPG, PNG, WebP up to 5MB.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      className="px-3.5 py-1.5 rounded-xl glass-icon-btn text-on-surface font-label-md text-label-sm flex items-center gap-1.5 transition-all hover:text-primary disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[16px]">upload</span>
                      <span>{isUploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                    </button>
                    {profileAvatarUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        disabled={isUploadingAvatar}
                        className="px-3 py-1.5 rounded-xl glass-icon-btn text-on-surface-variant font-label-md text-label-sm hover:text-error transition-all"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. Profile Form Fields */}
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                    <div>
                      <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">
                        Full Name <span className="text-error">*</span>
                      </label>
                      <input
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        placeholder="e.g. Jane Doe"
                        className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none focus:border-primary"
                        required
                      />
                    </div>

                    <div>
                      <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">
                        Unique Username <span className="text-error">*</span>
                      </label>
                      <div className="flex items-center rounded-xl bg-surface-container-low border border-surface-container-high overflow-hidden focus-within:border-primary">
                        <span className="px-3 text-on-surface-variant font-code-sm text-xs font-semibold">@</span>
                        <input
                          value={profileUsername}
                          onChange={(e) => setProfileUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                          placeholder="username"
                          className="w-full py-2.5 pr-2.5 bg-transparent text-on-surface font-body-sm focus:outline-none"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">
                        Role Title
                      </label>
                      <input
                        value={profileRole}
                        onChange={(e) => setProfileRole(e.target.value)}
                        placeholder="e.g. Senior Backend Engineer"
                        className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div>
                      <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">
                        Email Address
                      </label>
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container border border-surface-container-high text-on-surface font-body-sm">
                        <span className="truncate text-on-surface-variant">{currentUser.email || 'user@synapse.ai'}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-code-sm text-[10px] font-semibold flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px]">verified</span> Verified
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">
                      Bio / Professional Summary
                    </label>
                    <textarea
                      value={profileBio}
                      onChange={(e) => setProfileBio(e.target.value)}
                      placeholder="Share your engineering focus, areas of expertise, or agent collaboration preferences..."
                      rows={3}
                      className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none focus:border-primary resize-none"
                    />
                  </div>

                  {profileError && (
                    <div className="p-3 rounded-xl bg-error-container/40 border border-error/30 text-error text-xs flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px]">error</span>
                      <span>{profileError}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-low">
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-semibold shadow-xs hover:bg-primary/95 transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isSavingProfile ? (
                        <>
                          <span className="material-symbols-outlined text-[15px] animate-spin">progress_activity</span>
                          <span>Saving to Supabase...</span>
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-[16px]">save</span>
                          <span>Save Profile</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>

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
                    Preview: "The autonomous agent team is ready to collaborate on your engineering tasks."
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
                      <option>System Default Microphone</option>
                      <option>External Headset / Input</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-label-md text-label-md text-on-surface font-semibold block mb-1">Speakers / Headphones</label>
                    <select className="w-full p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm focus:outline-none">
                      <option>System Default Audio Output</option>
                      <option>External Speakers / Headset</option>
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
                    <span className="font-headline-sm text-label-md text-on-surface font-semibold">Local Storage & Cache State</span>
                    <span className="font-code-sm text-[12px] text-primary font-bold">Ready</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden flex">
                    <div className="h-full bg-primary" style={{ width: '10%' }} title="IndexedDB & Local State" />
                    <div className="h-full bg-secondary" style={{ width: '5%' }} title="Realtime Cache" />
                  </div>
                  <div className="flex items-center gap-4 mt-2 font-code-sm text-[11px] text-on-surface-variant">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary" /> Persistent Local State</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-secondary" /> Ephemeral Sync Cache</span>
                  </div>
                </div>

                <div className="pt-space-xs border-t border-surface-container-low flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-sm text-label-md text-on-surface font-semibold">Clear Local Temporary Cache</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Frees temporary cached files without affecting conversation history.</p>
                  </div>
                  <button onClick={() => triggerToast('Local temporary cache cleared successfully.')} className="px-3.5 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md">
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
                {activeSessions.filter(Boolean).map((session) => (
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
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <label className="font-headline-sm text-label-md text-on-surface font-semibold block">Active Design System</label>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Combination 1 — Ivory &amp; Slate Navy (Unified Workspace Theme)
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setTheme('ivory-slate');
                      authStore.updatePreferences({ theme: 'ivory-slate' });
                      triggerToast('Ivory & Slate Navy palette confirmed across devices.');
                    }}
                    className="px-3 py-1 rounded-full bg-secondary-container text-primary font-label-sm text-label-sm font-semibold border border-primary/15 flex-shrink-0"
                  >
                    Active
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-space-xs">
                  {[
                    { name: 'Primary Navy', hex: '#152434', role: 'Headers, CTAs & Identity' },
                    { name: 'Surface Canvas', hex: '#FCF2FF', role: 'Workspace Canvas' },
                    { name: 'Warm Beige', hex: '#EEECE4', role: 'Cards & Panels' },
                    { name: 'Burnt Orange', hex: '#9b4500', role: 'Highlights & Alerts' },
                    { name: 'Mint Container', hex: '#EBFFF7', role: 'Active Badges & Status' },
                    { name: 'Charcoal Text', hex: '#1e1b19', role: 'Primary Typography' }
                  ].map((swatch) => (
                    <div
                      key={swatch.name}
                      className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high flex items-center gap-2.5"
                    >
                      <span
                        className="w-7 h-7 rounded-lg border border-black/10 flex-shrink-0 shadow-xs"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <div className="min-w-0">
                        <div className="font-headline-sm text-[12px] font-semibold text-on-surface truncate">{swatch.name}</div>
                        <div className="font-code-sm text-[10px] text-on-surface-variant">{swatch.hex} · {swatch.role}</div>
                      </div>
                    </div>
                  ))}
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
                <path d="M10 10h30v30h-30zM15 15v20h20v-20zM60 10h30v30h-30zM65 15v20h20v-20zM10 60h30v30h-30zM15 65v20h20v-20zM45 10h10v10h-10zM45 30h10v10h-10zM45 50h20v10h-20zM70 50h20v20h-20zM50 70h20v20h-20z" fill="#152434" />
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
