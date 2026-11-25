import { useState, useEffect, lazy, Suspense } from 'react';
import NavigationRail from './components/NavigationRail';
import AccidentDetectionChat from './components/AccidentDetectionChat';
import ErrorBoundary from './components/ErrorBoundary';
import AuthScreen from './components/AuthScreen';
import { useAuthStore } from './data/authStore';
import { syncManager } from './data/syncManager';

// Lazy-load secondary workspaces to enable code splitting and reduce initial bundle size
const CallsWorkspace = lazy(() => import('./components/CallsWorkspace'));
const SettingsWorkspace = lazy(() => import('./components/SettingsWorkspace'));
const TasksWorkspace = lazy(() => import('./components/TasksWorkspace'));
const StatusObservabilityWorkspace = lazy(() => import('./components/StatusObservabilityWorkspace'));
const FilesWorkspace = lazy(() => import('./components/FilesWorkspace'));
const IntegrationsWorkspace = lazy(() => import('./components/IntegrationsWorkspace'));

function WorkspaceLoadingFallback() {
  return (
    <div className="flex-1 h-full pl-[68px] flex flex-col items-center justify-center p-space-lg text-center bg-surface">
      <div className="p-space-lg max-w-sm w-full bg-surface-container-lowest rounded-2xl border border-surface-container-high shadow-xs flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-xl glass-icon-badge text-primary flex items-center justify-center animate-spin">
          <span className="material-symbols-outlined text-[24px]">progress_activity</span>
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
  const auth = useAuthStore();
  const isAuthenticated = auth.isAuthenticated();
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

  // Apply accessibility classes based on user preferences
  useEffect(() => {
    const toggles = currentUser?.preferences?.toggles || {};
    if (typeof document !== 'undefined') {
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
    }
  }, [currentUser?.preferences?.toggles?.reducedMotion, currentUser?.preferences?.toggles?.highContrast]);

  if (!isAuthenticated) {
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

      {/* 2. Main Content Dynamic Views wrapped in ErrorBoundary and Suspense */}
      <ErrorBoundary onReset={() => setActiveView('chat')}>
        <Suspense fallback={<WorkspaceLoadingFallback />}>
          {activeView === 'chat' && (
            <AccidentDetectionChat onNavigateCalls={() => setActiveView('calls')} />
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

          {/* Additional Fallback Views */}
          {activeView === 'workspaces' && (
            <div className="flex-1 h-full pl-[68px] flex flex-col items-center justify-center p-space-lg text-center bg-surface">
              <div className="p-space-lg max-w-md w-full bg-surface-container-lowest rounded-2xl border border-surface-container-high shadow-sm space-y-space-md">
                <div className="w-14 h-14 rounded-2xl glass-icon-badge text-primary flex items-center justify-center mx-auto shadow-md">
                  <span className="material-symbols-outlined text-[32px]">
                    folder_supervised
                  </span>
                </div>
                <div>
                  <h2 className="font-headline-md text-headline-md font-semibold text-on-surface capitalize">
                    Workspaces
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                    Connected to Synapse Multi-Agent Orchestration Engine.
                  </p>
                </div>
                <div className="p-space-sm bg-surface-container-low rounded-lg text-left text-body-sm font-code-sm text-on-surface-variant space-y-1">
                  <div className="flex items-center gap-1.5 text-primary font-semibold">
                    <span className="w-2 h-2 rounded-full bg-tertiary-fixed"></span>
                    <span>Active Agent Nodes: 3</span>
                  </div>
                  <p>MCP Ingress: Live (GitHub, PostgreSQL)</p>
                  <p>Data Residency: India (Mumbai Central) IN-South</p>
                </div>
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => setActiveView('chat')}
                    className="px-4 py-2 rounded-xl glass-icon-btn-active text-white font-label-md shadow-sm transition-all"
                  >
                    Back to Chats
                  </button>
                </div>
              </div>
            </div>
          )}
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
