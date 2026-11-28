import { useState, useEffect } from 'react';
import { apiService } from '../data/apiService';
import { useAuthStore } from '../data/authStore';
import McpAuthorizeModal from './McpAuthorizeModal';

export default function IntegrationsWorkspace() {
  const auth = useAuthStore();
  const currentUser = auth.getCurrentUser() || { id: 'user', name: 'Team Member', email: 'member@company.com' };
  const userId = currentUser.id || currentUser.dbId || 'user';

  const [activeTab, setActiveTab] = useState('marketplace'); // 'marketplace' | 'connected' | 'logs'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  const [catalog, setCatalog] = useState([]);
  const [connections, setConnections] = useState([]);
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState('');

  // Modals
  const [connectModalItem, setConnectModalItem] = useState(null);
  const [authCredentialInput, setAuthCredentialInput] = useState('');
  const [authAccountName, setAuthAccountName] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  // Custom MCP Server Modal
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customToken, setCustomToken] = useState('');
  const [customPingResult, setCustomPingResult] = useState(null);
  const [isTestingPing, setIsTestingPing] = useState(false);

  // Selected tool details modal
  const [viewToolModal, setViewToolModal] = useState(null);

  const categories = ['All', 'Code & DevOps', 'Communication & Email', 'Data & Storage', 'Productivity & Notes', 'Web & Research'];

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [mktRes, connRes, logsRes] = await Promise.all([
        apiService.integrations.getMarketplace(userId),
        apiService.integrations.getConnections(userId),
        apiService.integrations.getLogs(userId, 40)
      ]);

      if (mktRes.data?.catalog) setCatalog(mktRes.data.catalog);
      if (connRes.data?.connections) setConnections(connRes.data.connections);
      if (logsRes.data?.logs) setLogs(logsRes.data.logs);
    } catch (err) {
      console.error('Failed to load integrations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [userId]);

  // Escape key handler for custom modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showCustomModal) setShowCustomModal(false);
        if (viewToolModal) setViewToolModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCustomModal, viewToolModal]);

  // Handle Connect
  const handleOpenConnect = (item) => {
    setConnectModalItem(item);
    setAuthCredentialInput('');
    setAuthAccountName(currentUser.email || '');
  };

  // Handle Disconnect
  const handleDisconnect = async (connectionId, providerName) => {
    if (!window.confirm(`Disconnect and revoke access for ${providerName}?`)) return;

    try {
      const res = await apiService.integrations.disconnect(connectionId, userId);
      if (res.data?.status === 'success') {
        triggerToast(`Revoked ${providerName} credentials.`);
        await loadData();
      }
    } catch (err) {
      triggerToast(`Failed to disconnect: ${err.message}`);
    }
  };

  // Handle Sync Tools
  const handleSyncTools = async (connectionId, providerName) => {
    triggerToast(`Discovering tools for ${providerName}…`);
    try {
      const res = await apiService.integrations.syncTools(connectionId, userId);
      if (res.data?.status === 'success') {
        triggerToast(`Discovered ${res.data.tools_count} tools for ${providerName}`);
        await loadData();
      }
    } catch (err) {
      triggerToast(`Failed to sync: ${err.message}`);
    }
  };

  // Handle Ping Endpoint
  const handleTestPing = async (endpointUrl, token = null) => {
    setIsTestingPing(true);
    setCustomPingResult(null);
    try {
      const res = await apiService.integrations.pingEndpoint(endpointUrl, token);
      setCustomPingResult(res.data?.ping);
    } catch (err) {
      setCustomPingResult({ reachable: false, error: err.message, latency_ms: 0 });
    } finally {
      setIsTestingPing(false);
    }
  };

  // Handle Add Custom MCP Server
  const handleAddCustomServer = async (e) => {
    e.preventDefault();
    if (!customName.trim() || !customUrl.trim()) return;

    setIsConnecting(true);
    try {
      const payload = {
        user_id: userId,
        provider: 'custom',
        name: customName.trim(),
        endpoint_url: customUrl.trim(),
        auth_type: customToken.trim() ? 'token' : 'none',
        credentials: customToken.trim() ? { token: customToken.trim() } : {},
        metadata: { custom_server: true }
      };

      const res = await apiService.integrations.connect(payload);
      if (res.data?.status === 'success') {
        triggerToast(`Custom MCP Server "${customName}" initialized!`);
        setShowCustomModal(false);
        setCustomName('');
        setCustomUrl('');
        setCustomToken('');
        setCustomPingResult(null);
        await loadData();
      } else {
        triggerToast(`Failed: ${res.error || 'Server error'}`);
      }
    } catch (err) {
      triggerToast(`Error adding server: ${err.message}`);
    } finally {
      setIsConnecting(false);
    }
  };

  // Filter Catalog
  const filteredCatalog = catalog.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.tools || []).some(t => t.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="flex-1 h-full flex flex-col bg-[var(--lp-bg)] overflow-hidden">
      <div className="flex-1 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* Toast Feedback */}
        {toastMessage && (
          <div className="fixed top-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[var(--lp-agent)] text-[var(--lp-on-agent)] font-body-sm text-xs font-semibold shadow-md flex items-center gap-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-reduce:transition-none">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>{toastMessage}</span>
          </div>
        )}

        {/* 1. TOP HEADER */}
        <header className="bg-[var(--lp-raised)] border border-[var(--lp-line-2)] rounded-2xl px-5 py-4 flex-shrink-0 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[var(--lp-agent-soft)] border border-[var(--lp-agent)]/30 text-[var(--lp-agent)] flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[22px]">extension</span>
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="font-[family-name:var(--lp-font-display)] text-xl sm:text-2xl text-[var(--lp-ink)] font-bold tracking-tight">
                    Universal MCP Integrations
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)] font-code-sm text-[11px] font-semibold">
                    Protocol v2024-11-05
                  </span>
                </div>
                <p className="font-body-sm text-xs text-[var(--lp-muted)] mt-1">
                  Connect external tools and remote MCP servers for autonomous agent execution.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setShowCustomModal(true)}
                className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] font-semibold text-xs flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]">add_link</span>
                <span className="whitespace-nowrap">Add Custom MCP Server</span>
              </button>
              <button
                type="button"
                onClick={loadData}
                className="w-8 h-8 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                title="Refresh Integrations"
              >
                <span className={`material-symbols-outlined text-[17px] ${isLoading ? 'animate-spin motion-reduce:animate-none' : ''}`}>sync</span>
              </button>
            </div>
          </div>
        </header>

        {/* 2. TAB NAVIGATION */}
        <div className="flex items-center gap-2 px-1 overflow-x-auto no-scrollbar flex-shrink-0 w-full">
          <button
            type="button"
            onClick={() => setActiveTab('marketplace')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
              activeTab === 'marketplace'
                ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised)] hover:text-[var(--lp-ink)]'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">storefront</span>
            <span className="whitespace-nowrap">Integration Marketplace</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-code-sm ${
              activeTab === 'marketplace' ? 'bg-black/20 text-[var(--lp-on-agent)]' : 'bg-[var(--lp-raised)] text-[var(--lp-muted)]'
            }`}>
              {catalog.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('connected')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
              activeTab === 'connected'
                ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised)] hover:text-[var(--lp-ink)]'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">hub</span>
            <span className="whitespace-nowrap">Connected Tools &amp; Permissions</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-code-sm font-semibold ${
              connections.length > 0
                ? 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border border-[var(--lp-ok)]/30'
                : activeTab === 'connected'
                  ? 'bg-black/20 text-[var(--lp-on-agent)]'
                  : 'bg-[var(--lp-raised)] text-[var(--lp-muted)]'
            }`}>
              {connections.length} Active
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
              activeTab === 'logs'
                ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised)] hover:text-[var(--lp-ink)]'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">history_edu</span>
            <span className="whitespace-nowrap">Audit &amp; Execution Logs</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-code-sm ${
              activeTab === 'logs' ? 'bg-black/20 text-[var(--lp-on-agent)]' : 'bg-[var(--lp-raised)] text-[var(--lp-muted)]'
            }`}>
              {logs.length}
            </span>
          </button>
        </div>

        {/* 3. MAIN CONTENT AREA */}
        <div className="flex-1 overflow-y-auto pr-1">
          <div className="space-y-4 pb-2">

            {/* TAB 1: INTEGRATION MARKETPLACE */}
            {activeTab === 'marketplace' && (
              <div className="space-y-4">
                {/* Filter & Search Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[var(--lp-raised)] border border-[var(--lp-line)] p-3 rounded-2xl shadow-xs">
                  <div className="relative flex-1">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--lp-muted)] text-[16px]">
                      search
                    </span>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search tools, platforms, or actions…"
                      className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-ink)] placeholder:text-[var(--lp-muted)] text-xs focus:outline-none focus:border-[var(--lp-agent)] transition-colors duration-150"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] ${
                          selectedCategory === cat
                            ? 'bg-[var(--lp-agent)] text-[var(--lp-on-agent)] shadow-xs'
                            : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised)] hover:text-[var(--lp-ink)]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tools Grid (Responsive minmax(0, 1fr) Card Grid) */}
                <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
                  {filteredCatalog.map((item) => {
                    const isConn = item.is_connected;
                    return (
                      <div
                        key={item.id}
                        className={`lp-rv-card p-5 rounded-2xl border flex flex-col justify-between ${
                          isConn
                            ? 'border-[var(--lp-ok)]/40 ring-1 ring-[var(--lp-ok)]/20'
                            : ''
                        }`}
                      >
                        <div className="space-y-3">
                          {/* Card Top */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] flex items-center justify-center text-[var(--lp-agent)] flex-shrink-0">
                                <span className="material-symbols-outlined text-[20px]">{item.icon || 'extension'}</span>
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-headline-md text-sm text-[var(--lp-ink)] font-bold truncate">
                                  {item.name}
                                </h3>
                                <span className="font-code-sm text-[11px] text-[var(--lp-muted)] block truncate">
                                  {item.category}
                                </span>
                              </div>
                            </div>

                            <span className={`px-2 py-0.5 rounded-full font-code-sm text-[10px] font-semibold flex-shrink-0 ${
                              isConn
                                ? 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border border-[var(--lp-ok)]/30'
                                : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)]'
                            }`}>
                              {isConn ? 'Connected' : item.badge || 'Available'}
                            </span>
                          </div>

                          {/* Description */}
                          <p className="font-body-sm text-xs text-[var(--lp-muted)] leading-relaxed line-clamp-2">
                            {item.description}
                          </p>

                          {/* Available Tools Tags */}
                          <div>
                            <div className="flex items-center justify-between text-[11px] font-code-sm text-[var(--lp-muted)] mb-1.5">
                              <span>Available Actions ({item.tools?.length || 0})</span>
                              <button
                                type="button"
                                onClick={() => setViewToolModal(item)}
                                className="text-[var(--lp-agent)] hover:underline cursor-pointer focus-visible:outline-none"
                              >
                                Inspect Schemas
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {(item.tools || []).slice(0, 3).map((t) => (
                                <span
                                  key={t.name}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-code-sm border ${
                                    t.is_sensitive
                                      ? 'bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border-[var(--lp-warn)]/30'
                                      : 'bg-[var(--lp-sunken)] text-[var(--lp-muted)] border-[var(--lp-line)]'
                                  }`}
                                  title={t.is_sensitive ? 'Requires Confirmation' : 'Safe Action'}
                                >
                                  {t.name}
                                </span>
                              ))}
                              {(item.tools || []).length > 3 && (
                                <span className="px-1.5 py-0.5 rounded-lg text-[10px] font-code-sm bg-[var(--lp-sunken)] text-[var(--lp-muted)] border border-[var(--lp-line)]">
                                  +{item.tools.length - 3} more
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="pt-3 mt-4 border-t border-[var(--lp-line)] flex items-center justify-between">
                          <span className={`font-code-sm text-[11px] flex items-center gap-1.5 ${
                            isConn ? 'text-[var(--lp-ok)] font-medium' : 'text-[var(--lp-muted)]'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isConn ? 'bg-[var(--lp-ok)]' : 'bg-[var(--lp-muted)]/50'}`} />
                            <span>{isConn ? 'Ready for AI' : 'Disconnected'}</span>
                          </span>

                          <div className="flex items-center gap-2">
                            {isConn ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSyncTools(item.connection_id, item.name)}
                                  className="px-2.5 py-1.5 rounded-xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 border border-[var(--lp-line)] text-[var(--lp-ink)] font-label-sm text-xs flex items-center gap-1 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                                  title="Re-sync tools"
                                >
                                  <span className="material-symbols-outlined text-[14px]">sync</span>
                                  <span>Sync</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDisconnect(item.connection_id, item.name)}
                                  className="px-2.5 py-1.5 rounded-xl bg-[var(--lp-danger-soft)] hover:bg-[var(--lp-danger)] hover:text-white active:scale-95 motion-reduce:active:scale-100 border border-[var(--lp-danger)]/30 text-[var(--lp-danger)] font-label-sm text-xs flex items-center gap-1 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-danger)]"
                                >
                                  <span className="material-symbols-outlined text-[14px]">link_off</span>
                                  <span>Disconnect</span>
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenConnect(item)}
                                className="px-4 py-1.5 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] whitespace-nowrap"
                              >
                                <span className="material-symbols-outlined text-[15px]">add_link</span>
                                <span className="whitespace-nowrap">Connect</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: CONNECTED TOOLS & PERMISSIONS MANAGER */}
            {activeTab === 'connected' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[var(--lp-raised)] border border-[var(--lp-line-2)] space-y-1.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-[family-name:var(--lp-font-display)] text-sm text-[var(--lp-ink)] font-semibold flex items-center gap-2">
                      <span className="material-symbols-outlined text-[var(--lp-agent)] text-[18px]">security</span>
                      <span>Connection Governance &amp; Tool Schemas</span>
                    </h3>
                    <span className="font-code-sm text-[11px] text-[var(--lp-muted)]">
                      User: {currentUser.name}
                    </span>
                  </div>
                  <p className="font-body-sm text-xs text-[var(--lp-muted)] leading-relaxed">
                    Each user maintains separate encrypted connections. Sensitive operations require explicit confirmation in chat before execution.
                  </p>
                </div>

                {connections.length === 0 ? (
                  <div className="lp-rv-card p-12 text-center rounded-2xl border space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-muted)] flex items-center justify-center mx-auto">
                      <span className="material-symbols-outlined text-[24px]">link_off</span>
                    </div>
                    <h4 className="font-[family-name:var(--lp-font-display)] text-base text-[var(--lp-ink)] font-semibold">No Connected MCP Tools Yet</h4>
                    <p className="font-body-sm text-xs text-[var(--lp-muted)] max-w-sm mx-auto leading-relaxed">
                      Browse the Integration Marketplace tab to connect GitHub, Gmail, Google Drive, Slack, Notion or custom servers.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('marketplace')}
                      className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold shadow-xs cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] whitespace-nowrap"
                    >
                      Go to Marketplace
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {connections.map((conn) => (
                      <div
                        key={conn.id}
                        className="p-5 rounded-2xl bg-[var(--lp-raised)] border border-[var(--lp-line)] space-y-4 shadow-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--lp-line)] pb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-agent)] flex items-center justify-center shadow-xs">
                              <span className="material-symbols-outlined text-[20px]">
                                {conn.provider === 'github' ? 'code_blocks' :
                                 conn.provider === 'gmail' ? 'mail' :
                                 conn.provider === 'gdrive' ? 'add_to_drive' :
                                 conn.provider === 'slack' ? 'forum' :
                                 conn.provider === 'notion' ? 'description' :
                                 conn.provider === 'postgres' ? 'database' :
                                 conn.provider === 'brave_search' ? 'travel_explore' : 'hub'}
                              </span>
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-headline-md text-sm font-semibold text-[var(--lp-ink)]">
                                  {conn.name}
                                </h4>
                                <span className="px-2 py-0.5 rounded-full bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] font-code-sm text-[10px] font-semibold border border-[var(--lp-ok)]/30">
                                  Active Gateway
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-[var(--lp-muted)] font-code-sm mt-0.5 flex-wrap">
                                <span>Provider: <strong className="text-[var(--lp-ink)] font-medium">{conn.provider}</strong></span>
                                <span className="border-l border-[var(--lp-line)] pl-2">Auth: {conn.auth_type}</span>
                                <span className="border-l border-[var(--lp-line)] pl-2">Connected {new Date(conn.created_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSyncTools(conn.id, conn.name)}
                              className="px-3 py-1.5 rounded-xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 border border-[var(--lp-line)] text-[var(--lp-ink)] font-label-sm text-xs flex items-center gap-1.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                            >
                              <span className="material-symbols-outlined text-[15px]">sync</span>
                              <span>Refresh Tools</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDisconnect(conn.id, conn.name)}
                              className="px-3 py-1.5 rounded-xl bg-[var(--lp-danger-soft)] hover:bg-[var(--lp-danger)] hover:text-white active:scale-95 motion-reduce:active:scale-100 border border-[var(--lp-danger)]/30 text-[var(--lp-danger)] font-label-sm text-xs flex items-center gap-1.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-danger)]"
                            >
                              <span className="material-symbols-outlined text-[15px]">delete</span>
                              <span>Revoke</span>
                            </button>
                          </div>
                        </div>

                        {/* Discovered Tools List (Flat rows, no card nesting) */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-[var(--lp-ink)] font-semibold">
                            <span>Discovered Tools ({conn.discovered_tools?.length || 0})</span>
                            <span className="text-[11px] text-[var(--lp-muted)] font-normal">Available for autonomous agent execution</span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {(conn.discovered_tools || []).map((tool) => (
                              <div
                                key={tool.name}
                                className="p-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-code-sm text-xs font-semibold text-[var(--lp-agent)]">
                                    {tool.name}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-code-sm font-semibold ${
                                    tool.is_sensitive
                                      ? 'bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border border-[var(--lp-warn)]/30'
                                      : 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border border-[var(--lp-ok)]/30'
                                  }`}>
                                    {tool.is_sensitive ? 'Confirmation Required' : 'Auto-Approve'}
                                  </span>
                                </div>
                                <p className="font-body-sm text-[11px] text-[var(--lp-muted)] line-clamp-2">
                                  {tool.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: AUDIT & EXECUTION LOGS */}
            {activeTab === 'logs' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-headline-md text-base text-[var(--lp-ink)] font-semibold">
                      Tool Execution History &amp; Audit Logs
                    </h3>
                    <p className="font-body-sm text-xs text-[var(--lp-muted)]">
                      Security trace of all MCP tool invocations, parameters, and durations.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadData}
                    className="px-3 py-1.5 rounded-xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 border border-[var(--lp-line)] text-[var(--lp-ink)] text-xs flex items-center gap-1.5 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)]"
                  >
                    <span className="material-symbols-outlined text-[15px]">refresh</span>
                    <span>Refresh Logs</span>
                  </button>
                </div>

                {logs.length === 0 ? (
                  <div className="lp-rv-card p-12 text-center rounded-2xl border space-y-2">
                    <span className="material-symbols-outlined text-[28px] text-[var(--lp-muted)]">history</span>
                    <p className="text-xs text-[var(--lp-muted)]">No tool executions recorded yet.</p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[var(--lp-line)] bg-[var(--lp-raised)] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left font-body-sm text-xs">
                        <thead className="bg-[var(--lp-sunken)] border-b border-[var(--lp-line)] text-[var(--lp-muted)] font-code-sm text-[11px]">
                          <tr>
                            <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                            <th className="py-2.5 px-4 font-semibold">Tool Name</th>
                            <th className="py-2.5 px-4 font-semibold">Provider</th>
                            <th className="py-2.5 px-4 font-semibold">Status</th>
                            <th className="py-2.5 px-4 font-semibold">Duration</th>
                            <th className="py-2.5 px-4 font-semibold">Parameters</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--lp-line)]">
                          {logs.map((log) => (
                            <tr key={log.id} className="hover:bg-[var(--lp-raised-2)] transition-colors duration-150">
                              <td className="py-2.5 px-4 font-code-sm text-[11px] text-[var(--lp-muted)] whitespace-nowrap">
                                {new Date(log.created_at).toLocaleTimeString()}
                              </td>
                              <td className="py-2.5 px-4 font-code-sm font-semibold text-[var(--lp-agent)]">
                                {log.tool_name}
                              </td>
                              <td className="py-2.5 px-4 capitalize text-[var(--lp-ink)]">
                                {log.provider}
                              </td>
                              <td className="py-2.5 px-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-code-sm font-semibold ${
                                  log.status === 'success' || log.status === 'approved'
                                    ? 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border border-[var(--lp-ok)]/30'
                                    : log.status === 'pending_confirmation'
                                    ? 'bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border border-[var(--lp-warn)]/30'
                                    : 'bg-[var(--lp-danger-soft)] text-[var(--lp-danger)] border border-[var(--lp-danger)]/30'
                                }`}>
                                  {log.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 font-code-sm text-[11px] text-[var(--lp-muted)]">
                                {log.duration_ms ? `${log.duration_ms}ms` : '—'}
                              </td>
                              <td className="py-2.5 px-4 font-code-sm text-[11px] text-[var(--lp-muted)] max-w-xs truncate" title={JSON.stringify(log.input_parameters)}>
                                {JSON.stringify(log.input_parameters)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>

      {/* MODAL 1: CONNECT & AUTHORIZE INTEGRATION */}
      <McpAuthorizeModal
        isOpen={!!connectModalItem}
        item={connectModalItem}
        userId={userId}
        currentUser={currentUser}
        onClose={() => setConnectModalItem(null)}
        onSuccess={async () => {
          triggerToast(`Successfully authorized ${connectModalItem?.name || 'integration'}!`);
          setConnectModalItem(null);
          await loadData();
        }}
      />

      {/* MODAL 2: ADD CUSTOM MCP SERVER */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleAddCustomServer} className="bg-[var(--lp-raised)] rounded-2xl max-w-lg w-full p-6 shadow-lg border border-[var(--lp-line-2)] space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--lp-line)] pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-agent)] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">hub</span>
                </div>
                <div>
                  <h3 className="font-headline-md text-base font-semibold text-[var(--lp-ink)]">
                    Connect Remote MCP Server
                  </h3>
                  <span className="font-code-sm text-[11px] text-[var(--lp-muted)]">
                    HTTP / SSE / JSON-RPC 2.0 Endpoint
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="w-8 h-8 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs text-[var(--lp-ink)] font-medium block">Server Name</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Internal Microservice MCP"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-ink)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)] transition-colors duration-150 font-body-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[var(--lp-ink)] font-medium block">Server Endpoint URL</label>
                <input
                  type="url"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://mcp.internal.company.com/v1"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-ink)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)] transition-colors duration-150 font-code-sm text-[12px]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[var(--lp-ink)] font-medium block">Bearer Token / Secret (Optional)</label>
                <input
                  type="password"
                  value={customToken}
                  onChange={(e) => setCustomToken(e.target.value)}
                  placeholder="Optional authentication header token"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-ink)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)] transition-colors duration-150 font-code-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => handleTestPing(customUrl, customToken)}
                  disabled={!customUrl.trim() || isTestingPing}
                  className="font-code-sm text-xs text-[var(--lp-agent)] hover:underline flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <span className={`material-symbols-outlined text-[15px] ${isTestingPing ? 'animate-spin motion-reduce:animate-none' : ''}`}>
                    {isTestingPing ? 'progress_activity' : 'bolt'}
                  </span>
                  <span>{isTestingPing ? 'Testing reachability…' : 'Test Endpoint Ping'}</span>
                </button>

                {customPingResult && (
                  <span className={`font-code-sm text-[11px] ${customPingResult.reachable ? 'text-[var(--lp-ok)]' : 'text-[var(--lp-danger)]'}`}>
                    {customPingResult.reachable ? `Reachable (${customPingResult.latency_ms}ms)` : 'Unreachable'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--lp-line)]">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-4 py-2 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] text-[var(--lp-ink)] text-xs cursor-pointer transition-colors duration-150"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isConnecting || !customName.trim() || !customUrl.trim()}
                className="px-5 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold flex items-center gap-2 shadow-xs cursor-pointer transition-colors duration-150 disabled:opacity-40 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]">add_link</span>
                <span className="whitespace-nowrap">Connect &amp; Discover Tools</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: VIEW TOOL SCHEMAS */}
      {viewToolModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[var(--lp-raised)] rounded-2xl max-w-2xl w-full p-6 shadow-lg border border-[var(--lp-line-2)] space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[var(--lp-line)] pb-3 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] text-[var(--lp-agent)] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">{viewToolModal.icon || 'extension'}</span>
                </div>
                <div>
                  <h3 className="font-headline-md text-base font-semibold text-[var(--lp-ink)]">
                    {viewToolModal.name} Tool Specifications
                  </h3>
                  <span className="font-code-sm text-[11px] text-[var(--lp-muted)]">
                    {viewToolModal.tools?.length || 0} Model Context Protocol Actions
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewToolModal(null)}
                className="w-8 h-8 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] hover:bg-[var(--lp-raised-2)] flex items-center justify-center text-[var(--lp-muted)] hover:text-[var(--lp-ink)] transition-colors duration-150 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {(viewToolModal.tools || []).map((tool) => (
                <div key={tool.name} className="p-4 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-code-sm font-semibold text-[var(--lp-agent)] text-xs">{tool.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-code-sm font-semibold ${
                      tool.is_sensitive ? 'bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border border-[var(--lp-warn)]/30' : 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border border-[var(--lp-ok)]/30'
                    }`}>
                      {tool.is_sensitive ? 'Confirmation Required' : 'Auto-Approve'}
                    </span>
                  </div>
                  <p className="font-body-sm text-[var(--lp-muted)] text-xs leading-relaxed">{tool.description}</p>
                  
                  {tool.inputSchema?.properties && (
                    <div className="pt-2 border-t border-[var(--lp-line)]">
                      <span className="font-code-sm text-[11px] text-[var(--lp-muted)] block font-semibold mb-1">
                        Input Parameters
                      </span>
                      <pre className="p-2.5 rounded-xl bg-[var(--lp-raised)] border border-[var(--lp-line)] font-code-sm text-[11px] text-[var(--lp-ink)] overflow-x-auto">
                        {JSON.stringify(tool.inputSchema.properties, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[var(--lp-line)] flex justify-end flex-shrink-0">
              <button
                type="button"
                onClick={() => setViewToolModal(null)}
                className="px-4 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] font-semibold text-xs transition-colors duration-150 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] whitespace-nowrap"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
