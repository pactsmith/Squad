import { useState, useEffect } from 'react';

export default function FilesWorkspace() {
  const [selectedRepo, setSelectedRepo] = useState('squad'); // 'squad' | 'squad-backend'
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
  useEffect(() => {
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

  // Real workspace repositories and files
  const reposData = {
    'squad': {
      name: 'Squad (Frontend · React & Vite)',
      branch: 'git:feature/auth-login-rbac',
      tree: [
        {
          folder: 'src/components',
          files: [
            { name: 'AccidentDetectionChat.jsx', path: 'src/components/AccidentDetectionChat.jsx', size: '101.5 KB', icon: 'javascript' },
            { name: 'AuthScreen.jsx', path: 'src/components/AuthScreen.jsx', size: '22.1 KB', icon: 'javascript' },
            { name: 'RightContextualPanel.jsx', path: 'src/components/RightContextualPanel.jsx', size: '41.5 KB', icon: 'javascript' },
            { name: 'CallsWorkspace.jsx', path: 'src/components/CallsWorkspace.jsx', size: '38.1 KB', icon: 'javascript' },
            { name: 'TasksWorkspace.jsx', path: 'src/components/TasksWorkspace.jsx', size: '26.5 KB', icon: 'javascript' },
            { name: 'StatusObservabilityWorkspace.jsx', path: 'src/components/StatusObservabilityWorkspace.jsx', size: '16.3 KB', icon: 'javascript' }
          ]
        },
        {
          folder: 'src/data',
          files: [
            { name: 'apiService.js', path: 'src/data/apiService.js', size: '19.8 KB', icon: 'data_object' },
            { name: 'authStore.js', path: 'src/data/authStore.js', size: '14.2 KB', icon: 'data_object' },
            { name: 'chatStore.js', path: 'src/data/chatStore.js', size: '36.4 KB', icon: 'data_object' },
            { name: 'supabaseClient.js', path: 'src/data/supabaseClient.js', size: '2.4 KB', icon: 'data_object' },
            { name: 'agentRegistry.js', path: 'src/data/agentRegistry.js', size: '12.4 KB', icon: 'data_object' }
          ]
        },
        {
          folder: 'configuration',
          files: [
            { name: 'tailwind.config.js', path: 'tailwind.config.js', size: '4.8 KB', icon: 'tune' },
            { name: 'package.json', path: 'package.json', size: '1.2 KB', icon: 'description' }
          ]
        }
      ]
    },
    'squad-backend': {
      name: 'Squad-Backend (FastAPI & PostgreSQL)',
      branch: 'git:feature/auth-and-rbac',
      tree: [
        {
          folder: 'migrations',
          files: [
            { name: '001_squad_schema.sql', path: 'migrations/001_squad_schema.sql', size: '5.2 KB', icon: 'database' },
            { name: '002_rls_security_policies.sql', path: 'migrations/002_rls_security_policies.sql', size: '3.8 KB', icon: 'database' },
            { name: '003_add_username_to_profiles.sql', path: 'migrations/003_add_username_to_profiles.sql', size: '1.9 KB', icon: 'database' }
          ]
        },
        {
          folder: 'routers & server',
          files: [
            { name: 'main.py', path: 'main.py', size: '4.5 KB', icon: 'code' },
            { name: 'database.py', path: 'database.py', size: '2.1 KB', icon: 'code' },
            { name: 'requirements.txt', path: 'requirements.txt', size: '0.8 KB', icon: 'description' }
          ]
        }
      ]
    }
  };

  const fileContents = {
    'src/components/AccidentDetectionChat.jsx': `// AccidentDetectionChat.jsx - Production Multi-Agent Interface
import React, { useState, useEffect, useRef } from 'react';
import { useChatStore } from '../data/chatStore';
import { authStore } from '../data/authStore';
import { apiService } from '../data/apiService';

export default function AccidentDetectionChat() {
  const store = useChatStore();
  const currentUser = authStore.getCurrentUser() || store.getActiveUser();
  const chatsMap = store.getChats(currentUser?.id);

  // Real-time message streaming from Supabase
  useEffect(() => {
    if (!selectedChat) return;
    apiService.messages.getMessages(selectedChat, currentUser.id).then(({ data }) => {
      if (data) store.setSquadMessages(selectedChat, data);
    });
  }, [selectedChat, currentUser.id]);

  return (
    <div className="flex h-screen w-full bg-surface">
      {/* Resizable Sidebar, Live Conversation Column & AI Details Panel */}
    </div>
  );
}`,
    'src/data/apiService.js': `// apiService.js - Centralized Supabase Integration Layer
import { supabase } from './supabaseClient';

export const apiService = {
  auth: {
    async getProfileByUsernameOrEmail(identifier) {
      const clean = (identifier || '').trim().toLowerCase().replace(/^@/, '');
      return await supabase.from('profiles').select('*').or(\`username.ilike.\${clean},email.ilike.\${clean}\`).single();
    },
    async searchProfiles(query = '') {
      return await supabase.from('profiles').select('id, full_name, username, role_title, avatar_initials, is_online');
    }
  },
  squads: {
    async getUserSquads(userId) {
      return await supabase.from('squad_members').select('squad_id, role, squads(*)').eq('user_id', userId);
    },
    async addMemberByUsername(squadId, usernameOrEmail, role = 'member') {
      const { data: profile } = await apiService.auth.getProfileByUsernameOrEmail(usernameOrEmail);
      return await supabase.from('squad_members').upsert({ squad_id: squadId, user_id: profile.id, role });
    }
  }
};`,
    'migrations/003_add_username_to_profiles.sql': `-- Migration: Add unique username to profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS username TEXT;

-- Enforce UNIQUE constraint
ALTER TABLE profiles 
ADD CONSTRAINT profiles_username_unique UNIQUE (username);

-- Create fast lookup index
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles (LOWER(username));`
  };

  const fileDiffs = {
    'src/components/AccidentDetectionChat.jsx': `diff --git a/src/components/AccidentDetectionChat.jsx b/src/components/AccidentDetectionChat.jsx
index 4080eed..3850909 100644
--- a/src/components/AccidentDetectionChat.jsx
+++ b/src/components/AccidentDetectionChat.jsx
@@ -1770,12 +1770,18 @@
+ {/* MODAL: ADD MEMBER TO GROUP BY @USERNAME */}
+ {addMemberModal && currentChat?.type === 'group' && (
+   <form onSubmit={handleAddMemberSubmit}>
+     <input 
+       placeholder="@username or email..."
+       value={memberSearchQuery}
+       onChange={(e) => handleSearchUser(e.target.value)}
+     />`,
    'migrations/003_add_username_to_profiles.sql': `diff --git a/migrations/003_add_username_to_profiles.sql b/migrations/003_add_username_to_profiles.sql
new file mode 100644
--- /dev/null
+++ b/migrations/003_add_username_to_profiles.sql
@@ -0,0 +1,8 @@
++ALTER TABLE profiles ADD COLUMN IF NOT EXISTS username TEXT;
++ALTER TABLE profiles ADD CONSTRAINT profiles_username_unique UNIQUE (username);
++CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles (LOWER(username));`
  };

  const currentRepoData = reposData[selectedRepo] || reposData['squad'];
  const currentContent = fileContents[activeFile] || `// ${activeFile}\n// Source file in ${currentRepoData.name}\nexport default {};`;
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
            <span className="px-1.5 py-0.2 rounded bg-surface-container font-code-sm text-[10px] text-on-surface-variant font-bold">
              {currentRepoData.branch}
            </span>
          </div>
          <select
            value={selectedRepo}
            onChange={(e) => {
              const newRepo = e.target.value;
              setSelectedRepo(newRepo);
              const firstFile = reposData[newRepo]?.tree[0]?.files[0]?.path;
              if (firstFile) setActiveFile(firstFile);
            }}
            className="w-full p-2 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface font-body-sm text-xs focus:outline-none"
          >
            <option value="squad">📦 Squad (Frontend · React & Vite)</option>
            <option value="squad-backend">⚙️ Squad-Backend (FastAPI & PostgreSQL)</option>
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
          {currentRepoData.tree.map((group) => {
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

                <div className="space-y-0.5 pl-1">
                  {matchedFiles.map((f) => {
                    const isSelected = activeFile === f.path;
                    return (
                      <div
                        key={f.path}
                        onClick={() => setActiveFile(f.path)}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-primary-container text-on-primary-container font-medium shadow-2xs'
                            : 'hover:bg-surface-container-low text-on-surface'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="material-symbols-outlined text-[16px] flex-shrink-0 text-primary">
                            {f.icon || 'description'}
                          </span>
                          <span className="truncate">{f.name}</span>
                        </div>
                        <span className="text-[10px] text-on-surface-variant/70 flex-shrink-0">
                          {f.size}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* 2. MAIN CODE & DIFF VIEWER STAGE */}
      <main className="flex-1 flex flex-col h-full min-w-0 bg-surface">
        {/* Editor Toolbar Header */}
        <header className="flex-shrink-0 bg-surface-container-lowest px-4 py-2 border-b border-surface-container-high/60 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-primary text-[20px]">code</span>
            <span className="font-code-sm text-body-sm font-semibold text-on-surface truncate">
              {activeFile}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* View Mode Switcher */}
            <div className="inline-flex p-0.5 bg-surface-container rounded-lg">
              <button
                onClick={() => setActiveMode('code')}
                className={`px-2.5 py-1 rounded text-label-sm font-label-sm transition-all ${
                  activeMode === 'code' ? 'bg-surface text-on-surface font-semibold shadow-2xs' : 'text-on-surface-variant'
                }`}
              >
                Code
              </button>
              <button
                onClick={() => setActiveMode('diff')}
                className={`px-2.5 py-1 rounded text-label-sm font-label-sm transition-all ${
                  activeMode === 'diff' ? 'bg-surface text-on-surface font-semibold shadow-2xs' : 'text-on-surface-variant'
                }`}
              >
                Git Diff
              </button>
            </div>

            <button
              onClick={copyToClipboard}
              className="p-1.5 rounded-lg glass-icon-btn text-on-surface-variant hover:text-on-surface"
              title="Copy code to clipboard"
            >
              <span className="material-symbols-outlined text-[18px]">content_copy</span>
            </button>
          </div>
        </header>

        {/* Code Content Canvas */}
        <div className="flex-1 overflow-auto p-4 bg-[#1e1e1e] text-[#d4d4d4] font-code-sm text-[12px] leading-relaxed select-text">
          <pre className="m-0 font-code-sm whitespace-pre">
            {activeMode === 'code' ? currentContent : currentDiff}
          </pre>
        </div>

        {/* Footer Status Bar */}
        <footer className="flex-shrink-0 bg-surface-container-lowest px-4 py-1.5 border-t border-surface-container-low flex items-center justify-between text-body-sm font-code-sm text-[11px] text-on-surface-variant">
          <div className="flex items-center gap-3">
            <span>Branch: <strong>{currentRepoData.branch.replace('git:', '')}</strong></span>
            <span>Encoding: UTF-8</span>
          </div>
          {showToast && (
            <span className="text-primary font-semibold flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">check</span>
              {toastMessage}
            </span>
          )}
        </footer>
      </main>
    </div>
  );
}
