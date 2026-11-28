import { useState, useEffect } from 'react';
import { useAuthStore } from '../data/authStore';
import { apiService } from '../data/apiService';

const DEFAULT_PROVIDER_SCOPES = {
  github: [
    { name: 'Repositories & Code', desc: 'Read repository file trees, branches, and commits', sensitive: false },
    { name: 'Issues & Discussions', desc: 'List and read issue threads and assignees', sensitive: false },
    { name: 'Write Operations', desc: 'Create issues and open PRs (Requires in-chat confirmation)', sensitive: true }
  ],
  gmail: [
    { name: 'Search Inbox', desc: 'Read email headers and search message threads', sensitive: false },
    { name: 'Read Messages', desc: 'Inspect message bodies for context and citations', sensitive: false },
    { name: 'Send Communications', desc: 'Draft and send emails (Requires in-chat confirmation)', sensitive: true }
  ],
  gdrive: [
    { name: 'File Discovery', desc: 'Search and inspect team documents and spreadsheets', sensitive: false },
    { name: 'Read Contents', desc: 'Read doc text and exports for analysis', sensitive: false },
    { name: 'Modify Documents', desc: 'Edit or delete drive files (Requires in-chat confirmation)', sensitive: true }
  ],
  slack: [
    { name: 'Public Channels', desc: 'Read public channel history and mentions', sensitive: false },
    { name: 'User Profiles', desc: 'Resolve teammates names and status', sensitive: false },
    { name: 'Post Messages', desc: 'Post notifications to channels (Requires in-chat confirmation)', sensitive: true }
  ],
  notion: [
    { name: 'Database Query', desc: 'Search workspace pages and sprint backlogs', sensitive: false },
    { name: 'Read Blocks', desc: 'Extract notes, meeting minutes and wikis', sensitive: false },
    { name: 'Update Pages', desc: 'Insert or modify page blocks (Requires in-chat confirmation)', sensitive: true }
  ],
  postgres: [
    { name: 'Schema Inspection', desc: 'Explore table schemas and column types', sensitive: false },
    { name: 'Read-only Queries', desc: 'Execute SELECT and EXPLAIN analytical queries', sensitive: false },
    { name: 'Data Mutation', desc: 'INSERT, UPDATE, DELETE (Blocked by read-only sandbox)', sensitive: true }
  ],
  brave_search: [
    { name: 'Web Intelligence', desc: 'Real-time web search for technical docs and packages', sensitive: false },
    { name: 'News & Release Notes', desc: 'Search vulnerability advisories and software releases', sensitive: false }
  ]
};

const PROVIDER_TOKEN_HELP = {
  github: {
    label: 'GitHub Personal Access Token (PAT)',
    placeholder: 'ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    helpUrl: 'https://github.com/settings/tokens/new?description=Squad%20MCP%20Integration&scopes=repo,read:user,read:org',
    helpText: 'Generate GitHub Personal Access Token ↗',
    hint: 'Requires "repo" (full repository control) and "read:user" scopes.'
  },
  slack: {
    label: 'Slack Bot User OAuth Token',
    placeholder: 'xoxb-xxxxxxxxxxxxxxxxxxxxxxxx',
    helpUrl: 'https://api.slack.com/apps',
    helpText: 'Get Bot Token at api.slack.com/apps ↗',
    hint: 'Requires channels:read, chat:write, and channels:history bot scopes.'
  },
  gmail: {
    label: 'Google Workspace App Password / API Key',
    placeholder: 'Paste Google App Password or Service Account Key',
    helpUrl: 'https://myaccount.google.com/apppasswords',
    helpText: 'Generate Google App Password ↗',
    hint: 'Enables AI to search threads, inspect message bodies, and draft emails.'
  },
  gdrive: {
    label: 'Google Drive API Key / Service Token',
    placeholder: 'AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    helpUrl: 'https://console.cloud.google.com/apis/credentials',
    helpText: 'Google Cloud Credentials Console ↗',
    hint: 'Enables AI to discover files, read spreadsheets, and analyze docs.'
  },
  notion: {
    label: 'Notion Internal Integration Secret',
    placeholder: 'secret_xxxxxxxxxxxxxxxxxxxxxxxx',
    helpUrl: 'https://www.notion.so/my-integrations',
    helpText: 'Create Integration at notion.so/my-integrations ↗',
    hint: 'Copy Internal Integration Secret and share target databases/pages with it.'
  },
  brave_search: {
    label: 'Brave Search API Key',
    placeholder: 'BSAxxxxxxxxxxxxxxxxxxxxxxxx',
    helpUrl: 'https://brave.com/search/api',
    helpText: 'Get API Key at brave.com/search/api ↗',
    hint: 'Enables live web intelligence and documentation retrieval.'
  },
  postgres: {
    label: 'PostgreSQL Connection URI / Token',
    placeholder: 'postgresql://user:password@localhost:5432/dbname',
    helpUrl: '',
    helpText: '',
    hint: 'Read-only connection URI for schema inspection and analytical queries.'
  }
};

function normalizeProvider(item) {
  if (!item) return 'custom';
  let p = (item.provider || item.id || '').toLowerCase().replace('mcp-', '');
  if (p === 'search') return 'brave_search';
  if (p === 'filesystem') return 'files';
  return p;
}

export default function McpAuthorizeModal({
  isOpen,
  item,
  onClose,
  onSuccess,
  userId: propUserId,
  currentUser: propUser
}) {
  const auth = useAuthStore();
  const currentAuthUser = auth?.getCurrentUser?.() || {};
  const currentUser = propUser || currentAuthUser;
  const userId = propUserId || currentUser.id || currentUser.dbId || currentAuthUser.id || currentAuthUser.dbId || 'user';

  // Default to Personal Access Token (Option A) for real authentication
  const [authMethod, setAuthMethod] = useState('token');
  const [accountEmail, setAccountEmail] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [authStep, setAuthStep] = useState('idle'); // 'idle' | 'authorizing' | 'success' | 'error'
  const [authProgress, setAuthProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [validationError, setValidationError] = useState('');

  // Escape key to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && authStep !== 'authorizing') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, authStep]);

  // Reset form and state whenever modal opens or active item changes
  useEffect(() => {
    if (isOpen && item) {
      setAuthStep('idle');
      setAuthProgress(0);
      setStatusMessage('');
      setValidationError('');
      setTokenInput('');
      setShowToken(false);
      setAccountEmail(currentUser.email || currentAuthUser.email || '');
      // Always default to token auth method for real credentials
      setAuthMethod('token');
    }
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  const normalizedProvider = normalizeProvider(item);
  const providerHelp = PROVIDER_TOKEN_HELP[normalizedProvider] || {
    label: `${item.name} API Key / Token`,
    placeholder: 'Paste your secret API key or access token',
    helpUrl: '',
    helpText: '',
    hint: 'Enter your valid credentials to connect this MCP service.'
  };

  const scopes = DEFAULT_PROVIDER_SCOPES[normalizedProvider] || [
    { name: 'Read Access', desc: 'Discover and query tool capabilities via MCP tools/list', sensitive: false },
    { name: 'Execute Tools', desc: 'Autonomous execution in AI squad conversations', sensitive: false }
  ];

  // Simulated OAuth Consent Grant (Sandbox Demo)
  const handleStartOAuth = async () => {
    setValidationError('');
    setAuthStep('authorizing');
    setAuthProgress(15);
    setStatusMessage(`Contacting ${item.name} OAuth 2.0 Identity Server...`);

    try {
      await new Promise((r) => setTimeout(r, 450));
      setAuthProgress(45);
      setStatusMessage(`Verifying scopes: ${scopes.map((s) => s.name).slice(0, 2).join(', ')}...`);

      await new Promise((r) => setTimeout(r, 450));
      setAuthProgress(75);
      setStatusMessage('Encrypting OAuth credentials at rest (AES-GCM)...');

      const payload = {
        user_id: userId,
        provider: normalizedProvider,
        name: item.name,
        auth_type: 'oauth',
        credentials: {
          token: `oauth_${normalizedProvider}_sandbox_${Date.now()}`
        },
        metadata: {
          account: accountEmail.trim() || currentUser.email || currentAuthUser.email || 'authorized_user',
          connected_by: currentUser.name || currentAuthUser.name || 'User',
          auth_flow: 'oauth2_consent_grant',
          mode: 'sandbox_demo',
          scopes: item.default_scopes || scopes.map((s) => s.name)
        }
      };

      const res = await apiService.integrations.connect(payload);
      if (res.data?.status === 'success') {
        setAuthProgress(100);
        setAuthStep('success');
        setStatusMessage(`Sandbox Connected to ${item.name}!`);

        setTimeout(() => {
          if (onSuccess) onSuccess(res.data);
          onClose();
        }, 600);
      } else {
        setAuthStep('error');
        setValidationError(res.error || 'OAuth authorization failed. Please try again.');
      }
    } catch (err) {
      setAuthStep('error');
      setValidationError(`Authorization error: ${err.message}`);
    }
  };

  // Real Personal Access Token / API Key Authorization
  const handleStartTokenAuth = async (e) => {
    e?.preventDefault();
    setValidationError('');

    if (!tokenInput.trim()) {
      setValidationError('Please enter a valid Personal Access Token or API Key to connect.');
      return;
    }

    if (tokenInput.trim().length < 8) {
      setValidationError('Token appears too short. Please provide a complete access token.');
      return;
    }

    setAuthStep('authorizing');
    setAuthProgress(30);
    setStatusMessage(`Validating token credentials with ${item.name}...`);

    try {
      setAuthProgress(65);
      setStatusMessage('Encrypting token with AES-GCM and discovering tools...');

      const payload = {
        user_id: userId,
        provider: normalizedProvider,
        name: item.name,
        auth_type: 'token',
        credentials: {
          token: tokenInput.trim()
        },
        metadata: {
          account: accountEmail.trim() || currentUser.email || currentAuthUser.email || 'authorized_user',
          connected_by: currentUser.name || currentAuthUser.name || 'User',
          auth_flow: 'personal_access_token'
        }
      };

      const res = await apiService.integrations.connect(payload);
      if (res.data?.status === 'success') {
        const conn = res.data.connection || {};
        const acct = conn.metadata?.account || (conn.metadata?.github_user ? `@${conn.metadata.github_user}` : '');
        setAuthProgress(100);
        setAuthStep('success');
        setStatusMessage(`Verified & Connected${acct ? `: ${acct}` : ''}!`);

        setTimeout(() => {
          if (onSuccess) onSuccess(res.data);
          onClose();
        }, 700);
      } else {
        setAuthStep('error');
        setValidationError(res.error || 'Token authorization failed. Please check your token.');
      }
    } catch (err) {
      setAuthStep('error');
      setValidationError(`Token error: ${err.message}`);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setTokenInput(text.trim());
        setValidationError('');
      }
    } catch {
      // Clipboard access not granted, user can paste manually
    }
  };

  return (
    <div
      data-testid="mcp-connect-modal"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="lp-rv-card rounded-2xl max-w-lg w-full p-6 border border-[var(--rv-rim)] space-y-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-surface-container pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[22px]">
                {item.icon || 'extension'}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">
                  Connect {item.name}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-[var(--lp-agent-soft)] text-[var(--lp-agent)] text-[10px] font-medium">
                  {item.badge || 'MCP Tool'}
                </span>
              </div>
              <p className="font-code-sm text-[11px] text-on-surface-variant">
                Model Context Protocol · Secure Credentials Gateway
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={authStep === 'authorizing'}
            className="w-8 h-8 rounded-full glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-40 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">close</span>
          </button>
        </div>

        {/* User Identity Preview */}
        <div className="flex items-center justify-between p-2.5 rounded-2xl bg-surface-container-low border border-surface-container text-body-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-[11px]">
              {currentUser.avatar || (currentUser.name ? currentUser.name.slice(0, 2).toUpperCase() : 'US')}
            </div>
            <div>
              <span className="font-medium text-on-surface text-[12px] block">
                {currentUser.name || 'Current User'}
              </span>
              <span className="font-code-sm text-on-surface-variant text-[11px]">
                {currentUser.email || accountEmail || 'Authenticated Session'}
              </span>
            </div>
          </div>
          <span className="text-[10px] text-[var(--lp-ok)] font-semibold bg-[var(--lp-ok-soft)] px-2 py-0.5 rounded border border-[var(--lp-ok)]/30">
            Active Session
          </span>
        </div>

        {/* Auth Mode Toggle */}
        <div role="tablist" aria-label="Authentication method" className="flex rounded-xl bg-[var(--lp-sunken)] p-1 border border-[var(--lp-line)]">
          <button
            type="button"
            role="tab"
            aria-selected={authMethod === 'token'}
            onClick={() => {
              setAuthMethod('token');
              setValidationError('');
            }}
            disabled={authStep === 'authorizing'}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50 disabled:cursor-not-allowed ${
              authMethod === 'token'
                ? 'bg-[var(--lp-raised-2)] text-[var(--lp-ink)] shadow-xs border border-[var(--lp-line-2)]'
                : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised)]'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">key</span>
            <span className="whitespace-nowrap">Personal Access Token</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authMethod === 'oauth'}
            onClick={() => {
              setAuthMethod('oauth');
              setValidationError('');
            }}
            disabled={authStep === 'authorizing'}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50 disabled:cursor-not-allowed ${
              authMethod === 'oauth'
                ? 'bg-[var(--lp-raised-2)] text-[var(--lp-ink)] shadow-xs border border-[var(--lp-line-2)]'
                : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised)]'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">verified_user</span>
            <span className="whitespace-nowrap">OAuth 2.0</span>
          </button>
        </div>

        {/* Tab 1: Personal Access Token (Recommended) */}
        {authMethod === 'token' ? (
          <div className="space-y-3">
            {/* Provider Token Helper Guide Banner */}
            {providerHelp.helpUrl ? (
              <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 text-body-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-primary flex items-center gap-1.5 text-[12px]">
                    <span className="material-symbols-outlined text-[16px]">help</span>
                    <span>How to get your {item.name} Token</span>
                  </span>
                  <a
                    href={providerHelp.helpUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline font-label-md text-[11px] font-bold"
                  >
                    <span>{providerHelp.helpText}</span>
                  </a>
                </div>
                <p className="text-[11px] text-on-surface-variant leading-relaxed">
                  {providerHelp.hint}
                </p>
              </div>
            ) : null}

            {/* Token Input with Show/Hide & Paste */}
            <div className="space-y-1.5">
              <label className="font-label-md text-label-sm text-on-surface font-medium flex items-center justify-between">
                <span>{providerHelp.label}</span>
                <span className="text-[10px] text-[var(--lp-agent)] font-medium">Required</span>
              </label>

              <div className="relative flex items-center">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={tokenInput}
                  onChange={(e) => {
                    setTokenInput(e.target.value);
                    setValidationError('');
                  }}
                  placeholder={providerHelp.placeholder}
                  className="w-full pl-3 pr-20 py-2.5 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-code-sm text-xs"
                />
                <div className="absolute right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePasteClipboard}
                    title="Paste from clipboard"
                    className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer text-[11px] font-label-sm px-1.5"
                  >
                    Paste
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowToken(!showToken)}
                    title={showToken ? 'Hide token' : 'Show token'}
                    className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {showToken ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Tab 2: OAuth 2.0 Explanation & Sandbox Notice */
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-[var(--lp-warn-soft)] border border-[var(--lp-warn)]/30 text-xs space-y-2">
              <span className="font-semibold text-[var(--lp-warn)] flex items-center gap-1.5 text-[12px]">
                <span className="material-symbols-outlined text-[17px]">info</span>
                <span>OAuth 2.0 App Setup Notice</span>
              </span>
              <p className="text-[11px] text-on-surface-variant leading-relaxed">
                Direct OAuth 2.0 web redirect requires registering an OAuth App with {item.name} and configuring <code className="px-1 py-0.5 rounded bg-surface-container text-primary font-code-sm">CLIENT_ID</code> & <code className="px-1 py-0.5 rounded bg-surface-container text-primary font-code-sm">CLIENT_SECRET</code> in the backend.
              </p>
              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMethod('token')}
                  className="text-primary hover:underline font-label-md text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]">arrow_back</span>
                  <span className="whitespace-nowrap">Use Personal Access Token</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Scopes & Permissions Breakdown (Flat rows, no card-in-card nesting) */}
        <div className="space-y-1.5">
          <span className="text-[11px] text-[var(--lp-muted)] font-medium block">
            Requested Scopes & Capabilities
          </span>
          <div className="divide-y divide-[var(--lp-line)] border border-[var(--lp-line)] rounded-xl bg-[var(--lp-sunken)] max-h-36 overflow-y-auto">
            {scopes.map((scope, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 p-2.5 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <span className="font-semibold text-[var(--lp-ink)] block text-xs truncate">
                    {scope.name}
                  </span>
                  <p className="text-[var(--lp-muted)] text-[11px] leading-tight truncate">
                    {scope.desc}
                  </p>
                </div>
                <span
                  className={`flex-shrink-0 px-2 py-0.5 rounded text-[10px] font-medium border ${
                    scope.sensitive
                      ? 'bg-[var(--lp-warn-soft)] text-[var(--lp-warn)] border-[var(--lp-warn)]/30'
                      : 'bg-[var(--lp-ok-soft)] text-[var(--lp-ok)] border-[var(--lp-ok)]/30'
                  }`}
                >
                  {scope.sensitive ? 'Confirm in Chat' : 'Read only'}
                </span>
              </div>
            ))}
            {scopes.length === 0 && (
              <div className="p-3 text-center text-xs text-[var(--lp-muted)] italic">
                No special permissions requested.
              </div>
            )}
          </div>
        </div>

        {/* In-Flight Authorization Progress */}
        {authStep === 'authorizing' && (
          <div className="space-y-2 p-3 rounded-2xl bg-surface-container-low border border-surface-container animate-in fade-in">
            <div className="flex items-center justify-between font-code-sm text-[11px]">
              <span className="text-primary font-semibold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] animate-spin">
                  progress_activity
                </span>
                <span>{statusMessage}</span>
              </span>
              <span className="text-on-surface-variant">{authProgress}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full bg-[var(--lp-agent)] rounded-full"
                style={{ width: `${authProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Validation or Error Message */}
        {validationError && (
          <div className="p-3 rounded-xl bg-error-container/20 border border-error-container/40 text-error font-body-sm text-[12px] flex items-start gap-2">
            <span className="material-symbols-outlined text-[16px] flex-shrink-0 mt-0.5">error</span>
            <span className="leading-snug">{validationError}</span>
          </div>
        )}

        {/* Success Confirmation */}
        {authStep === 'success' && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 font-body-sm text-[12px] flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--lp-line)]">
          <button
            type="button"
            onClick={onClose}
            disabled={authStep === 'authorizing'}
            className="px-4 py-2 rounded-xl bg-[var(--lp-sunken)] hover:bg-[var(--lp-raised-2)] active:scale-95 motion-reduce:active:scale-100 border border-[var(--lp-line-2)] text-[var(--lp-ink)] text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Cancel
          </button>

          {authMethod === 'token' ? (
            <button
              type="button"
              onClick={handleStartTokenAuth}
              disabled={authStep === 'authorizing' || authStep === 'success' || !tokenInput.trim()}
              className="px-5 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {authStep === 'authorizing' ? (
                <>
                  <span className="material-symbols-outlined text-[16px] animate-spin">
                    progress_activity
                  </span>
                  <span className="whitespace-nowrap">Validating…</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  <span className="whitespace-nowrap">Connect Token</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartOAuth}
              disabled={authStep === 'authorizing' || authStep === 'success'}
              className="px-5 py-2 rounded-xl bg-[var(--lp-agent)] hover:bg-[var(--lp-agent-2)] active:scale-95 motion-reduce:active:scale-100 text-[var(--lp-on-agent)] text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {authStep === 'authorizing' ? (
                <>
                  <span className="material-symbols-outlined text-[16px] animate-spin">
                    progress_activity
                  </span>
                  <span className="whitespace-nowrap">Authorizing…</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[16px]">science</span>
                  <span className="whitespace-nowrap">Test Handshake</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
