import React, { useState } from 'react';
import NavigationRail from './components/NavigationRail';
import AccidentDetectionChat from './components/AccidentDetectionChat';
import CallsWorkspace from './components/CallsWorkspace';
import SettingsWorkspace from './components/SettingsWorkspace';
import TasksWorkspace from './components/TasksWorkspace';
import StatusObservabilityWorkspace from './components/StatusObservabilityWorkspace';
import FilesWorkspace from './components/FilesWorkspace';

export default function App() {
  const [activeView, setActiveView] = useState('chat'); // 'chat' | 'calls' | 'settings' | 'status' | 'workspaces' | 'tasks' | 'files' | 'integrations'

  return (
    <div className="flex h-screen w-full max-w-full overflow-hidden bg-surface text-on-surface">
      {/* 1. Global Navigation Rail (Fixed 68px) */}
      <NavigationRail activeView={activeView} setActiveView={setActiveView} />

      {/* 2. Main Content Dynamic Views */}
      {activeView === 'chat' && (
        <AccidentDetectionChat onNavigateCalls={() => setActiveView('calls')} />
      )}

      {activeView === 'calls' && (
        <CallsWorkspace />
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

      {/* Additional Fallback Views */}
      {['workspaces', 'integrations'].includes(activeView) && (
        <div className="flex-1 h-full pl-[68px] flex flex-col items-center justify-center p-space-lg text-center bg-surface">
          <div className="p-space-lg max-w-md w-full bg-surface-container-lowest rounded-2xl border border-surface-container-high shadow-sm space-y-space-md">
            <div className="w-14 h-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center mx-auto shadow-sm">
              <span className="material-symbols-outlined text-[32px]">
                {activeView === 'status' && 'track_changes'}
                {activeView === 'workspaces' && 'folder_supervised'}
                {activeView === 'tasks' && 'task_alt'}
                {activeView === 'files' && 'source'}
                {activeView === 'integrations' && 'extension'}
              </span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md font-semibold text-on-surface capitalize">
                {activeView} Workspace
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
                className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md shadow-sm hover:bg-primary-container transition-colors"
              >
                Back to Accident Detection Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
