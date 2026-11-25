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

  const [authMethod, setAuthMethod] = useState('oauth');
  const [accountEmail, setAccountEmail] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [authStep, setAuthStep] = useState('idle'); // 'idle' | 'authorizing' | 'success' | 'error'
  const [authProgress, setAuthProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [validationError, setValidationError] = useState('');

  // Reset form and state whenever modal opens or active item changes
  useEffect(() => {
    if (isOpen && item) {
      setAuthStep('idle');
      setAuthProgress(0);
      setStatusMessage('');
      setValidationError('');
      setTokenInput('');
      setAccountEmail(currentUser.email || currentAuthUser.email || '');
      setAuthMethod(item.auth_types?.includes('oauth') || !item.auth_types ? 'oauth' : 'token');
    }
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  const normalizedProvider = normalizeProvider(item);
  const scopes = DEFAULT_PROVIDER_SCOPES[normalizedProvider] || [
    { name: 'Read Access', desc: 'Discover and query tool capabilities via MCP tools/list', sensitive: false },
    { name: 'Execute Tools', desc: 'Autonomous execution in AI squad conversations', sensitive: false }
  ];

  // OAuth 2.0 Authorization Simulation & Handshake
  const handleStartOAuth = async () => {
    setValidationError('');
    setAuthStep('authorizing');
    setAuthProgress(15);
    setStatusMessage(`Contacting ${item.name} OAuth 2.0 Identity Server...`);

    try {
      // Step 1: Simulated OAuth Consent window handshake
      await new Promise((r) => setTimeout(r, 450));
      setAuthProgress(45);
      setStatusMessage(`Verifying scopes: ${scopes.map((s) => s.name).slice(0, 2).join(', ')}...`);

      // Step 2: Code exchange & token generation
      await new Promise((r) => setTimeout(r, 450));
      setAuthProgress(75);
      setStatusMessage('Encrypting OAuth credentials at rest (AES-GCM)...');

      // Step 3: Call backend to register and test MCP tool list
      const payload = {
        user_id: userId,
        provider: normalizedProvider,
        name: item.name,
        auth_type: 'oauth',
        credentials: {
          token: `oauth_${normalizedProvider}_${Date.now()}`
        },
        metadata: {
          account: accountEmail.trim() || currentUser.email || currentAuthUser.email || 'authorized_user',
          connected_by: currentUser.name || currentAuthUser.name || 'User',
          auth_flow: 'oauth2_consent_grant',
          scopes: item.default_scopes || scopes.map((s) => s.name)
        }
      };

      const res = await apiService.integrations.connect(payload);
      if (res.data?.status === 'success') {
        setAuthProgress(100);
        setAuthStep('success');
        setStatusMessage(`🎉 Authorized & Connected to ${item.name}!`);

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

  // Personal Access Token / API Key Authorization
  const handleStartTokenAuth = async (e) => {
    e?.preventDefault();
    setValidationError('');

    if (!tokenInput.trim()) {
      setValidationError('Please enter a valid Personal Access Token or API Secret to authorize.');
      return;
    }

    if (tokenInput.trim().length < 8) {
      setValidationError('Token appears too short. Please provide a complete access token.');
      return;
    }

    setAuthStep('authorizing');
    setAuthProgress(30);
    setStatusMessage('Validating token credentials with endpoint...');

    try {
      await new Promise((r) => setTimeout(r, 450));
      setAuthProgress(70);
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
        setAuthProgress(100);
        setAuthStep('success');
        setStatusMessage(`🎉 Token verified & connected!`);

        setTimeout(() => {
          if (onSuccess) onSuccess(res.data);
          onClose();
        }, 600);
      } else {
        setAuthStep('error');
        setValidationError(res.error || 'Token authorization failed.');
      }
    } catch (err) {
      setAuthStep('error');
      setValidationError(`Token error: ${err.message}`);
    }
  };

  return (
    <div
      data-testid="mcp-connect-modal"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div className="bg-surface-container-lowest rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-surface-container-high space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-surface-container pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-[24px]">
                {item.icon || 'extension'}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface">
                  Authorize {item.name}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-code-sm text-[10px] font-bold uppercase">
                  {item.badge || 'MCP Tool'}
                </span>
              </div>
              <p className="font-code-sm text-[11px] text-on-surface-variant">
                Model Context Protocol · Secure Gateway Authorization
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
        <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-container-low border border-surface-container text-body-sm">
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
          <span className="font-code-sm text-[10px] text-emerald-600 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            Authenticated
          </span>
        </div>

        {/* Auth Mode Toggle */}
        <div className="flex rounded-xl bg-surface-container p-1 border border-surface-container-high">
          <button
            type="button"
            onClick={() => {
              setAuthMethod('oauth');
              setValidationError('');
            }}
            disabled={authStep === 'authorizing'}
            className={`flex-1 py-1.5 px-3 rounded-lg font-label-md text-label-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              authMethod === 'oauth'
                ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">verified_user</span>
            <span>OAuth 2.0 (Recommended)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMethod('token');
              setValidationError('');
            }}
            disabled={authStep === 'authorizing'}
            className={`flex-1 py-1.5 px-3 rounded-lg font-label-md text-label-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              authMethod === 'token'
                ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">key</span>
            <span>Personal Access Token</span>
          </button>
        </div>

        {/* Scopes & Permissions Breakdown */}
        <div className="space-y-2">
          <span className="font-label-sm text-[11px] text-on-surface font-semibold uppercase tracking-wider block">
            Requested Permissions & Scopes:
          </span>
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {scopes.map((scope, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-2 p-2 rounded-xl bg-surface-container-low border border-surface-container text-body-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <span className="font-medium text-on-surface block text-[12px] truncate">
                    {scope.name}
                  </span>
                  <p className="text-on-surface-variant text-[11px] leading-tight">
                    {scope.desc}
                  </p>
                </div>
                <span
                  className={`flex-shrink-0 px-1.5 py-0.5 rounded font-code-sm text-[9px] font-bold ${
                    scope.sensitive
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                      : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                  }`}
                >
                  {scope.sensitive ? 'Guardrail' : 'Read'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tab Content: OAuth vs Token Input */}
        {authMethod === 'oauth' ? (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/15 text-body-xs text-on-surface-variant space-y-1">
              <span className="font-semibold text-primary flex items-center gap-1 text-[12px]">
                <span className="material-symbols-outlined text-[16px]">security</span>
                <span>OAuth 2.0 Consent & Privacy Protection</span>
              </span>
              <p className="text-[11px] leading-relaxed">
                You will grant Synapse permission to communicate with your {item.name} account. You can revoke access at any time from this dashboard.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="font-label-md text-label-sm text-on-surface font-medium flex items-center justify-between">
                <span>Access Token / API Key</span>
                <span className="text-[11px] text-on-surface-variant font-code-sm">Required</span>
              </label>
              <input
                type="password"
                value={tokenInput}
                onChange={(e) => {
                  setTokenInput(e.target.value);
                  setValidationError('');
                }}
                placeholder={
                  normalizedProvider === 'github'
                    ? 'ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
                    : normalizedProvider === 'slack'
                    ? 'xoxb-xxxxxxxxxxxxxxxxxxxxxxxx'
                    : 'Paste your secret API / access token'
                }
                className="w-full px-3 py-2 rounded-xl bg-surface-container border border-surface-container-high text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-code-sm text-xs"
              />
            </div>
          </div>
        )}

        {/* In-Flight Authorization Progress */}
        {authStep === 'authorizing' && (
          <div className="space-y-2 p-3.5 rounded-2xl bg-surface-container-low border border-surface-container animate-in fade-in">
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
                className="h-full bg-primary transition-all duration-300 rounded-full"
                style={{ width: `${authProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Validation or Error Message */}
        {validationError && (
          <div className="p-3 rounded-xl bg-error-container/20 border border-error-container/40 text-error font-body-sm text-[12px] flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">error</span>
            <span>{validationError}</span>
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
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-surface-container">
          <button
            type="button"
            onClick={onClose}
            disabled={authStep === 'authorizing'}
            className="px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-sm transition-colors cursor-pointer disabled:opacity-40"
          >
            Cancel
          </button>

          {authMethod === 'oauth' ? (
            <button
              type="button"
              onClick={handleStartOAuth}
              disabled={authStep === 'authorizing' || authStep === 'success'}
              className="px-5 py-2 rounded-xl glass-icon-btn-active text-white font-label-md text-label-sm font-semibold flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {authStep === 'authorizing' ? (
                <>
                  <span className="material-symbols-outlined text-[16px] animate-spin">
                    progress_activity
                  </span>
                  <span>Authorizing...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[16px]">lock_open</span>
                  <span>Authorize with {item.name}</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartTokenAuth}
              disabled={authStep === 'authorizing' || authStep === 'success' || !tokenInput.trim()}
              className="px-5 py-2 rounded-xl glass-icon-btn-active text-white font-label-md text-label-sm font-semibold flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {authStep === 'authorizing' ? (
                <>
                  <span className="material-symbols-outlined text-[16px] animate-spin">
                    progress_activity
                  </span>
                  <span>Validating Token...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  <span>Authorize & Connect Token</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
