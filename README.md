# Squad · Synapse Frontend SPA (React 18 + Vite)

> **Client Tier (Presentation Tier)** of the 3-Tier Enterprise Agentic Architecture.  
> WhatsApp-grade human-agent collaboration workspace inspired by Google's Stitch design system with Anthropic Ivory Light theme tokens (`#FAF9F5`).

---

## 📌 Architectural Overview

Squad is a high-performance Single Page Application (SPA) built with **React 18**, **Vite**, and **Tailwind CSS**.

In our 3-Tier Enterprise Architecture:
1. **100% Data Operations through Backend API**: All data mutations, searches, and agent deliberations route through the FastAPI backend (`http://localhost:8000/api/v1`) via `apiService.js`.
2. **Supabase Realtime WebSockets**: `supabaseClient.js` is reserved exclusively for Realtime WebSocket channel subscriptions (`apiService.sync`) for instant sub-second message and presence propagation.
3. **Local In-Memory Cache**: `chatStore.js` and `authStore.js` provide optimistic updates and resilience against network jitter.

---

## ✨ Core Feature Workspaces

### 1. Chats & Human-Agent Collaboration (`AccidentDetectionChat.jsx`)
* **WhatsApp-Grade Messaging Experience**:
  * Single Gray Tick (✓): Message persisted to server.
  * Double Gray Ticks (✓✓): Message delivered to peer.
  * Double Blue Ticks (✓✓): Message read by peer.
* **Message Context Actions**:
  * ℹ️ **Message Info**: Delivery and read timestamps per participant.
  * ↩️ **Reply / Quote**: In-reply-to quote banner in message composer.
  * ↪️ **Forward**: Multi-chat message forwarding.
  * 📌 **Pin / Unpin**: Pinned message banner at top of chat.
  * ⭐ **Star / Unstar**: Message bookmarking.
  * 🗑️ **Delete**: Dual-mode deletion ("Delete for me" vs "Delete for everyone").
  * 💫 **Ask AI**: Direct contextual dispatch to autonomous AI agents.
* **Resizable Split-Pane Layout**:
  * Draggable navigation rails and contextual panels (220px to 520px).

### 2. Universal MCP Integrations & Marketplace (`IntegrationsWorkspace.jsx`)
* **Tool Catalog**: GitHub, Google Workspace (Gmail), Google Drive, Slack, Notion, PostgreSQL, and Brave Search.
* **Authorization Modal (`McpAuthorizeModal.jsx`)**:
  * **Personal Access Token (PAT) / API Key (Default)**: Direct link to GitHub token creation page (`repo`, `read:user` scopes pre-filled), show/hide token toggle, clipboard paste, and empty token guardrails.
  * **OAuth 2.0 Web Flow**: Sandboxed consent grant for testing and OAuth application setup.
  * **Tool Execution Guardrails**: In-chat user confirmation required for sensitive actions (email sending, file deletion, repository modifications).
* **Custom MCP Servers (`ConnectMcpPlatformModal.jsx`)**:
  * Add custom remote MCP server endpoints via standard JSON-RPC 2.0 `tools/list`.

### 3. Additional Workspaces
* **Tasks & Approvals (`TasksWorkspace.jsx`)**: Kanban columns and approval queue for human-in-the-loop task decisions.
* **Repositories & Files (`FilesWorkspace.jsx`)**: Code repository browser and document viewer.
* **Calls Stage (`CallsWorkspace.jsx` & `GroupVideoCallStage.jsx`)**: Multi-party audio/video conferencing stage with visualizer.
* **Observability & Status (`StatusObservabilityWorkspace.jsx`)**: Real-time agent pool metrics, token counters, and gateway status.
* **Settings & Preferences (`SettingsWorkspace.jsx`)**: System settings, wallpaper doodle presets, Web Audio harmonic chimes, media device test, and MCP gateway status.

---

## 🚀 Running the Frontend

```bash
# Install dependencies
npm install

# Start development server
npm run dev
# Running on http://localhost:5173

# Production build
npm run build

# Preview production build
npm run preview -- --port 3000 --host 127.0.0.1
```

---

## 🧪 Browser Automated Tests

Automated end-to-end tests use Headless Chrome over the Chrome DevTools Protocol (CDP):

```bash
# Test complete MCP authorization modal flow
node ../verify_mcp_auth_flow.mjs

# Test cross-view MCP state persistence
node ../verify_connection_persistence.mjs

# Test universal MCP marketplace and tool execution
node ../verify_universal_mcp.mjs

# Test all 23 application features
node ../verify_all_features.mjs
```
