# SquadChat · Synapse AI Orchestration Workspace

A human-agent collaboration and real-time chat application inspired by the **"Space"** Google Stitch design system.

Built for high-velocity engineering squads to monitor, steer, and co-author codebases with persistent autonomous AI agents.

---

## ✨ Features & Implemented Stitch Screens

### 1. **Accident Detection Chat & Squad Workspace**
- **Orchestration Stream Banner:** Live tracking of discussion topics, intent, analytical tone, and active intervention.
- **Human-in-the-Loop Decisions:** 
  - AI deliberation traces from the **Tech Lead Agent**.
  - Temporary specialist invitation for the **Data Architect Agent**.
  - **Architecture Divergence Detection:** Conflict arbitration between TimescaleDB and MongoDB with consensus deltas.
  - **GitHub MCP Action Proposals:** Interactive approval gates for automated issue creation.
- **Collaborative Prompt Composer:** Mention agents (`@TechLead`), attach snippets, trigger MCP tools, and stream updates.
- **Collapsible Squad Hub & AI Control Center:** Real-time metrics (8 Humans, 3 Agents, 2 MCP Tools), permanent & temporary agent lifecycle management, and active MCP toolsets (GitHub, PostgreSQL).

### 2. **Synapse Contacts & Calls Workspace**
- **Dual-Mode Hub:** Instant switching between call logs and team/agent directory.
- **Active Stage Visualizer:** Audio wave pulses for active speakers (Rahul Sharma) and neurology-inspired synthesis indicators for the Tech Lead AI.
- **Floating Controls & Self View:** Mute, video toggle, screen sharing, and AI assistant toggles.
- **Meeting Intelligence Drawer:** Real-time discussion summarization, architecture decision logging, and auto-linked GitHub action items.

### 3. **AI & Agents System Settings**
- **5 Participation Modes:** Silent, Hint, Correction, Full Response, and Multi-Agent Collaboration.
- **Global Guardrails:** Ephemeral runtime toggles, safety gates for external MCP write actions, and quiet notifications.
- **Agent Lifecycle Management:** Time-boxed specialist session extensions and instant revocations.
- **Privacy & Residency:** Client-side E2EE vs. Server-Processed AI Collaboration Enclave with India (IN-South) zero-retention compliance verification.

---

## 🛠️ Tech Stack & Design System

- **Framework:** React 18 + Vite
- **Styling:** Tailwind CSS with custom **"Ivory Canvas"** color palette tokens
- **Typography:** Geist (Headings), Inter (Body & Labels), JetBrains Mono (Code & Metadata)
- **Icons:** Google Material Symbols Outlined + Custom Synapse Vector Logo

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm or yarn

### Installation
```bash
# Clone the repository
git clone https://github.com/Sachin213-stack/Squad.git
cd Squad

# Install dependencies
npm install

# Start local development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.
