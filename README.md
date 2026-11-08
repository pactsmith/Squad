# SquadChat · Synapse AI Orchestration Workspace

> **Developer & Architecture Guide**  
> Comprehensive documentation for human engineers and AI coding assistants collaborating on the Squad application.

---

## 📌 Executive Summary

**SquadChat (Synapse)** is an enterprise-grade human-agent collaboration and real-time team orchestration workspace inspired by Google's Stitch design system and built upon the **Anthropic Ivory Light** design language (`#FAF9F5`).

The application enables engineering squads to collaborate seamlessly with autonomous AI agents across persistent group squads and 1-on-1 direct conversations. It features a complete **WhatsApp-grade messaging experience**, real-time multi-agent routing, human-in-the-loop task approval gates, and deep **Supabase** backend integration (Authentication, PostgreSQL Database, Realtime WebSockets, and Object Storage).

---

## 🧠 Architectural Overview: Full-Stack Integration

SquadChat is a modern full-stack web application powered by **React 18**, **Vite**, **Tailwind CSS**, and backed by **Supabase Cloud Infrastructure**.

```mermaid
graph TD
    UI["React 18 SPA (Vite + Tailwind CSS)"] --> AuthStore["authStore.js (Session & Identity)"]
    UI --> ChatStore["chatStore.js (State & Local Cache)"]
    UI --> SyncMgr["syncManager.js (Cross-Device Sync)"]
    AuthStore --> SupaClient["supabaseClient.js (@supabase/supabase-js)"]
    ChatStore --> ApiService["apiService.js (DB & Storage Gateway)"]
    SyncMgr --> SupaRealtime["Supabase Realtime (WebSockets)"]
    ApiService --> SupaDB["Supabase PostgreSQL 17 (outbmonhyuxstqgcgnix)"]
    ApiService --> SupaStorage["Supabase Storage (avatars bucket)"]
```

### Core Architecture Highlights:
* **Supabase Authentication (`authStore.js`)**: Real user authentication with session persistence, automatic token renewal, and profile state tracking.
* **Database & REST Gateway (`apiService.js`, `supabaseClient.js`)**: Structured PostgreSQL interactions with strict Row-Level Security (RLS) policies for profiles, squads, squad memberships, and messages.
* **Realtime & Cross-Device Sync (`syncManager.js`)**: Real-time event streams for chat messages, member rosters, user preferences, and typing presence. Includes an offline action queue with automatic flush upon reconnection.
* **Local Fallback & Caching (`chatStore.js`)**: High-performance in-memory cache serialized to `localStorage` (`synapse_squad_chats_v1`), ensuring instant initial load and resilience against intermittent connectivity.

---

## ✨ Feature Suites

### 1. WhatsApp-Style Messaging Experience
* **Right-Click / Tap Context Menu (`MessageContextMenu.jsx`)**:
  * ℹ️ **Message Info**: Opens delivery and read status modal.
  * ↩️ **Reply**: Quotes the selected message in the composer dock.
  * 📋 **Copy**: Copies message content to system clipboard.
  * ↪️ **Forward (`ForwardMessageModal.jsx`)**: Forwards messages to any squad or direct chat.
  * 📌 **Pin / Unpin**: Pins critical messages to the squad header.
  * 💫 **Ask Meta / AI (`AskAiModal.jsx`)**: Dispatches the message content to AI agents for instant analysis.
  * ⭐ **Star / Unstar**: Bookmarks messages for quick retrieval.
  * ☑️ **Select**: Enters multi-message selection mode.
  * 🗑️ **Delete (`DeleteMessageModal.jsx`)**: Opens confirmation with granular options:
    * **Delete for me**: Hides message for current user using `deleted_for_users` array.
    * **Delete for everyone**: Removes message for all participants (available to message sender and squad admins/owners).
    * Auto-dismisses modal on action completion.
* **Single & Double Blue Ticks**:
  * **Single Gray Tick (✓)**: Message saved to server / cloud.
  * **Double Gray Ticks (✓✓)**: Message delivered to recipient(s).
  * **Double Blue Ticks (✓✓)**: Message read by recipient(s).
* **Dynamic Message Info (`MessageInfoModal.jsx`)**:
  * Displays precise **Read by** and **Delivered to** participant lists with localized timezone conversion.
* **Single Reaction Per User**:
  * Enforces the standard WhatsApp reaction behavior: reacting with an emoji updates the user's existing reaction instead of creating duplicates.
* **Personal Direct Chats (`StartDirectChatModal.jsx`)**:
  * 1-on-1 direct conversations between team members, isolated from group squads.
* **Archived Chats**:
  * Move inactive or low-priority squads into an Archive view accessible via the dedicated Archive bar at the top of the conversation list.

### 2. Multi-Workspace Productivity Suite
* **Chats & AI Collaboration (`AccidentDetectionChat.jsx`)**:
  * Resizable split-pane sidebars (220px to 520px drag handles).
  * Right Contextual Panel with AI Activity Timeline and MCP Gateway details.
* **Tasks & Approvals (`TasksWorkspace.jsx`)**:
  * Zero dummy/mock tasks.
  * Clean 4-option screen when no tasks exist (*Create New Task*, *Import from Jira / Linear*, *Configure Auto-Approval Rules*, *Connect GitHub PRs*).
* **Git Repositories & Files (`FilesWorkspace.jsx`)**:
  * Zero dummy repositories.
  * Clean 4-option screen when no repositories are connected (*Connect GitHub Repository*, *Connect GitLab / Bitbucket*, *Add Local Directory*, *Import from URL*).
* **Status & Observability (`StatusObservabilityWorkspace.jsx`)**:
  * Real-time agent pool telemetry, token utilization gauges, MCP gateway latency, and live decision traces.
* **Calls Hub (`CallsWorkspace.jsx` & `GroupVideoCallStage.jsx`)**:
  * Dedicated audio and video conferencing hub featuring an interactive multi-party stage and AI assistant visualizer.
* **Settings & Preferences (`SettingsWorkspace.jsx`)**:
  * Profile management, avatar upload to Supabase Storage, username configuration, linked devices, theme selection, and dynamic MCP platform integrations (`ConnectMcpPlatformModal.jsx`).

---

## 📁 Codebase Directory Structure

```text
Squad/
├── public/
│   └── logo.svg                              # Vector Synapse logo & favicon
├── src/
│   ├── App.jsx                               # Root application container & navigation router
│   ├── index.css                             # Tailwind directives, canvas styles, and scrollbars
│   ├── main.jsx                              # React 18 DOM mount point
│   ├── components/
│   │   ├── AccidentDetectionChat.jsx         # Core conversation stream, composer, and resizable layout
│   │   ├── AskAiModal.jsx                    # Ask AI prompt modal for message context actions
│   │   ├── AuthScreen.jsx                    # Supabase Auth screen (login, signup, password reset)
│   │   ├── CallsWorkspace.jsx               # Audio/video calls directory and active call hub
│   │   ├── ChatContextMenu.jsx              # Squad list dropdown actions (mute, clear, pin, delete)
│   │   ├── ConfirmModal.jsx                  # In-app accessible confirmation modal
│   │   ├── ConnectMcpPlatformModal.jsx      # Modal to configure and connect external MCP servers
│   │   ├── CreateSquadModal.jsx             # Modal to create new squads synced to Supabase
│   │   ├── DeleteMessageModal.jsx           # WhatsApp-style Delete for me vs Delete for everyone modal
│   │   ├── ErrorBoundary.jsx                # React Error Boundary for crash resilience
│   │   ├── FilesWorkspace.jsx               # Repository explorer with clean empty state
│   │   ├── ForwardMessageModal.jsx          # WhatsApp-style message forwarding modal
│   │   ├── GroupVideoCallStage.jsx          # Interactive multi-party call stage with AI visualizer
│   │   ├── ManageAgentPoolModal.jsx         # Roster management for Permanent & Specialist AI agents
│   │   ├── MessageContextMenu.jsx           # WhatsApp-style right-click message context menu
│   │   ├── MessageInfoModal.jsx             # WhatsApp-style message read/delivered info modal
│   │   ├── NavigationRail.jsx               # Fixed 68px glassmorphic sidebar with workspace navigation
│   │   ├── RightContextualPanel.jsx         # Squad info, AI activity drawer, and MCP tool badges
│   │   ├── SettingsWorkspace.jsx            # Account, profile avatar upload, security, and linked devices
│   │   ├── SquadGovernanceModal.jsx         # Squad RBAC policies and danger zone administration
│   │   ├── StartDirectChatModal.jsx         # 1-on-1 direct user personal chat modal
│   │   ├── StatusObservabilityWorkspace.jsx # Agent runtime telemetry, CPU/memory traces & health checks
│   │   └── TasksWorkspace.jsx               # Human-in-the-loop task boards with clean empty state
│   └── data/
│       ├── agentRegistry.js                  # Agent definitions, specialist capabilities, and color palettes
│       ├── apiService.js                     # Supabase REST and database operations layer
│       ├── authStore.js                      # Supabase authentication store and session listener
│       ├── chatStore.js                      # Central pub/sub state manager with local storage cache
│       ├── supabaseClient.js                 # Supabase client initialization
│       └── syncManager.js                    # Supabase Realtime WebSocket synchronization engine
├── index.html                                # HTML entry point loading Google Material Symbols font
├── package.json                              # Project manifest and build scripts
├── synapse_ui_theme_specification.md         # Source of truth for theme tokens and styling
├── tailwind.config.js                        # Tailwind CSS configuration (Anthropic Ivory canvas)
└── vite.config.js                            # Vite build and dev server configuration
```

---

## 🎨 Design System & Theme Foundations

* **Primary Canvas:** `#FAF9F5` (Anthropic Ivory Light) / `#fff8f5`
* **Surface Containers:** `#FAF2EE` (`surface-container-low`), `#FFFFFF` (`surface-container-lowest`)
* **Brand Slate / Ink:** `#152434` (Deep navy primary)
* **Accent Terracotta:** `#9B4500` (Secondary amber / rust)
* **Status Emerald:** `#10B981` (Online indicators & active nodes)
* **Typography:**
  * Headings: **Geist**
  * Body & Labels: **Inter**
  * Code & Telemetry: **JetBrains Mono**
* **Icons:** **Google Material Symbols Outlined** loaded via Google Fonts CDN in [`index.html`](file:///index.html).
  *(Strictly no icon library dependencies; use `<span className="material-symbols-outlined">...</span>`)*.
* Complete specification: See [`synapse_ui_theme_specification.md`](file:///synapse_ui_theme_specification.md).

---

## ⚙️ Key Technical Patterns

### 1. Reactive State Flow & Supabase Sync
```text
Component Action
  └──> chatStore method (e.g. sendMessage, addReaction)
        ├── 1. Updates in-memory state & notifies listeners via emitChange()
        ├── 2. Persists to localStorage (instant offline-first feedback)
        └── 3. Invokes apiService to synchronize with Supabase PostgreSQL
```

### 2. Code Splitting & Performance
All non-primary workspace views (`TasksWorkspace`, `FilesWorkspace`, `CallsWorkspace`, `StatusObservabilityWorkspace`, `SettingsWorkspace`) are dynamically loaded using `React.lazy()` and wrapped in `<Suspense>` and `<ErrorBoundary>`.

### 3. Accessible In-App Modals
Native browser popups (`window.alert()`, `window.confirm()`) are strictly prohibited. The application uses dedicated, accessible dialogs (`ConfirmModal`, `DeleteMessageModal`, `MessageInfoModal`).

---

## 🚀 Development & Build

```bash
# Navigate to frontend directory
cd Squad

# Install dependencies
npm install

# Start local development server (Vite)
npm run dev

# Run production build (type & syntax check + bundling)
npm run build

# Preview production build locally
npm run preview
```

---

## 💡 Guidelines for AI Assistants & IDEs

1. **Maintain Code Splitting:** Heavy modals and new workspaces must use `React.lazy()`.
2. **Preserve Design Tokens:** Always use semantic Tailwind tokens (`bg-surface`, `bg-surface-container-low`, `text-on-surface`, `text-on-surface-variant`).
3. **Icons:** Always use `<span className="material-symbols-outlined text-[size]">icon_name</span>`.
4. **State Persistence:** Always perform mutations through `chatStore` or `authStore` to ensure proper sync across storage and Supabase.
5. **No Breaking Changes:** Retain backwards compatibility for existing squads, message context menus, and call stage interactions.
