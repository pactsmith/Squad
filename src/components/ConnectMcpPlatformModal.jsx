import { useState } from 'react';
import { useChatStore } from '../data/chatStore';
import { useAuthStore } from '../data/authStore';
import McpAuthorizeModal from './McpAuthorizeModal';

const MCP_PLATFORMS = [
  {
    id: 'mcp-github',
    name: 'GitHub MCP Server',
    platform: 'GitHub',
    desc: 'Read repositories, explore tree structure, review PRs, and inspect issues.',
    scope: 'Issues, PRs & Commits',
    icon: 'code_blocks',
    color: 'text-primary',
    bg: 'bg-primary/5',
    border: 'border-primary/15'
  },
  {
    id: 'mcp-postgres',
    name: 'PostgreSQL / Supabase MCP',
    platform: 'PostgreSQL',
    desc: 'Inspect database tables, review EXPLAIN query plans, and run read-only queries.',
    scope: 'Read-only Schema & Queries',
    icon: 'database',
    color: 'text-primary',
    bg: 'bg-primary/5',
    border: 'border-primary/15'
  },
  {
    id: 'mcp-filesystem',
    name: 'Local Filesystem MCP',
    platform: 'Filesystem',
    desc: 'Access workspace files, architectural diagrams, and project markdown specs.',
    scope: 'Directory Read/Write',
    icon: 'folder_open',
    color: 'text-secondary',
    bg: 'bg-secondary/5',
    border: 'border-secondary/15'
  },
  {
    id: 'mcp-linear',
    name: 'Linear MCP Server',
    platform: 'Linear',
    desc: 'Synchronize sprint backlog, create engineering tickets, and update issue states.',
    scope: 'Issue Tracking & Sprints',
    icon: 'task_alt',
    color: 'text-primary',
    bg: 'bg-primary/5',
    border: 'border-primary/15'
  },
  {
    id: 'mcp-slack',
    name: 'Slack MCP Bridge',
    platform: 'Slack',
    desc: 'Forward incident alerts, sync squad threads, and notify on-call channels.',
    scope: 'Channel Messaging',
    icon: 'forum',
    color: 'text-primary',
    bg: 'bg-primary/5',
    border: 'border-primary/15'
  },
  {
    id: 'mcp-search',
    name: 'Brave Search MCP',
    platform: 'Web Search',
    desc: 'Autonomous web research for library documentation, release notes, and debugging.',
    scope: 'Live Web Intelligence',
    icon: 'travel_explore',
    color: 'text-secondary',
    bg: 'bg-secondary/5',
    border: 'border-secondary/15'
  }
];

export default function ConnectMcpPlatformModal({ chat, onClose }) {
  const auth = useAuthStore();
  const currentUser = auth?.getCurrentUser?.() || {};
  const userId = currentUser.id || currentUser.dbId || 'user';
  const store = useChatStore();
  const currentTools = chat?.connectedTools || chat?.tools || [];

  const [activeTab, setActiveTab] = useState('platforms'); // 'platforms' | 'custom'
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customScope, setCustomScope] = useState('Custom HTTP/SSE');
  const [customError, setCustomError] = useState('');
  const [authorizingPlatform, setAuthorizingPlatform] = useState(null);

  if (!chat || chat.type === 'direct') return null;

  const isConnected = (platformId) => {
    return (currentTools || []).some((t) => t && (t.id === platformId || t.name?.toLowerCase().includes(platformId.replace('mcp-', ''))));
  };

  const handleTogglePlatform = (platform) => {
    if (isConnected(platform.id)) {
      store.disconnectMcpTool(chat.id, platform.id);
    } else {
      setAuthorizingPlatform({
        id: platform.id,
        name: platform.name,
        provider: platform.id.replace('mcp-', ''),
        icon: platform.icon,
        category: platform.platform,
        badge: 'OAuth',
        desc: platform.desc,
        auth_types: ['oauth', 'token'],
        default_scopes: [platform.scope]
      });
    }
  };

  const handlePlatformAuthSuccess = (connectionData) => {
    if (!authorizingPlatform) return;
    store.connectMcpTool(chat.id, {
      id: authorizingPlatform.id,
      name: authorizingPlatform.name,
      platform: authorizingPlatform.category || authorizingPlatform.platform,
      desc: authorizingPlatform.desc || authorizingPlatform.name,
      icon: authorizingPlatform.icon,
      scope: authorizingPlatform.default_scopes?.[0] || 'MCP Gateway'
    });
    setAuthorizingPlatform(null);
  };

  const handleConnectCustom = (e) => {
    e.preventDefault();
    if (!customName.trim()) {
      setCustomError('Please enter a server name.');
      return;
    }
    if (!customUrl.trim() || (!customUrl.startsWith('http://') && !customUrl.startsWith('https://'))) {
      setCustomError('Please enter a valid HTTP or HTTPS endpoint URL.');
      return;
    }

    const customId = `custom-mcp-${Date.now()}`;
    store.connectMcpTool(chat.id, {
      id: customId,
      name: customName.trim(),
      platform: 'Custom Endpoint',
      desc: customUrl.trim(),
      scope: customScope || 'Custom Gateway',
      icon: 'settings_ethernet'
    });

    setCustomName('');
    setCustomUrl('');
    setCustomError('');
    setActiveTab('platforms');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-space-lg shadow-2xl border border-surface-container-high space-y-4 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-surface-container pb-3 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[22px]">extension</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-headline-md text-headline-sm text-on-surface font-semibold">
                  Connect MCP Platform
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-code-sm text-[10px] font-semibold border border-primary/20">
                  {currentTools.length} Connected
                </span>
              </div>
              <p className="font-code-sm text-[11px] text-on-surface-variant">
                {chat.title} · Model Context Protocol Integrations
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
            title="Close"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-container-low flex-shrink-0">
          <button
            onClick={() => setActiveTab('platforms')}
            className={`flex-1 py-1.5 px-3 rounded-lg font-label-md text-label-sm transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'platforms'
                ? 'glass-icon-btn-active text-on-primary font-semibold shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">apps</span>
            <span>Supported Platforms</span>
          </button>
          <button
            onClick={() => setActiveTab('custom')}
            className={`flex-1 py-1.5 px-3 rounded-lg font-label-md text-label-sm transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'custom'
                ? 'glass-icon-btn-active text-on-primary font-semibold shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">settings_ethernet</span>
            <span>Custom Server</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-amber-700 flex-shrink-0">info</span>
            <span>MCP runtime integration is not connected yet. Selections are stored as squad metadata only.</span>
          </div>
          {activeTab === 'platforms' && (
            <div className="space-y-2.5">
              <p className="font-body-sm text-[11px] text-on-surface-variant leading-relaxed px-0.5">
                Select a platform to link its Model Context Protocol gateway to this squad. Autonomous agents can then invoke these tools during conversation and tasks.
              </p>

              {MCP_PLATFORMS.map((platform) => {
                const connected = isConnected(platform.id);
                return (
                  <div
                    key={platform.id}
                    className={`p-3 rounded-xl bg-surface-container-low border transition-all flex items-center justify-between gap-3 ${
                      connected ? 'border-primary/40 bg-primary/5' : 'border-surface-container hover:border-surface-container-high'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs ${platform.bg} ${platform.border} border`}>
                        <span className={`material-symbols-outlined text-[19px] ${platform.color}`}>
                          {platform.icon}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">
                            {platform.name}
                          </h4>
                          <span className="px-1.5 py-0.2 rounded bg-surface-container text-on-surface-variant font-code-sm text-[9px]">
                            {platform.scope}
                          </span>
                        </div>
                        <p className="font-body-sm text-[11px] text-on-surface-variant mt-0.5 line-clamp-1">
                          {platform.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex-shrink-0">
                      <button
                        onClick={() => handleTogglePlatform(platform)}
                        className={`px-3 py-1.5 rounded-xl font-label-md text-label-sm font-semibold flex items-center gap-1.5 transition-all shadow-xs ${
                          connected
                            ? 'bg-primary/10 border border-primary/20 text-primary hover:bg-error-container/40 hover:text-error hover:border-error/30'
                            : 'glass-icon-btn-active text-on-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {connected ? 'check' : 'add'}
                        </span>
                        <span>{connected ? 'Connected' : 'Connect'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'custom' && (
            <form onSubmit={handleConnectCustom} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <span className="font-headline-sm text-body-sm font-semibold text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-primary text-[17px]">hub</span>
                  <span>Connect External MCP Gateway</span>
                </span>
                <p className="font-body-sm text-[11px] text-on-surface-variant leading-relaxed">
                  Provide an HTTP or Server-Sent Events (SSE) endpoint conforming to the Model Context Protocol specification.
                </p>
              </div>

              {customError && (
                <div className="p-2.5 rounded-xl bg-error-container/40 border border-error/30 text-error font-body-sm text-xs flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">error</span>
                  <span>{customError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="font-label-md text-label-sm text-on-surface font-medium">
                  Gateway Name
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Internal Microservice MCP"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-body-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-sm text-on-surface font-medium">
                  Server Endpoint URL
                </label>
                <input
                  type="text"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://mcp.internal.company.com/v1"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-code-sm text-[12px]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-sm text-on-surface font-medium">
                  Capabilities / Scope
                </label>
                <input
                  type="text"
                  value={customScope}
                  onChange={(e) => setCustomScope(e.target.value)}
                  placeholder="e.g., Read/Write Deployment APIs"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-body-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl glass-icon-btn-active text-on-primary font-label-md text-label-md font-semibold flex items-center justify-center gap-2 shadow-xs transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">add_link</span>
                <span>Connect Gateway to Squad</span>
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-3 border-t border-surface-container flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl glass-icon-btn-active text-on-primary font-label-md text-label-sm font-semibold shadow-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>

      {/* Embedded MCP Authorize Modal */}
      <McpAuthorizeModal
        isOpen={!!authorizingPlatform}
        item={authorizingPlatform}
        userId={userId}
        currentUser={currentUser}
        onClose={() => setAuthorizingPlatform(null)}
        onSuccess={handlePlatformAuthSuccess}
      />
    </div>
  );
}

