# SquadChat · Synapse AI Orchestration Workspace

> **Developer & IDE Quick-Start Guide**  
> Comprehensive documentation for human developers and AI assistants (Cursor, Windsurf, Copilot, Antigravity) co-authoring the Squad codebase.

---

## 📌 Executive Summary

**SquadChat (Synapse)** is a human-agent collaboration and real-time team orchestration workspace inspired by Google's Stitch design system and built upon the **Anthropic Ivory Light** design language (`#FAF9F5`).

The application enables engineering squads to collaborate seamlessly with autonomous AI agents across persistent group squads and 1-on-1 direct conversations.

---

## 🧠 Architectural Overview: Frontend vs. Backend Status

> [!IMPORTANT]
> **Current Architecture is 100% Client-Side (React 18 + Vite SPA).**
> - **No Server-Side Backend Yet:** There is currently no active Node.js/Python server, real database (PostgreSQL/MongoDB), or live LLM API keys integrated in this repository.
> - **Client-Side Simulation Layer:** All agent routing, multi-agent deliberations, simulated execution latencies (`⚡ 240ms`), and MCP tool calls are orchestrated in-browser via [`routerEngine.js`](file:///src/data/routerEngine.js) and [`chatStore.js`](file:///src/data/chatStore.js) using pattern matching and asynchronous timers.
> - **Backend Specification:** The real production backend architecture plan is documented in [`Squad_Backend_Architecture_Step_by_Step_Plan.pdf`](file:///../Squad_Backend_Architecture_Step_by_Step_Plan.pdf) and [`Synapse_Features_Documentation.pdf`](file:///../Synapse_Features_Documentation.pdf).

---

## 🗂️ Pull Requests & Branch History

| PR # | Branch | Status | Description & Core Changes |
| :---: | :--- | :---: | :--- |
| **#1** | `feature/resizable-sidebars` | `MERGED` | Resizable split-pane sidebars (220px to 520px drag handles). |
| **#2** | `feature/core-workspaces` | `MERGED` | Added Tasks, Observability, and Files workspaces. |
| **#3** | `feature/glassmorphism-icons` | `MERGED` | Glassmorphic styling across navigation icons, badges, and controls. |
| **#4** | `feature/admin-member-governance` | `MERGED` | RBAC governance, context menus, and 1-on-1 direct chat separation. |
| **#5** | `feature/core-conversation-stream` | `OPEN` | WhatsApp/Slack-style clean chat composer, Ivory Light theme (`#FAF9F5`), stable agent identity badges (`PERMANENT` / `SPECIALIST`). |
| **#6** | `feature/workspace-router` | `OPEN` | Central `routerEngine.js` with 5 routing modes (`MODE_SILENT`, `MODE_DIRECT_ROUTER`, `MODE_SINGLE_AGENT`, `MODE_FALLBACK_SPECIALIST`, `MODE_MULTI_AGENT`) and transient UI status indicators. |
| **#7** | `feature/agent-lifecycle-management` | `OPEN` | Membership vs. Runtime separation, "Manage AI Team" modal, standby specialist catalog, and in-memory RBAC guards. |
| **#8** | `feature/ai-activity-drawer` | `OPEN` | Dedicated right-panel AI Activity Drawer, operational reverse-chronological event timeline, latency chips, and multi-level filters. |
| **#9** | `cleanup/reduce-codebase-size` | `OPEN` | **Optimization PR:** Slashed ~35 MB dependency bloat (`lucide-react`, `clsx`, `tailwind-merge`), implemented `React.lazy()` code-splitting, `ErrorBoundary.jsx`, in-app `ConfirmModal.jsx`, and `localStorage` persistence. |

---

## 📁 Codebase Directory Structure

```text
Squad/
├── public/
│   └── logo.svg                     # Vector Synapse logo & favicon
├── src/
│   ├── App.jsx                      # Root container, navigation router & Suspense/ErrorBoundary wrappers
│   ├── index.css                    # Tailwind directives, Ivory Canvas (#FAF9F5), scrollbars, glassmorphism
│   ├── main.jsx                     # React 18 DOM mount point
│   ├── components/
│   │   ├── AccidentDetectionChat.jsx # Core conversation stream, composer, audio calls, resizable sidebar
│   │   ├── CallsWorkspace.jsx        # Audio/video calls directory & active call hub
│   │   ├── ChatContextMenu.jsx      # WhatsApp-style dropdown action menu (mute, clear, pin, delete)
│   │   ├── ConfirmModal.jsx         # Accessible in-app confirmation modal (replaces window.confirm)
│   │   ├── ErrorBoundary.jsx        # React Error Boundary to catch render errors gracefully
│   │   ├── FilesWorkspace.jsx       # Repository & code artifact explorer
│   │   ├── GroupVideoCallStage.jsx  # Interactive multi-party call stage with AI assistant visualizer
│   │   ├── ManageAgentPoolModal.jsx # Admin roster management for Permanent & Specialist agents
│   │   ├── NavigationRail.jsx       # Fixed 68px glassmorphic sidebar with accessibility navigation
│   │   ├── RightContextualPanel.jsx # Squad profile, AI Activity Drawer & MCP capabilities
│   │   ├── SettingsWorkspace.jsx    # System preferences, themes, sound, and privacy toggles
│   │   ├── SquadGovernanceModal.jsx # Squad policies, invite permissions, and ownership transfer
│   │   ├── StatusObservabilityWorkspace.jsx # Agent runtime telemetry, CPU/memory traces & health checks
│   │   └── TasksWorkspace.jsx       # Human-in-the-loop approval queues & task boards
│   └── data/
│       ├── agentRegistry.js         # Color palettes, icons, and metadata for all agents
│       ├── chatStore.js             # Central pub/sub data store with localStorage persistence
│       └── routerEngine.js          # (PR #6) 5-mode intent evaluator and keyword routing engine
├── index.html                       # HTML entry point loading Google Material Symbols font
├── package.json                     # Project manifest and build scripts
├── synapse_ui_theme_specification.md # Source of truth for theme tokens and colors
├── tailwind.config.js               # Tailwind CSS theme configuration (Anthropic Ivory canvas)
└── vite.config.js                   # Vite configuration
```

---

## 🎨 Design System & UI Specifications

* **Primary Canvas:** `#FAF9F5` (Anthropic Ivory Light)
* **Surface Containers:** `#FAF2EE` (`surface-container-low`), `#FFFFFF` (`surface-container-lowest`)
* **Brand Slate / Ink:** `#152434` (Deep navy primary)
* **Accent Terracotta:** `#9B4500` (Secondary amber / rust)
* **Typography:**
  * Headings: **Geist**
  * Body & Labels: **Inter**
  * Code & Telemetry: **JetBrains Mono**
* **Icons:** **Google Material Symbols Outlined** loaded via Google Fonts CDN in [`index.html`](file:///index.html).
  *(Note: Do not install `lucide-react`; all components strictly use Material Symbols `<span className="material-symbols-outlined">...</span>`)*.
* Complete color inventory & contrast standards: See [`synapse_ui_theme_specification.md`](file:///synapse_ui_theme_specification.md).

---

## ⚙️ Key Technical Patterns & Conventions

### 1. State Management ([`chatStore.js`](file:///src/data/chatStore.js))
* **Observer Pattern:** Components subscribe to state via `useChatStore(selector)`.
* **Persistence:** All chats, messages, and governance settings automatically serialize to `localStorage` under key `synapse_squad_chats_v1`.
* **Reset Utility:** Calling `store.resetToDefaults()` clears `localStorage` and restores initial mock data.

### 2. Code Splitting & Performance ([`App.jsx`](file:///src/App.jsx))
* Secondary workspaces (`CallsWorkspace`, `SettingsWorkspace`, `TasksWorkspace`, `StatusObservabilityWorkspace`, `FilesWorkspace`) are loaded dynamically using `React.lazy()` + `<Suspense>`.
* Initial bundle size is optimized (~339 kB) for fast initial load.

### 3. Error Resilience ([`ErrorBoundary.jsx`](file:///src/components/ErrorBoundary.jsx))
* All dynamic views are wrapped in an `<ErrorBoundary>` to catch component-level crashes without breaking the navigation or surrounding UI.

### 4. Dialogs & Confirmations ([`ConfirmModal.jsx`](file:///src/components/ConfirmModal.jsx))
* Never use raw browser `window.confirm()` or `window.alert()`.
* Always use the `<ConfirmModal>` component for destructive or sensitive actions (clearing chats, removing squad members, transferring ownership).

---

## 🚀 Development & Build Scripts

```bash
# Install dependencies
npm install

# Start local development server (Vite on http://localhost:5173)
npm run dev

# Run production build
npm run build

# Preview production build locally
npm run preview
```

---

## 💡 Guidelines for AI Assistants & IDEs

1. **Preserve Code Splitting:** When adding new workspaces or heavy modal overlays, load them via `React.lazy()`.
2. **Preserve Design Tokens:** Always use semantic Tailwind tokens (`bg-surface`, `bg-surface-container-low`, `text-on-surface`, `text-on-surface-variant`) instead of arbitrary hardcoded hex codes.
3. **Icons:** Always use `<span className="material-symbols-outlined text-[size]">icon_name</span>`. Never import icon libraries.
4. **State Mutations:** Always call methods on `store` (from `useChatStore()`) to ensure proper `emitChange()` and `localStorage` persistence.
5. **No Breaking Changes:** Maintain backwards compatibility with existing human-agent chat features, resizable sidebars, and call stage interactions.
