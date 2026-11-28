import { useState, useEffect, lazy, Suspense } from 'react';
import SpotlightTabs from './components/SpotlightTabs';
import AccidentDetectionChat from './components/AccidentDetectionChat';
import ErrorBoundary from './components/ErrorBoundary';
import AuthScreen from './components/AuthScreen';
import SquadMascot from './components/SquadMascot';
import LandingPage from './components/LandingPage';
import { useAuthStore, authStore } from './data/authStore';
import { syncManager } from './data/syncManager';
import { isSupabaseConfigured, supabaseConfigError } from './data/supabaseClient';

// Lazy-load secondary workspaces to enable code splitting and reduce initial bundle size
const CallsWorkspace = lazy(() => import('./components/CallsWorkspace'));
const SettingsWorkspace = lazy(() => import('./components/SettingsWorkspace'));
const TasksWorkspace = lazy(() => import('./components/TasksWorkspace'));
const StatusObservabilityWorkspace = lazy(() => import('./components/StatusObservabilityWorkspace'));
const FilesWorkspace = lazy(() => import('./components/FilesWorkspace'));
const IntegrationsWorkspace = lazy(() => import('./components/IntegrationsWorkspace'));
const WorkspacesWorkspace = lazy(() => import('./components/WorkspacesWorkspace'));

const OBSIDIAN_STARS = [
  { x: '8%', y: '12%', size: 3, opacity: 0.24, delay: '0s' },
  { x: '21%', y: '18%', size: 2, opacity: 0.2, delay: '1.1s' },
  { x: '37%', y: '9%', size: 3, opacity: 0.3, delay: '2.3s' },
  { x: '54%', y: '16%', size: 2, opacity: 0.22, delay: '0.6s' },
  { x: '73%', y: '11%', size: 3, opacity: 0.28, delay: '3.2s' },
  { x: '89%', y: '22%', size: 2, opacity: 0.24, delay: '1.8s' },
  { x: '14%', y: '56%', size: 2, opacity: 0.18, delay: '2.7s' },
  { x: '31%', y: '74%', size: 3, opacity: 0.25, delay: '0.4s' },
  { x: '62%', y: '68%', size: 2, opacity: 0.2, delay: '3.6s' },
  { x: '82%', y: '58%', size: 3, opacity: 0.32, delay: '1.5s' },
  { x: '46%', y: '86%', size: 2, opacity: 0.22, delay: '2.9s' },
  { x: '92%', y: '82%', size: 3, opacity: 0.26, delay: '0.9s' }
];

function ObsidianPixelBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="app-obsidian-dots" />
      <svg
        className="absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {OBSIDIAN_STARS.map((star, idx) => (
          <rect
            key={idx}
            x={star.x}
            y={star.y}
            width={star.size}
            height={star.size}
            fill="#f6f6f4"
            opacity={star.opacity}
            shapeRendering="crispEdges"
            className="app-pixel-star"
            style={{ animationDelay: star.delay }}
          />
        ))}
      </svg>
    </div>
  );
}

function WorkspaceLoadingFallback() {
  return (
    <div
      className="flex-1 h-full pl-[68px] flex flex-col items-center justify-center p-6 text-center bg-[var(--lp-bg)] text-[var(--lp-ink)]"
      role="status"
      aria-label="Loading workspace"
    >
      <div className="p-6 max-w-sm w-full lp-rv-card rounded-2xl border flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line-2)] flex items-center justify-center">
          <span className="material-symbols-outlined text-[24px] text-[var(--lp-agent)] animate-spin motion-reduce:animate-none">
            progress_activity
          </span>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[var(--lp-ink)] font-headline-sm">
            Loading Workspace
          </p>
          <p className="text-[11px] text-[var(--lp-muted)] font-body-sm">
            Preparing tools, agents, and workspace state…
          </p>
        </div>
        <div className="w-full space-y-2 pt-2" aria-hidden="true">
          <div className="h-2 w-3/4 mx-auto rounded-full bg-[var(--lp-raised-2)] animate-pulse motion-reduce:animate-none" />
          <div className="h-2 w-1/2 mx-auto rounded-full bg-[var(--lp-sunken)] animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [activeView, setActiveView] = useState('chat'); // 'chat' | 'calls' | 'settings' | 'status' | 'workspaces' | 'tasks' | 'files' | 'integrations'
  const [requestedChatId, setRequestedChatId] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const auth = useAuthStore();
  const isAuthenticated = auth.isAuthenticated();
  const isAuthInitializing = auth.isInitializing?.();
  const currentUser = auth.getCurrentUser();
  const [syncState, setSyncState] = useState(syncManager.getSnapshot());

  // Listen for programmatic workspace navigation events
  useEffect(() => {
    const handleNav = (e) => {
      if (e.detail?.view) setActiveView(e.detail.view);
    };
    window.addEventListener('synapse:navigate', handleNav);
    return () => window.removeEventListener('synapse:navigate', handleNav);
  }, []);

  // Initialize unified cross-device sync manager on login and fetch fresh profile from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    if (currentUser?.id) {
      auth.refreshProfile(currentUser.id);
      syncManager.init(currentUser.id);
      const unsub = syncManager.subscribe(() => {
        setSyncState(syncManager.getSnapshot());
      });
      return () => {
        unsub();
        syncManager.destroy();
      };
    }
  }, [currentUser?.id]);

  // Apply visual theme, accent, typography, density and accessibility preferences
  useEffect(() => {
    const prefs = currentUser?.preferences || {};
    const toggles = prefs.toggles || {};
    if (typeof document !== 'undefined') {
      // Accessibility toggles
      if (toggles.reducedMotion) {
        document.documentElement.classList.add('reduced-motion');
      } else {
        document.documentElement.classList.remove('reduced-motion');
      }
      if (toggles.highContrast) {
        document.documentElement.classList.add('high-contrast');
      } else {
        document.documentElement.classList.remove('high-contrast');
      }

      // Theme attribute & class
      const activeTheme = prefs.theme || 'midnight-slate';
      document.documentElement.setAttribute('data-theme', activeTheme);
      ['theme-midnight-slate', 'theme-obsidian', 'theme-ivory-light', 'theme-cyber', 'theme-amethyst', 'theme-ivory-slate'].forEach(cls => {
        document.documentElement.classList.remove(cls);
      });
      document.documentElement.classList.add(`theme-${activeTheme}`);

      // Accent color
      if (prefs.accentColor) {
        document.documentElement.setAttribute('data-accent', prefs.accentColor);
      } else {
        document.documentElement.removeAttribute('data-accent');
      }

      // UI Density
      if (prefs.density) {
        document.documentElement.setAttribute('data-density', prefs.density);
      } else {
        document.documentElement.removeAttribute('data-density');
      }

      // Font scale
      if (prefs.fontScale) {
        document.documentElement.style.setProperty('--font-scale', `${prefs.fontScale}px`);
      }
    }
  }, [
    currentUser?.preferences?.theme,
    currentUser?.preferences?.accentColor,
    currentUser?.preferences?.density,
    currentUser?.preferences?.fontScale,
    currentUser?.preferences?.toggles?.reducedMotion,
    currentUser?.preferences?.toggles?.highContrast
  ]);

  if (!isSupabaseConfigured) {
    return (
      <div className="app-obsidian relative min-h-screen w-full flex items-center justify-center p-6 bg-[var(--lp-bg)] text-[var(--lp-ink)]">
        <ObsidianPixelBackdrop />
        <div className="relative z-10 max-w-md w-full bg-[var(--lp-raised)] rounded-3xl border border-[var(--lp-line-2)] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--lp-danger-soft)] text-[var(--lp-danger)] border border-[var(--lp-danger)]/30 flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[22px]">error</span>
            </div>
            <div>
              <h1 className="font-headline-md text-headline-sm font-semibold text-[var(--lp-ink)]">
                Configuration Required
              </h1>
              <p className="text-xs text-[var(--lp-muted)]">
                Supabase environment variables are missing
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--lp-muted)] leading-relaxed">
            {supabaseConfigError}
          </p>
          <div className="p-3 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line)] font-mono text-[11px] text-[var(--lp-ink)] space-y-1">
            <p>VITE_SUPABASE_URL=https://your-project-ref.supabase.co</p>
            <p>VITE_SUPABASE_ANON_KEY=your-anon-key-here</p>
          </div>
        </div>
      </div>
    );
  }

  if (isAuthInitializing) {
    return (
      <div className="app-obsidian relative min-h-screen w-full flex items-center justify-center p-6 bg-[var(--lp-bg)] text-[var(--lp-ink)]" role="status" aria-label="Checking session">
        <ObsidianPixelBackdrop />
        <div className="relative z-10 p-6 max-w-sm w-full lp-rv-card rounded-2xl border flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[var(--lp-sunken)] border border-[var(--lp-line-2)] flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px] text-[var(--lp-agent)] animate-spin motion-reduce:animate-none">
              progress_activity
            </span>
          </div>
          <p className="text-xs text-[var(--lp-muted)] font-medium">
            Checking session…
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (!showAuth) {
      return (
        <LandingPage
          onGetStarted={() => setShowAuth(true)}
          onSignIn={() => setShowAuth(true)}
        />
      );
    }
    return <AuthScreen onAuthenticated={() => setActiveView('chat')} />;
  }

  return (
    <div className="app-obsidian flex flex-col h-screen w-full max-w-full overflow-hidden bg-[var(--lp-bg)] text-[var(--lp-ink)] relative">
      <ObsidianPixelBackdrop />

      {/* Cross-Device Sync Status Notification Banner (Discrete pill) */}
      {!syncState.isOnline && (
        <div className="fixed top-2 right-4 z-50 px-3 py-1 rounded-full bg-amber-500/90 text-white text-[11px] font-medium shadow-md flex items-center gap-1.5 backdrop-blur-xs animate-pulse motion-reduce:animate-none">
          <span className="material-symbols-outlined text-[14px]">cloud_off</span>
          <span>Offline · {syncState.pendingCount} change{syncState.pendingCount === 1 ? '' : 's'} queued</span>
        </div>
      )}
      {syncState.isOnline && syncState.status === 'syncing' && (
        <div className="fixed top-2 right-4 z-50 px-3 py-1 rounded-full bg-[var(--lp-agent)] text-[var(--lp-on-agent)] text-[11px] font-medium shadow-md flex items-center gap-1.5 backdrop-blur-xs animate-pulse motion-reduce:animate-none">
          <span className="material-symbols-outlined text-[14px] animate-spin motion-reduce:animate-none">sync</span>
          <span>Syncing across devices…</span>
        </div>
      )}

      {/* 1. Main Workspace Area (never overlapped by bottom dock) */}
      <div className="relative z-10 flex-1 min-h-0 flex w-full overflow-hidden">
        {/* Persistent Primary Chat View */}
        <div className={activeView === 'chat' ? 'h-full w-full' : 'hidden'}>
          <AccidentDetectionChat
            requestedChatId={requestedChatId}
            onNavigateCalls={() => setActiveView('calls')}
          />
        </div>

        {/* Dynamic Secondary Workspaces wrapped in ErrorBoundary and Suspense */}
        {activeView !== 'chat' && (
          <div className="flex-1 h-full min-w-0 flex">
            <ErrorBoundary onReset={() => setActiveView('chat')}>
              <Suspense fallback={<WorkspaceLoadingFallback />}>
                {activeView === 'workspaces' && (
                  <WorkspacesWorkspace
                    onOpenProjectChat={(squadId) => {
                      setRequestedChatId(squadId);
                      setActiveView('chat');
                    }}
                  />
                )}

                {activeView === 'calls' && (
                  <CallsWorkspace onNavigateChat={() => setActiveView('chat')} />
                )}

                {activeView === 'settings' && (
                  <SettingsWorkspace />
                )}

                {activeView === 'tasks' && (
                  <TasksWorkspace />
                )}

                {activeView === 'status' && (
                  <StatusObservabilityWorkspace />
                )}

                {activeView === 'files' && (
                  <FilesWorkspace />
                )}

                {activeView === 'integrations' && (
                  <IntegrationsWorkspace />
                )}
              </Suspense>
            </ErrorBoundary>
          </div>
        )}
      </div>

      {/* 2. Single Bottom Dock: Brand + Secondary Views + SpotlightTabs + Account */}
      <footer className="flex-none relative z-30 flex items-center justify-between gap-3 px-4 py-2 border-t border-[var(--lp-line)] bg-[var(--lp-bg)]/95 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveView('chat')}
            title="Squad Workspace"
            className="flex items-center justify-center rounded-xl p-1 hover:bg-[var(--lp-raised)] transition-colors"
          >
            <SquadMascot size={26} />
          </button>
          <div className="hidden sm:flex items-center gap-1 pl-1">
            {[
              { id: 'status', icon: 'monitoring', label: 'Observability' },
              { id: 'files', icon: 'folder', label: 'Files' },
              { id: 'integrations', icon: 'hub', label: 'Integrations' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                  activeView === item.id
                    ? 'bg-[var(--lp-raised-2)] text-[var(--lp-agent)] border border-[var(--lp-line-2)]'
                    : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised)]'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
              </button>
            ))}
          </div>
        </div>

        <SpotlightTabs activeView={activeView} onSelectView={setActiveView} />

        <div className="flex items-center gap-2">
          {currentUser && (
            <button
              type="button"
              onClick={() => setActiveView('settings')}
              title={currentUser.name || currentUser.email || 'Profile & Settings'}
              className="w-8 h-8 rounded-full bg-[var(--lp-raised-2)] border border-[var(--lp-line-2)] text-[var(--lp-ink)] text-[11px] font-semibold flex items-center justify-center hover:border-[var(--lp-agent)] transition-colors"
            >
              {(currentUser.name || currentUser.email || 'U').slice(0, 2).toUpperCase()}
            </button>
          )}
          <button
            type="button"
            onClick={() => authStore.logout()}
            title="Sign Out"
            aria-label="Sign Out"
            className="w-8 h-8 rounded-lg text-[var(--lp-muted)] hover:text-[var(--lp-danger)] hover:bg-[var(--lp-raised)] flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
