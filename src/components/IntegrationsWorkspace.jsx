import { useState, useEffect } from 'react';
import { apiService } from '../data/apiService';
import { useAuthStore } from '../data/authStore';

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

  // Handle Connect
  const handleOpenConnect = (item) => {
    setConnectModalItem(item);
    setAuthCredentialInput('');
    setAuthAccountName(currentUser.email || '');
  };

  const handleConfirmConnect = async () => {
    if (!connectModalItem) return;
    setIsConnecting(true);

    try {
      const payload = {
        user_id: userId,
        provider: connectModalItem.provider,
        name: connectModalItem.name,
        auth_type: connectModalItem.auth_types?.[0] || 'token',
        credentials: {
          token: authCredentialInput.trim() || `token_${connectModalItem.provider}_${Date.now()}`
        },
        metadata: {
          account: authAccountName.trim() || currentUser.email,
          connected_by: currentUser.name
        }
      };

      const res = await apiService.integrations.connect(payload);
      if (res.data?.status === 'success') {
        triggerToast(`🎉 Successfully connected ${connectModalItem.name}!`);
        setConnectModalItem(null);
        await loadData();
      } else {
        triggerToast(`Error connecting: ${res.error || 'Failed'}`);
      }
    } catch (err) {
      triggerToast(`Connection failed: ${err.message}`);
    } finally {
      setIsConnecting(false);
    }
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
    triggerToast(`Discovering tools for ${providerName}...`);
    try {
      const res = await apiService.integrations.syncTools(connectionId, userId);
      if (res.data?.status === 'success') {
        triggerToast(`✅ Discovered ${res.data.tools_count} tools for ${providerName}`);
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
        triggerToast(`Custom MCP Server "${customName}" added and initialized!`);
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
    <div className="flex-1 h-full pl-[68px] flex flex-col bg-surface overflow-hidden">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-on-surface text-surface font-body-sm shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px] text-tertiary-fixed">info</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="p-space-lg border-b border-surface-container bg-surface-container-lowest flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[26px]">extension</span>
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Universal MCP Integrations
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-code-sm text-[11px] font-semibold border border-primary/20">
                  Model Context Protocol v2024-11-05
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Connect external enterprise tools and remote MCP servers. Autonomous AI agents automatically discover and invoke tools in chat.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => setShowCustomModal(true)}
              className="px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-high text-on-surface font-label-md text-label-md flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add_link</span>
              <span>Add Custom MCP Server</span>
            </button>
            <button
              onClick={loadData}
              className="px-3 py-2 rounded-xl glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
              title="Refresh Integrations"
            >
              <span className={`material-symbols-outlined text-[19px] ${isLoading ? 'animate-spin' : ''}`}>sync</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-surface-container/60 max-w-7xl mx-auto">
          <button
            onClick={() => setActiveTab('marketplace')}
            className={`px-4 py-2 rounded-xl font-label-md text-label-md font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'marketplace'
                ? 'glass-icon-btn-active text-white shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">storefront</span>
            <span>Integration Marketplace</span>
            <span className="px-2 py-0.2 rounded-full bg-surface-container-highest/60 text-[11px]">
              {catalog.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('connected')}
            className={`px-4 py-2 rounded-xl font-label-md text-label-md font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'connected'
                ? 'glass-icon-btn-active text-white shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">hub</span>
            <span>Connected Tools & Permissions</span>
            <span className={`px-2 py-0.2 rounded-full text-[11px] font-bold ${
              connections.length > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-surface-container-highest/60 text-on-surface-variant'
            }`}>
              {connections.length} Active
            </span>
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-xl font-label-md text-label-md font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'logs'
                ? 'glass-icon-btn-active text-white shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">history_edu</span>
            <span>Audit & Execution Logs</span>
            <span className="px-2 py-0.2 rounded-full bg-surface-container-highest/60 text-[11px]">
              {logs.length}
            </span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-space-lg">
        <div className="max-w-7xl mx-auto space-y-space-md">

          {/* TAB 1: INTEGRATION MARKETPLACE */}
          {activeTab === 'marketplace' && (
            <div className="space-y-space-md">
              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-surface-container-lowest p-3 rounded-2xl border border-surface-container-high shadow-2xs">
                <div className="relative flex-1">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant text-[20px]">
                    search
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tools, platforms, or actions (e.g. GitHub, Send Email, Drive, SQL)..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-body-sm"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-label-sm font-label-sm whitespace-nowrap transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-primary text-on-primary font-semibold shadow-xs'
                          : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tools Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md">
                {filteredCatalog.map((item) => {
                  const isConn = item.is_connected;
                  return (
                    <div
                      key={item.id}
                      className={`p-space-md rounded-2xl bg-surface-container-lowest border transition-all flex flex-col justify-between shadow-xs ${
                        isConn ? 'border-emerald-500/30 ring-1 ring-emerald-500/20' : 'border-surface-container-high hover:border-surface-container-highest'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Card Top */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-surface-container-low border border-surface-container-high flex items-center justify-center text-primary shadow-xs">
                              <span className="material-symbols-outlined text-[22px]">{item.icon || 'extension'}</span>
                            </div>
                            <div>
                              <h3 className="font-headline-sm text-label-lg text-on-surface font-semibold">
                                {item.name}
                              </h3>
                              <span className="font-code-sm text-[11px] text-on-surface-variant">
                                {item.category}
                              </span>
                            </div>
                          </div>

                          <span className={`px-2 py-0.5 rounded font-code-sm text-[10px] font-bold uppercase tracking-wider ${
                            isConn ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-surface-container text-on-surface-variant'
                          }`}>
                            {isConn ? 'Connected' : item.badge}
                          </span>
                        </div>

                        {/* Description */}
                        <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed line-clamp-2">
                          {item.description}
                        </p>

                        {/* Available Tools Tags */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-code-sm text-on-surface-variant mb-1.5">
                            <span>Available Actions ({item.tools?.length || 0})</span>
                            <span className="text-primary hover:underline cursor-pointer" onClick={() => setViewToolModal(item)}>
                              Inspect Schemas
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(item.tools || []).slice(0, 3).map((t) => (
                              <span
                                key={t.name}
                                className={`px-2 py-0.5 rounded text-[10px] font-code-sm border ${
                                  t.is_sensitive
                                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                                    : 'bg-surface-container text-on-surface-variant border-surface-container-high'
                                }`}
                                title={t.is_sensitive ? 'Requires Confirmation' : 'Safe Action'}
                              >
                                {t.name}
                              </span>
                            ))}
                            {(item.tools || []).length > 3 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-code-sm bg-surface-container text-on-surface-variant">
                                +{item.tools.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="pt-3 mt-4 border-t border-surface-container flex items-center justify-between">
                        <span className={`font-code-sm text-[11px] flex items-center gap-1.5 ${
                          isConn ? 'text-emerald-600 font-semibold' : 'text-on-surface-variant'
                        }`}>
                          <span className={isConn ? 'text-emerald-500' : 'text-stone-400'}>●</span>
                          <span>{isConn ? 'Ready for AI' : 'Disconnected'}</span>
                        </span>

                        <div className="flex items-center gap-2">
                          {isConn ? (
                            <>
                              <button
                                onClick={() => handleSyncTools(item.connection_id, item.name)}
                                className="px-2.5 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-sm text-[12px] flex items-center gap-1 transition-colors cursor-pointer"
                                title="Re-sync tools via MCP tools/list"
                              >
                                <span className="material-symbols-outlined text-[15px]">sync</span>
                                <span>Sync</span>
                              </button>
                              <button
                                onClick={() => handleDisconnect(item.connection_id, item.name)}
                                className="px-2.5 py-1.5 rounded-xl bg-error-container/20 text-error hover:bg-error-container/40 font-label-sm text-[12px] flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[15px]">link_off</span>
                                <span>Disconnect</span>
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleOpenConnect(item)}
                              className="px-4 py-1.5 rounded-xl glass-icon-btn-active text-white font-label-md text-label-sm font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[16px]">add_link</span>
                              <span>Connect</span>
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
            <div className="space-y-space-md">
              <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline-sm text-body-lg text-on-surface font-semibold flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[22px]">security</span>
                    <span>Multi-Tenant Connection Governance & Tool Schemas</span>
                  </h3>
                  <span className="font-code-sm text-[11px] text-on-surface-variant">
                    User: {currentUser.name} ({userId.slice(0, 8)}...)
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Each user maintains separate encrypted connections. Sensitive operations (such as sending emails, deleting files, or modifying code) require explicit approval in chat before execution.
                </p>
              </div>

              {connections.length === 0 ? (
                <div className="p-12 text-center bg-surface-container-lowest rounded-2xl border border-surface-container-high space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface-variant flex items-center justify-center mx-auto">
                    <span className="material-symbols-outlined text-[28px]">link_off</span>
                  </div>
                  <h4 className="font-headline-sm text-body-lg text-on-surface font-semibold">No Connected MCP Tools Yet</h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md mx-auto">
                    Browse the Integration Marketplace tab to connect GitHub, Gmail, Google Drive, Slack, Notion or custom servers.
                  </p>
                  <button
                    onClick={() => setActiveTab('marketplace')}
                    className="px-4 py-2 rounded-xl glass-icon-btn-active text-white font-label-md text-label-md shadow-xs cursor-pointer"
                  >
                    Go to Marketplace
                  </button>
                </div>
              ) : (
                <div className="space-y-space-md">
                  {connections.map((conn) => (
                    <div
                      key={conn.id}
                      className="p-space-md rounded-2xl bg-surface-container-lowest border border-surface-container-high space-y-space-md shadow-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-container pb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
                            <span className="material-symbols-outlined text-[22px]">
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
                              <h4 className="font-headline-sm text-body-lg font-semibold text-on-surface">
                                {conn.name}
                              </h4>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-code-sm text-[10px] font-bold border border-emerald-500/20">
                                Active Gateway
                              </span>
                            </div>
                            <p className="font-code-sm text-[11px] text-on-surface-variant mt-0.5">
                              Provider: <strong className="text-on-surface">{conn.provider}</strong> · Auth: {conn.auth_type} · Connected {new Date(conn.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleSyncTools(conn.id, conn.name)}
                            className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container text-on-surface font-label-sm text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">sync</span>
                            <span>Refresh Tools</span>
                          </button>
                          <button
                            onClick={() => handleDisconnect(conn.id, conn.name)}
                            className="px-3 py-1.5 rounded-xl bg-error-container/20 text-error hover:bg-error-container/40 font-label-sm text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                            <span>Revoke</span>
                          </button>
                        </div>
                      </div>

                      {/* Discovered Tools List */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-label-sm text-on-surface font-semibold">
                          <span>Discovered Tools ({conn.discovered_tools?.length || 0})</span>
                          <span className="font-body-xs text-on-surface-variant">Available for autonomous agent execution</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {(conn.discovered_tools || []).map((tool) => (
                            <div
                              key={tool.name}
                              className="p-3 rounded-xl bg-surface-container-low border border-surface-container space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-code-sm text-body-sm font-semibold text-primary">
                                  {tool.name}
                                </span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-code-sm font-bold uppercase ${
                                  tool.is_sensitive
                                    ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                    : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                                }`}>
                                  {tool.is_sensitive ? 'Requires Confirmation' : 'Auto-Approve'}
                                </span>
                              </div>
                              <p className="font-body-sm text-[11px] text-on-surface-variant line-clamp-2">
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
            <div className="space-y-space-md">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                    Tool Execution History & Audit Logs
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Full security trace of all MCP tool invocations, parameters, duration, and human confirmations.
                  </p>
                </div>
                <button
                  onClick={loadData}
                  className="px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-label-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">refresh</span>
                  <span>Refresh Logs</span>
                </button>
              </div>

              {logs.length === 0 ? (
                <div className="p-12 text-center bg-surface-container-lowest rounded-2xl border border-surface-container-high space-y-2">
                  <span className="material-symbols-outlined text-[32px] text-on-surface-variant">history</span>
                  <p className="font-body-md text-on-surface-variant">No tool executions recorded yet.</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-surface-container-high bg-surface-container-lowest overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-body-sm text-body-sm">
                      <thead className="bg-surface-container-low border-b border-surface-container text-on-surface-variant font-code-sm text-[11px] uppercase tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Timestamp</th>
                          <th className="py-3 px-4">Tool Name</th>
                          <th className="py-3 px-4">Provider</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Duration</th>
                          <th className="py-3 px-4">Parameters / Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-container/60">
                        {logs.map((log) => (
                          <tr key={log.id} className="hover:bg-surface-container-low/40 transition-colors">
                            <td className="py-3 px-4 font-code-sm text-[11px] text-on-surface-variant whitespace-nowrap">
                              {new Date(log.created_at).toLocaleTimeString()} · {new Date(log.created_at).toLocaleDateString()}
                            </td>
                            <td className="py-3 px-4 font-code-sm font-semibold text-primary">
                              {log.tool_name}
                            </td>
                            <td className="py-3 px-4 capitalize text-on-surface">
                              {log.provider}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-code-sm font-bold uppercase ${
                                log.status === 'success' || log.status === 'approved'
                                  ? 'bg-emerald-500/10 text-emerald-600'
                                  : log.status === 'pending_confirmation'
                                  ? 'bg-amber-500/10 text-amber-500'
                                  : 'bg-error-container/30 text-error'
                              }`}>
                                {log.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-code-sm text-[11px] text-on-surface-variant">
                              {log.duration_ms ? `${log.duration_ms}ms` : '—'}
                            </td>
                            <td className="py-3 px-4 font-code-sm text-[11px] text-on-surface-variant max-w-xs truncate" title={JSON.stringify(log.input_parameters)}>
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

      {/* MODAL 1: CONNECT INTEGRATION */}
      {connectModalItem && (
        <div data-testid="mcp-connect-modal" className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-3xl max-w-md w-full p-6 shadow-2xl border border-surface-container-high space-y-4">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl glass-icon-badge text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">{connectModalItem.icon}</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">
                    Connect {connectModalItem.name}
                  </h3>
                  <span className="font-code-sm text-[11px] text-on-surface-variant">
                    {connectModalItem.badge} Authentication
                  </span>
                </div>
              </div>
              <button
                onClick={() => setConnectModalItem(null)}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1">
                <label className="font-label-md text-label-sm text-on-surface font-medium">Account Identifier / Email</label>
                <input
                  type="text"
                  value={authAccountName}
                  onChange={(e) => setAuthAccountName(e.target.value)}
                  placeholder="e.g., user@company.com"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-sm text-on-surface font-medium">
                  {connectModalItem.auth_types?.includes('oauth') ? 'Personal Access Token / OAuth Grant' : 'API Secret Token'}
                </label>
                <input
                  type="password"
                  value={authCredentialInput}
                  onChange={(e) => setAuthCredentialInput(e.target.value)}
                  placeholder="Paste access token or leave blank for OAuth simulation"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-code-sm"
                />
              </div>

              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container text-body-xs text-on-surface-variant space-y-1">
                <span className="font-semibold text-on-surface flex items-center gap-1">
                  <span className="material-symbols-outlined text-primary text-[15px]">verified_user</span>
                  <span>Zero-Exposure Security Guarantee</span>
                </span>
                <p>
                  Tokens are encrypted with AES-GCM at rest and never returned to the frontend. Credentials remain isolated to your user account.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container">
              <button
                onClick={() => setConnectModalItem(null)}
                className="px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmConnect}
                disabled={isConnecting}
                className="px-5 py-2 rounded-xl glass-icon-btn-active text-white font-label-md text-label-sm font-semibold flex items-center gap-2 shadow-xs cursor-pointer"
              >
                {isConnecting ? (
                  <>
                    <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">check</span>
                    <span>Authorize & Connect</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD CUSTOM MCP SERVER */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAddCustomServer} className="bg-surface-container-lowest rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-surface-container-high space-y-4">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl glass-icon-badge text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">hub</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">
                    Connect Remote MCP Server
                  </h3>
                  <span className="font-code-sm text-[11px] text-on-surface-variant">
                    HTTP / SSE / JSON-RPC 2.0 Endpoint
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1">
                <label className="font-label-md text-label-sm text-on-surface font-medium">Server Name</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Internal Microservice MCP"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-body-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-sm text-on-surface font-medium">Server Endpoint URL</label>
                <input
                  type="url"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://mcp.internal.company.com/v1"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-code-sm text-[12px]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-sm text-on-surface font-medium">Bearer Token / Secret (Optional)</label>
                <input
                  type="password"
                  value={customToken}
                  onChange={(e) => setCustomToken(e.target.value)}
                  placeholder="Optional authentication header token"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-code-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => handleTestPing(customUrl, customToken)}
                  disabled={!customUrl.trim() || isTestingPing}
                  className="font-code-sm text-[12px] text-primary hover:underline flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <span className={`material-symbols-outlined text-[15px] ${isTestingPing ? 'animate-spin' : ''}`}>
                    {isTestingPing ? 'progress_activity' : 'bolt'}
                  </span>
                  <span>{isTestingPing ? 'Testing reachability...' : 'Test Endpoint Ping'}</span>
                </button>

                {customPingResult && (
                  <span className={`font-code-sm text-[11px] ${customPingResult.reachable ? 'text-emerald-500' : 'text-error'}`}>
                    {customPingResult.reachable ? `Reachable (${customPingResult.latency_ms}ms)` : 'Unreachable'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isConnecting || !customName.trim() || !customUrl.trim()}
                className="px-5 py-2 rounded-xl glass-icon-btn-active text-white font-label-md text-label-sm font-semibold flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">add_link</span>
                <span>Connect & Discover Tools</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: VIEW TOOL SCHEMAS */}
      {viewToolModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-surface-container-high space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-surface-container pb-3 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl glass-icon-badge text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">{viewToolModal.icon}</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">
                    {viewToolModal.name} · Tool Specifications
                  </h3>
                  <span className="font-code-sm text-[11px] text-on-surface-variant">
                    {viewToolModal.tools?.length || 0} Model Context Protocol Actions
                  </span>
                </div>
              </div>
              <button
                onClick={() => setViewToolModal(null)}
                className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[19px]">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {(viewToolModal.tools || []).map((tool) => (
                <div key={tool.name} className="p-4 rounded-2xl bg-surface-container-low border border-surface-container space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-code-sm font-bold text-primary text-[13px]">{tool.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-code-sm font-bold uppercase ${
                      tool.is_sensitive ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-600'
                    }`}>
                      {tool.is_sensitive ? 'Requires Confirmation' : 'Auto-Approve'}
                    </span>
                  </div>
                  <p className="font-body-sm text-on-surface-variant text-body-sm">{tool.description}</p>
                  
                  {tool.inputSchema?.properties && (
                    <div className="pt-2 border-t border-surface-container/60">
                      <span className="font-code-sm text-[10px] text-on-surface-variant block uppercase font-semibold mb-1">
                        Input Parameters
                      </span>
                      <pre className="p-2.5 rounded-xl bg-surface-container-lowest border border-surface-container font-code-sm text-[11px] text-on-surface overflow-x-auto">
                        {JSON.stringify(tool.inputSchema.properties, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-surface-container flex justify-end flex-shrink-0">
              <button
                onClick={() => setViewToolModal(null)}
                className="px-4 py-2 rounded-xl glass-icon-btn-active text-white font-label-md text-label-sm"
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
