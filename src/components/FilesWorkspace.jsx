import React, { useState } from 'react';

export default function FilesWorkspace() {
  const [selectedRepo, setSelectedRepo] = useState('squad-workspace');
  const [activeFile, setActiveFile] = useState('src/components/AccidentDetectionChat.jsx');
  const [activeMode, setActiveMode] = useState('code'); // 'code' | 'diff'
  const [searchFilter, setSearchFilter] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const [isDragging, setIsDragging] = useState(false);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2500);
  };

  // Drag handler for resizable file tree sidebar
  React.useEffect(() => {
    if (!isDragging) return;
    const handleMouseMove = (e) => {
      const newWidth = Math.min(Math.max(e.clientX - 68, 220), 450);
      setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => setIsDragging(false);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const fileTree = [
    {
      folder: 'src/components',
      files: [
        { name: 'AccidentDetectionChat.jsx', path: 'src/components/AccidentDetectionChat.jsx', size: '70.8 KB', updatedBy: 'Tech Lead Agent', icon: 'javascript' },
        { name: 'GroupVideoCallStage.jsx', path: 'src/components/GroupVideoCallStage.jsx', size: '50.4 KB', updatedBy: 'Tech Lead Agent', icon: 'javascript' },
        { name: 'RightContextualPanel.jsx', path: 'src/components/RightContextualPanel.jsx', size: '32.5 KB', updatedBy: 'Tech Lead Agent', icon: 'javascript' },
        { name: 'SettingsWorkspace.jsx', path: 'src/components/SettingsWorkspace.jsx', size: '59.3 KB', updatedBy: 'Engineer', icon: 'javascript' },
        { name: 'TasksWorkspace.jsx', path: 'src/components/TasksWorkspace.jsx', size: '18.2 KB', updatedBy: 'Tech Lead Agent', icon: 'javascript' }
      ]
    },
    {
      folder: 'src/data',
      files: [
        { name: 'agentRegistry.js', path: 'src/data/agentRegistry.js', size: '12.4 KB', updatedBy: 'System Sentinel', icon: 'data_object' },
        { name: 'chatStore.js', path: 'src/data/chatStore.js', size: '24.1 KB', updatedBy: 'Engineer', icon: 'data_object' }
      ]
    },
    {
      folder: 'models & schemas',
      files: [
        { name: 'telemetry_schema.sql', path: 'models/telemetry_schema.sql', size: '6.4 KB', updatedBy: 'Data Architect Agent', icon: 'database' },
        { name: 'anomaly_detector.py', path: 'models/anomaly_detector.py', size: '15.8 KB', updatedBy: 'QA Verification Node', icon: 'code' }
      ]
    }
  ];

  const fileContents = {
    'src/components/AccidentDetectionChat.jsx': `// AccidentDetectionChat.jsx - Synapse Multi-Agent Interface
import React, { useState, useEffect, useRef } from 'react';
import { useChatStore } from '../data/chatStore';
import GroupVideoCallStage from './GroupVideoCallStage';
import RightContextualPanel from './RightContextualPanel';

export default function AccidentDetectionChat() {
  const store = useChatStore();
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(300);
  // Real-time multi-agent message listener and stream consensus
  return (
    <div className="flex h-screen w-full bg-surface">
      <div className="chat-doodle-bg" aria-hidden="true" />
      {/* Resizable Sidebar & AI Deliberation Column */}
    </div>
  );
}`,
    'models/telemetry_schema.sql': `-- Telemetry TimescaleDB Schema Partitioning
-- Generated autonomously by Data Architect Agent
CREATE TABLE IF NOT EXISTS accident_detection_events (
    time TIMESTAMPTZ NOT NULL,
    vehicle_id VARCHAR(64) NOT NULL,
    sensor_speed_kmh NUMERIC(5,2),
    g_force_impact NUMERIC(4,2),
    confidence_score NUMERIC(3,2),
    verified_by_sentinel BOOLEAN DEFAULT TRUE
);

SELECT create_hypertable('accident_detection_events', 'time',
    chunk_time_interval => INTERVAL '1 day',
    if_not_exists => TRUE
);`,
    'models/anomaly_detector.py': `# Anomaly Detection Regression Engine
import numpy as np

def detect_impact_spike(accelerometer_stream, threshold=4.5):
    """
    Computes rapid G-force delta spikes in 50ms sliding telemetry windows.
    Verified by QA Verification Node (Spec #14).
    """
    delta = np.diff(accelerometer_stream)
    return np.any(np.abs(delta) > threshold)`
  };

  const fileDiffs = {
    'src/components/AccidentDetectionChat.jsx': `diff --git a/src/components/AccidentDetectionChat.jsx b/src/components/AccidentDetectionChat.jsx
index 4080eed..3850909 100644
--- a/src/components/AccidentDetectionChat.jsx
+++ b/src/components/AccidentDetectionChat.jsx
@@ -370,6 +370,16 @@
-      <aside className="w-[280px] bg-surface-container-lowest">
+      {/* 1. CHATS SIDEBAR (RESIZABLE) */}
+      <aside
+        style={{ width: \`\${leftSidebarWidth}px\` }}
+        className="relative flex-shrink-0 bg-surface-container-lowest"
+      >
+        <div
+          onMouseDown={handleLeftResizeStart}
+          className="absolute top-0 -right-1 w-2.5 h-full cursor-col-resize hover:bg-primary/20"
+        />`,
    'models/telemetry_schema.sql': `diff --git a/models/telemetry_schema.sql b/models/telemetry_schema.sql
--- a/models/telemetry_schema.sql
+++ b/models/telemetry_schema.sql
@@ -1,4 +1,7 @@
+-- Autonomous Schema Migration by Data Architect Agent
+SELECT create_hypertable('accident_detection_events', 'time',
+    chunk_time_interval => INTERVAL '1 day'
+);`
  };

  const currentContent = fileContents[activeFile] || `// ${activeFile}\n// Source file synchronized with Synapse Workspace\nexport default {};`;
  const currentDiff = fileDiffs[activeFile] || fileDiffs['src/components/AccidentDetectionChat.jsx'];

  const copyToClipboard = () => {
    navigator.clipboard?.writeText(currentContent);
    triggerToast('Code copied to clipboard!');
  };

  return (
    <div className="flex h-screen w-full bg-surface pl-[68px] overflow-hidden">
      {/* 1. RESIZABLE FILE TREE SIDEBAR */}
      <aside
        style={{ width: `${sidebarWidth}px` }}
        className="relative flex-shrink-0 bg-surface-container-lowest border-r border-surface-container-high/60 h-full flex flex-col z-20 shadow-[0_1px_3px_rgba(0,0,0,0.03)] select-none"
      >
        {/* Resize Handle (Right Border) */}
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          className="absolute top-0 -right-1 w-2.5 h-full cursor-col-resize hover:bg-primary/20 active:bg-primary/40 transition-colors z-40 group flex items-center justify-center"
          title="Drag to resize file tree"
        >
          <div className={`w-0.5 h-10 rounded-full transition-colors ${isDragging ? 'bg-primary' : 'bg-outline/20 group-hover:bg-primary/80'}`} />
        </div>

        {/* Sidebar Header: Repo Switcher */}
        <div className="p-space-md pb-space-xs border-b border-surface-container-low space-y-space-xs">
          <div className="flex items-center justify-between">
            <span className="font-headline-md text-label-md text-on-surface font-semibold">Repositories</span>
            <span className="px-1.5 py-0.2 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant font-bold">git:main</span>
          </div>
          <select
            value={selectedRepo}
            onChange={(e) => setSelectedRepo(e.target.value)}
            className="w-full p-2 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm text-xs focus:outline-none"
          >
            <option value="squad-workspace">📦 Squad-Core (Active)</option>
            <option value="telemetry-engine">⚡ Telemetry-Pipeline</option>
            <option value="accident-detection-vision">👁️ Vision-Detection-Model</option>
          </select>

          {/* Search files */}
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl glass-icon-btn focus-within:border-primary/30">
            <span className="material-symbols-outlined text-on-surface-variant text-[16px]">search</span>
            <input
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter repository files..."
              className="w-full bg-transparent border-0 font-body-sm text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
          </div>
        </div>

        {/* File Tree List */}
        <div className="flex-1 overflow-y-auto p-space-xs space-y-space-sm font-code-sm text-[12px]">
          {fileTree.map((group) => {
            const matchedFiles = group.files.filter(f => f.name.toLowerCase().includes(searchFilter.toLowerCase()));
            if (matchedFiles.length === 0) return null;

            return (
              <div key={group.folder} className="space-y-1">
                <div className="px-2 py-1 flex items-center gap-1.5 text-on-surface-variant text-[11px] font-semibold uppercase tracking-wider">
                  <div className="w-5 h-5 rounded-md glass-icon-badge flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-[13px]">folder_open</span>
                  </div>
                  <span className="truncate">{group.folder}</span>
                </div>

                <div className="space-y-0.5">
                  {matchedFiles.map((file) => {
                    const isSelected = activeFile === file.path;
                    return (
                      <div
                        key={file.path}
                        onClick={() => setActiveFile(file.path)}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-primary/10 text-primary font-semibold border-l-2 border-primary'
                            : 'text-on-surface hover:bg-surface-container-low'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-5 h-5 rounded-md glass-icon-badge flex items-center justify-center text-on-surface-variant">
                            <span className="material-symbols-outlined text-[13px]">{file.icon}</span>
                          </div>
                          <span className="truncate text-xs">{file.name}</span>
                        </div>
                        <span className="font-code-sm text-[10px] text-on-surface-variant/70">{file.size}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* 2. MAIN CODE & DIFF VIEWER PANE */}
      <main className="flex-1 h-full flex flex-col bg-surface overflow-hidden min-w-0">
        {/* Top File Bar & Mode Switcher */}
        <div className="flex-shrink-0 bg-surface-container-lowest px-4 sm:px-space-md py-space-xs border-b border-surface-container-high/60 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl glass-icon-badge flex items-center justify-center text-primary shadow-xs">
              <span className="material-symbols-outlined text-[20px]">description</span>
            </div>
            <div>
              <span className="font-code-sm text-xs text-on-surface font-semibold truncate block">{activeFile}</span>
              <span className="font-code-sm text-[10px] text-on-surface-variant">Last modified by AI Autonomous Fleet</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {showToast && (
              <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-code-sm text-[11px] font-bold">
                {toastMessage}
              </span>
            )}

            {/* Mode Switcher */}
            <div className="inline-flex p-1 bg-surface-container rounded-xl gap-1">
              <button
                onClick={() => setActiveMode('code')}
                className={`px-3 py-1 rounded-lg text-label-sm font-label-sm transition-all flex items-center gap-1.5 ${
                  activeMode === 'code' ? 'glass-icon-btn-active font-semibold shadow-xs' : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">code</span>
                <span>Code View</span>
              </button>
              <button
                onClick={() => setActiveMode('diff')}
                className={`px-3 py-1 rounded-lg text-label-sm font-label-sm transition-all flex items-center gap-1.5 ${
                  activeMode === 'diff' ? 'glass-icon-btn-active font-semibold shadow-xs' : 'glass-icon-btn text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">difference</span>
                <span>Agent Git Diff</span>
              </button>
            </div>

            <button
              onClick={copyToClipboard}
              className="w-8 h-8 rounded-xl glass-icon-btn flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-all"
              title="Copy code"
            >
              <span className="material-symbols-outlined text-[18px]">content_copy</span>
            </button>
          </div>
        </div>

        {/* Code Content or Diff Content */}
        <div className="flex-1 overflow-y-auto p-space-md font-code-sm text-[13px] bg-surface-container-lowest">
          {activeMode === 'code' ? (
            <div className="rounded-xl border border-surface-container-high/60 overflow-hidden bg-surface-container-lowest">
              <div className="p-3 bg-surface-container-low/40 border-b border-surface-container-low flex items-center justify-between font-code-sm text-[11px] text-on-surface-variant">
                <span>UTF-8 · JavaScript / SQL</span>
                <span>{currentContent.split('\n').length} lines</span>
              </div>
              <pre className="p-4 overflow-x-auto text-on-surface leading-relaxed">
                {currentContent.split('\n').map((line, idx) => (
                  <div key={idx} className="table-row">
                    <span className="table-cell pr-4 text-right select-none text-on-surface-variant/40 text-[11px]">{idx + 1}</span>
                    <span className="table-cell">{line}</span>
                  </div>
                ))}
              </pre>
            </div>
          ) : (
            <div className="rounded-xl border border-surface-container-high/60 overflow-hidden bg-surface-container-lowest">
              <div className="p-3 bg-secondary/5 border-b border-secondary/20 flex items-center justify-between font-code-sm text-[11px] text-secondary font-semibold">
                <span>Agent PR #842 Code Review Diff</span>
                <span>Comparing with main branch</span>
              </div>
              <pre className="p-4 overflow-x-auto font-code-sm text-[12px] leading-relaxed">
                {currentDiff.split('\n').map((line, idx) => {
                  const isAdd = line.startsWith('+');
                  const isDel = line.startsWith('-');
                  return (
                    <div
                      key={idx}
                      className={`${
                        isAdd ? 'bg-emerald-500/10 text-emerald-700' : isDel ? 'bg-rose-500/10 text-rose-700' : 'text-on-surface'
                      } px-1 rounded`}
                    >
                      {line}
                    </div>
                  );
                })}
              </pre>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
