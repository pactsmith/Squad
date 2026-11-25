# SquadChat · Synapse Team Workspace

> **Developer & Architecture Guide**  
> Accurate documentation for engineers working on the SquadChat (Synapse) frontend.

---

## 📌 Executive Summary

**SquadChat (Synapse)** is a React + Vite team collaboration and WhatsApp-style messaging frontend backed by **Supabase** (Authentication, PostgreSQL 17, Realtime WebSockets, and Storage), built with the **Anthropic Ivory Light** design language (`#FAF9F5`).

### Current Implementation Status
- **Implemented & Connected (Supabase):**
  - Email/password sign-up and sign-in (`supabase.auth.signUp`, `supabase.auth.signInWithPassword`), session tracking, and sign-out (`authStore.js`, `AuthScreen.jsx`).
  - User profile & preference editing with Supabase Storage avatar uploads (`SettingsWorkspace.jsx`, `apiService.js`).
  - 1-on-1 direct chats (`StartDirectChatModal.jsx`), group squads (`CreateSquadModal.jsx`), archived/pinned/muted/unread chat state, WhatsApp-style message actions (reply, forward, copy, pin, star, single-reaction-per-user, delete for me vs. everyone, delivery/read receipts in `MessageInfoModal.jsx`), and real-time Supabase sync (`syncManager.js`).
  - Local offline pending message queue (`synapse_offline_sync_queue_v1` in `syncManager.js`) and one-time legacy browser cache cleanup (`storageCleanup.js`, guarded by `synapse_cleanup_v1_done`).
- **UI Shells / Not Connected Yet:**
  - **AI Agents & Ask AI (`AskAiModal.jsx`, `ManageAgentPoolModal.jsx`, `RightContextualPanel.jsx`):** Agent definitions in `agentRegistry.js` (`ALL_AGENTS`) are display-only templates with no live AI orchestration or MCP execution backend wired yet.
  - **Tasks & Approvals (`TasksWorkspace.jsx`):** Empty state shell (`Not Connected Yet`; no backend tasks service yet).
  - **Git Repositories & Workspaces (`FilesWorkspace.jsx`, `workspaces` view):** Empty state shell (`Not Connected Yet`; no Git/MCP backend yet).
  - **Voice & Video Calling (`CallsWorkspace.jsx`, `GroupVideoCallStage.jsx`):** Real team Contacts directory via Supabase `profiles`, while WebRTC audio/video calling and call intelligence are not connected yet.
  - **Agent Status & Observability (`StatusObservabilityWorkspace.jsx`) and Integrations (`integrations` view):** Empty state shells (`Not Connected Yet`).
  - **Security Note:** Transport uses HTTPS/TLS to Supabase; client-side End-to-End Encryption (E2EE) key exchange is not implemented yet.

---

## 🧠 Architectural Overview

SquadChat is a single-page application powered by **React 18**, **Vite 6**, and **Tailwind CSS**, communicating directly with **Supabase** via environment-configured credentials (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`).

```mermaid
graph TD
    UI["React 18 SPA (Vite + Tailwind CSS)"] --> AuthStore["authStore.js (Supabase Auth & Profile)"]
    UI --> ChatStore["chatStore.js (In-Memory Pub/Sub State)"]
    UI --> SyncMgr["syncManager.js (Realtime + Offline Queue)"]
    AuthStore --> SupaClient["supabaseClient.js (@supabase/supabase-js)"]
    ChatStore --> ApiService["apiService.js (DB & Storage Gateway)"]
    SyncMgr --> SupaRealtime["Supabase Realtime (WebSockets)"]
    ApiService --> SupaDB["Supabase PostgreSQL (VITE_SUPABASE_URL)"]
    ApiService --> SupaStorage["Supabase Storage (avatars bucket)"]
```

### Core Architecture Highlights:
- **Supabase Authentication (`authStore.js`)**: Uses `supabase.auth.signInWithPassword()`, `signUp()`, `getSession()`, `onAuthStateChange()`, and `signOut()`, synced with the `profiles` table. Fails safely with a configuration screen if `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` are missing.
- **Database & REST Gateway (`apiService.js`, `supabaseClient.js`)**: Queries `profiles`, `squads`, `squad_members`, and `messages` tables along with `avatars` Storage.
- **Realtime & Offline Queue (`syncManager.js`)**: Subscribes to Supabase Realtime changes and maintains `synapse_offline_sync_queue_v1` in `localStorage` so queued offline messages flush when connectivity returns. Chat history itself is kept in memory and fetched from Supabase (not cached in `localStorage`).
- **One-Time Cache Cleanup (`storageCleanup.js`)**: Runs once on startup (guarded by `synapse_cleanup_v1_done`) to remove legacy demo `localStorage` keys (`synapse_auth_session_`, `synapse_tasks`, `synapse_connected_repos`, `synapse_squad_chats_`) while preserving `synapse_offline_sync_queue_v1`, `sb-*` auth keys, and UI preferences (`theme`, `fontScale`, `sidebarWidth`).

---

## ✨ Implemented Features vs. Unconnected Modules

### 1. Messaging & Squad Collaboration (`AccidentDetectionChat.jsx`)
- **Context Menu (`MessageContextMenu.jsx`)**:
  - **Message Info (`MessageInfoModal.jsx`)**: Displays delivery and read receipts with localized timestamps (`timeUtils.js`).
  - **Reply & Copy**: Quotes the selected message or copies text to clipboard.
  - **Forward (`ForwardMessageModal.jsx`)**: Forwards messages to other squads or direct chats.
  - **Pin / Unpin & Star / Unstar**: Bookmarks messages via Supabase updates.
  - **Delete (`DeleteMessageModal.jsx`)**: Supports **Delete for me** (`deleted_for`) and **Delete for everyone** (sender / squad admins).
  - **Ask AI (`AskAiModal.jsx`)**: Currently displays an honest *"AI agents are not connected yet"* notice.
- **Direct Chats & Squads (`StartDirectChatModal.jsx`, `CreateSquadModal.jsx`, `SquadGovernanceModal.jsx`)**:
  - Create 1-on-1 direct chats or multi-member squads persisted in Supabase, manage squad governance/roles, and archive/pin/mute/clear chats (`ChatContextMenu.jsx`).

### 2. Secondary Workspaces (UI Shells Pending Backend Services)
- **Tasks & Approvals (`TasksWorkspace.jsx`)**: Displays a *"No tasks yet — Tasks & Approvals backend is not connected yet"* empty state.
- **Git Repositories & Workspaces (`FilesWorkspace.jsx`)**: Displays a *"No Git repositories connected yet"* empty state.
- **Calls (`CallsWorkspace.jsx` & `GroupVideoCallStage.jsx`)**: Loads real registered teammates from Supabase `profiles` (supporting jumping straight into a text chat), while displaying *"Voice & Video Calling Not Connected Yet"* for WebRTC features.
- **Status & Observability (`StatusObservabilityWorkspace.jsx`)**: Displays *"No Live Agent Telemetry Yet"* until an observability backend is connected.
- **Settings (`SettingsWorkspace.jsx`)**: Real Supabase profile editing, avatar upload, and synced appearance preferences; MCP gateways, AI runtime controls, passkeys, and multi-device QR linking are clearly labeled as *"not connected yet"*.

---

## 📁 Codebase Directory Structure

```text
SquadChat/
├── .env.example                                  # Required VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY template
├── cleanup_proposed.sql                          # Proposed Supabase SQL cleanup queries (review before running)
├── index.html                                    # HTML entry point loading Google Material Symbols font
├── package.json                                  # Project manifest and Vite scripts
├── tailwind.config.js                            # Tailwind CSS configuration
├── vite.config.js                                # Vite build and dev server configuration
├── synapse_ui_theme_specification.md             # Design tokens and visual theme specification
├── public/
│   └── logo.svg                                  # Synapse SVG logo & favicon
└── src/
    ├── App.jsx                                   # Root container, auth/config gates, lazy workspace routing
    ├── index.css                                 # Tailwind directives, canvas styles, and scrollbars
    ├── main.jsx                                  # Startup cache cleanup & React 18 mount point
    ├── components/
    │   ├── AccidentDetectionChat.jsx             # Core conversation view, message stream, composer
    │   ├── AskAiModal.jsx                        # Modal notice for unconnected AI agents
    │   ├── AuthScreen.jsx                        # Supabase Auth screen (sign-in & sign-up)
    │   ├── CallsWorkspace.jsx                    # Contacts directory (Supabase) & unconnected calling hub
    │   ├── ChatContextMenu.jsx                   # Chat list actions (archive, pin, mute, clear, leave)
    │   ├── ConfirmModal.jsx                      # Accessible confirmation modal
    │   ├── ConnectMcpPlatformModal.jsx           # Modal indicating MCP platform integration is not connected
    │   ├── CreateSquadModal.jsx                  # Create squad form synced to Supabase
    │   ├── DeleteMessageModal.jsx                # Delete for me vs. Delete for everyone dialog
    │   ├── ErrorBoundary.jsx                     # React Error Boundary
    │   ├── FilesWorkspace.jsx                    # Git repositories empty state ("not connected yet")
    │   ├── ForwardMessageModal.jsx               # Message forwarding modal
    │   ├── GroupVideoCallStage.jsx               # WebRTC placeholder notice ("not connected yet")
    │   ├── ManageAgentPoolModal.jsx              # Display-only agent template selector UI
    │   ├── MessageContextMenu.jsx                # Message right-click context menu
    │   ├── MessageInfoModal.jsx                  # Delivered/read receipt details modal
    │   ├── NavigationRail.jsx                    # Fixed 68px navigation rail & unread badge
    │   ├── RightContextualPanel.jsx              # Squad details drawer & agent templates display
    │   ├── SettingsWorkspace.jsx                 # Supabase profile/avatar/preferences & honest unimplemented states
    │   ├── SquadGovernanceModal.jsx              # Squad governance & role controls
    │   ├── StartDirectChatModal.jsx              # Start 1-on-1 direct chat via Supabase profiles search
    │   ├── StatusObservabilityWorkspace.jsx      # Observability empty state ("not connected yet")
    │   └── TasksWorkspace.jsx                    # Tasks & approvals empty state ("not connected yet")
    └── data/
        ├── agentRegistry.js                      # Display-only agent template metadata (ALL_AGENTS)
        ├── apiService.js                         # Supabase REST, Storage, and messaging gateway
        ├── authStore.js                          # Supabase Auth store and session listener
        ├── chatStore.js                          # Central in-memory pub/sub state manager
        ├── storageCleanup.js                     # One-time legacy localStorage cleanup
        ├── supabaseClient.js                     # Env-validated Supabase client initialization
        ├── syncManager.js                        # Supabase Realtime engine & offline pending queue
        └── timeUtils.js                          # Localized timestamp helpers
```

---

## ⚙️ Development & Build

### 1. Environment Setup
Copy `.env.example` to `.env` and fill in your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

If either variable is missing, the application displays a **Configuration Required** screen instead of connecting with hardcoded credentials.

### 2. Commands

```bash
# Install dependencies
npm install

# Start local development server (Vite on port 3000)
npm run dev

# Run production build
npm run build

# Preview production build locally
npm run preview
```

---

## 🎨 Design System & Notes
- Complete UI palette, typography, and component tokens live in [synapse_ui_theme_specification.md](./synapse_ui_theme_specification.md).
- Native browser popups (`window.alert()`, `window.confirm()`) are replaced with in-app modals (`ConfirmModal.jsx`, `DeleteMessageModal.jsx`, `MessageInfoModal.jsx`).
- Use `Material Symbols Outlined` via `<span className="material-symbols-outlined">...</span>`.
