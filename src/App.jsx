import { useState, useEffect, lazy, Suspense } from 'react';
import NavigationRail from './components/NavigationRail';
import AccidentDetectionChat from './components/AccidentDetectionChat';
import ErrorBoundary from './components/ErrorBoundary';
import AuthScreen from './components/AuthScreen';
import SquadMascot from './components/SquadMascot';
import LandingPage from './components/LandingPage';
import { useAuthStore } from './data/authStore';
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

function WorkspaceLoadingFallback() {
  return (
    <div className="flex-1 h-full pl-[92px] pr-space-lg py-space-lg flex flex-col items-center justify-center text-center bg-surface">
      <div className="p-space-lg max-w-sm w-full plum-pod rounded-3xl flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl glass-icon-badge flex items-center justify-center">
          <SquadMascot size={32} />
        </div>
        <p className="font-label-md text-body-sm text-on-surface-variant font-medium">
          Loading workspace...
        </p>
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
      <div className="min-h-screen w-full flex items-center justify-center p-6 bg-surface text-on-surface">
        <div className="max-w-md w-full bg-surface-container-lowest rounded-3xl border border-surface-container-high shadow-xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-error-container text-error flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[22px]">error</span>
            </div>
            <div>
              <h1 className="font-headline-md text-headline-sm font-semibold text-on-surface">
                Configuration Required
              </h1>
              <p className="text-xs text-on-surface-variant">
                Supabase environment variables are missing
              </p>
            </div>
          </div>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            {supabaseConfigError}
          </p>
          <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container font-code-sm text-[11px] text-on-surface space-y-1">
            <p>VITE_SUPABASE_URL=https://your-project-ref.supabase.co</p>
            <p>VITE_SUPABASE_ANON_KEY=your-anon-key-here</p>
          </div>
        </div>
      </div>
    );
  }

  if (isAuthInitializing) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-6 bg-surface text-on-surface">
        <div className="p-space-lg max-w-sm w-full plum-pod rounded-3xl flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl glass-icon-badge flex items-center justify-center">
            <SquadMascot size={32} />
          </div>
          <p className="font-label-md text-body-sm text-on-surface-variant font-medium">
            Checking session...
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
    <div className="flex h-screen w-full max-w-full overflow-hidden bg-surface text-on-surface relative">
      {/* 1. Global Navigation Rail (Fixed 68px) */}
      <NavigationRail activeView={activeView} setActiveView={setActiveView} />

      {/* Cross-Device Sync Status Notification Banner (Discrete pill) */}
      {!syncState.isOnline && (
        <div className="fixed top-2 right-4 z-50 px-3 py-1 rounded-full bg-amber-500/90 text-white font-code-sm text-[11px] font-medium shadow-md flex items-center gap-1.5 backdrop-blur-xs animate-pulse">
          <span className="material-symbols-outlined text-[14px]">cloud_off</span>
          <span>Offline · {syncState.pendingCount} change{syncState.pendingCount === 1 ? '' : 's'} queued</span>
        </div>
      )}
      {syncState.isOnline && syncState.status === 'syncing' && (
        <div className="fixed top-2 right-4 z-50 px-3 py-1 rounded-full bg-primary/90 text-white font-code-sm text-[11px] font-medium shadow-md flex items-center gap-1.5 backdrop-blur-xs animate-pulse">
          <span className="material-symbols-outlined text-[14px] animate-spin">sync</span>
          <span>Syncing across devices...</span>
        </div>
      )}

      {/* 2. Persistent Primary Chat View (Maintains active chat, scroll, and real-time state across workspace tab switches) */}
      <div className={activeView === 'chat' ? 'h-full w-full' : 'hidden'}>
        <AccidentDetectionChat
          requestedChatId={requestedChatId}
          onNavigateCalls={() => setActiveView('calls')}
        />
      </div>

      {/* 3. Dynamic Secondary Workspaces wrapped in ErrorBoundary and Suspense */}
      {activeView !== 'chat' && (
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
      )}
    </div>
  );
}
