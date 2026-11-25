# Synapse — UI Theme & Color System Specification

> **Specification Type:** UI Theme & Design System Reference (Design Tokens & Target Visual Language)  
> **Repository Target:** [SquadChat](./)  
> **Primary Design Foundation:** Anthropic Ivory Light / Cream Canvas (`#FAF9F5`)  
> **Scope:** Theme Tokens, Surfaces, Typography, Agent Color Identities, Borders, Elevation, Interactive States, Accessibility & Component Mapping.

---

## 1. Primary Theme & Canvas Architecture

The visual identity of Synapse is grounded in the **Anthropic Ivory Light / Cream Canvas** design philosophy. It provides warmth, organic texture, and visual calm while preserving high contrast and crisp typographic hierarchy.

```text
Specified Canonical Canvas:  #FAF9F5  │  RGB(250, 249, 245)
Active Codebase Definition:   #fff8f5  │  RGB(255, 248, 245)
```

```mermaid
graph TD
    Canvas["Primary Canvas Level 0<br/>#FAF9F5 / #fff8f5<br/>(Body & Viewport Foundation)"]
    Canvas --> Rail["Navigation Rail Level 0.5<br/>#faf2ee<br/>(surface-container-low)"]
    Canvas --> ChatCol["Main Chat View Level 0<br/>#fff8f5<br/>(Canvas Backdrop)"]
    ChatCol --> Cards["Elevated Cards Level 1<br/>#ffffff<br/>(surface-container-lowest)"]
    ChatCol --> AgentCards["Agent Response Cards Level 1.2<br/>Agent Tint + 4px Accent Stripe<br/>(e.g., Indigo / Emerald / Amber)"]
    ChatCol --> Modals["Overlays & Modals Level 2<br/>#ffffff + shadow-2xl<br/>(Manage Pool, Call Stage)"]
```

### Canvas Utilization Breakdown

| Scope | Active Token / Value | Source File | Current Role |
| :--- | :--- | :--- | :--- |
| **Global Page Background** | `#fff8f5` | [index.css](./src/index.css#L9) | Defined on `html, body`. Governs overall viewport backdrop. |
| **Tailwind Root `surface`** | `#fff8f5` | [tailwind.config.js](./tailwind.config.js#L22) | Mapped to `bg-surface`. Used on top container in [App.jsx](./src/App.jsx#L11). |
| **Tailwind `background`** | `#fff8f5` | [tailwind.config.js](./tailwind.config.js#L28) | Alias for base canvas. |
| **Chat Column Background** | `bg-surface` (`#fff8f5`) | [AccidentDetectionChat.jsx](./src/components/AccidentDetectionChat.jsx#L342) | Main conversation scrollable column. |
| **Navigation Logo Accent** | `#FAF9F5` (Hex literal) | [NavigationRail.jsx](./src/components/NavigationRail.jsx#L26-L29) | SVG node circles and connection lines. |
| **Agent Identity Backdrop** | `#FAF9F5` (Reference) | [agentRegistry.js](./src/data/agentRegistry.js#L4) | Benchmark background against which agent tints and contrast ratios are calibrated. |

> [!NOTE]
> The Ivory Canvas (`#FAF9F5` / `#fff8f5`) represents the **lowest visual surface** (Level 0). Cards, chat bubbles, headers, and contextual panels do not share this raw canvas color; instead, they sit as Level 1 surfaces (`#ffffff` / `surface-container-lowest`) or Level 1.5 tinted surfaces (`surface-container-low` / `#faf2ee`) over this warm foundation.

---

## 2. Complete Color Inventory

### Category A: Material-Style Surface Containers (Cream & Warm Ivory)
* `#FCF2FF` (`RGB(252, 242, 255)`, `HSB(286, 4%, 100%)`): `surface`, `background`, `surface-bright`
* `#EBFFF7` (`RGB(235, 255, 247)`, `HSB(156, 8%, 100%)`): `surface-container-low`
* `#f4ece8` (`RGB(244, 236, 232)`): `surface-container`
* `#eee7e3` (`RGB(238, 231, 227)`): `surface-container-high`
* `#e9e1dd` (`RGB(233, 225, 221)`): `surface-container-highest`, `surface-variant`
* `#ffffff` (`RGB(255, 255, 255)`): `surface-container-lowest`
* `#e0d8d5` (`RGB(224, 216, 213)`): `surface-dim` (scrollbar thumb)
* `#33302d` (`RGB(51, 48, 45)`): `inverse-surface`
* `#f7efeb` (`RGB(247, 239, 235)`): `inverse-on-surface`

### Category B: Primary Slate / Ink (Core Brand & Action)
* `#152434` (`RGB(21, 36, 52)`): `primary` (Deep navy/charcoal slate)
* `#2b3a4a` (`RGB(43, 58, 74)`): `primary-container`
* `#94a4b7` (`RGB(148, 164, 183)`): `on-primary-container`
* `#d4e4f9` (`RGB(212, 228, 249)`): `primary-fixed`
* `#b8c8dc` (`RGB(184, 200, 220)`): `primary-fixed-dim`, `inverse-primary`
* `#0d1d2c` (`RGB(13, 29, 44)`): `on-primary-fixed`
* `#394859` (`RGB(57, 72, 89)`): `on-primary-fixed-variant`
* `#1C1917` (`RGB(28, 25, 23)`): SVG logo container

### Category C: Warm Terracotta & Amber (Secondary & Alerts)
* `#9b4500` (`RGB(155, 69, 0)`): `secondary` (Warm amber / rust)
* `#fd8a42` (`RGB(253, 138, 66)`): `secondary-container`
* `#682c00` (`RGB(104, 44, 0)`): `on-secondary-container`
* `#ffdbca` (`RGB(255, 219, 202)`): `secondary-fixed`
* `#ffb68e` (`RGB(255, 182, 142)`): `secondary-fixed-dim`
* `#331200` (`RGB(51, 18, 0)`): `on-secondary-fixed`
* `#763300` (`RGB(118, 51, 0)`): `on-secondary-fixed-variant`

### Category D: Green & Forest (Tertiary & System Telemetry)
* `#002a0f` (`RGB(0, 42, 15)`): `tertiary`
* `#00421c` (`RGB(0, 66, 28)`): `tertiary-container`
* `#6eb07b` (`RGB(110, 176, 123)`): `on-tertiary-container`
* `#adf3b8` (`RGB(173, 243, 184)`): `tertiary-fixed`
* `#92d69d` (`RGB(146, 214, 157)`): `tertiary-fixed-dim`
* `#00210b` (`RGB(0, 33, 11)`): `on-tertiary-fixed`
* `#0a5226` (`RGB(10, 82, 38)`): `on-tertiary-fixed-variant`
* `#10b981` (`emerald-500`): Live online indicator dots, pulsing nodes

### Category E: Text & Outlines
* `#1e1b19` (`RGB(30, 27, 25)`): `on-surface`, `on-background` (Primary charcoal text)
* `#44474c` (`RGB(68, 71, 76)`): `on-surface-variant` (Secondary muted text)
* `#74777c` (`RGB(116, 119, 124)`): `outline` (Tracking labels, borders)
* `#c4c6cc` (`RGB(196, 198, 204)`): `outline-variant` (Muted scrollbar hover & dividers)

### Category F: Error / Danger
* `#ba1a1a` (`RGB(186, 26, 26)`): `error`
* `#ffdad6` (`RGB(255, 218, 214)`): `error-container`
* `#93000a` (`RGB(147, 0, 10)`): `on-error-container`

---

## 3. Base / Canvas Palette

| Token Name | HEX | RGB | Where Used | Components Using It | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Canvas** | `#fff8f5` (Canonical: `#FAF9F5`) | `255, 248, 245` | Global body backdrop, main chat background | `html, body`, `App.jsx`, `AccidentDetectionChat.jsx` (main chat container) | Core underlying surface; provides warmth without clinical starkness. |
| **Secondary Canvas** | `#faf2ee` (`surface-container-low`) | `250, 242, 238` | Navigation rail, search boxes, unselected cards | `NavigationRail.jsx`, conversation search bar, card backdrops | Distinct warm contrast layer for subordinate structural containers. |
| **Muted Canvas** | `#f4ece8` (`surface-container`) | `244, 236, 232` | Pill backgrounds, tab track bars | Category tabs, drawer header tab group, badge backdrops | Neutral grouping container for interactive segmented controls. |
| **Elevated Canvas** | `#ffffff` (`surface-container-lowest`)| `255, 255, 255` | Chat message bubbles, modals, drawer, headers | Message cards, right drawer, `ManageAgentPoolModal`, top header | Maximum readability surface for text, cards, and modal dialogs. |

---

## 4. Text Color System & Hierarchy

```text
High Contrast Text:    #1e1b19  │  Headings, message bodies, author names
Medium Contrast Text:  #44474c  │  Subtitles, metadata, timestamps
Muted / Tracking Text: #74777c  │  Uppercase section titles (e.g. "PERMANENT AGENT POOL")
Placeholder Text:      #44474c  │  @ 60% opacity on search & composer
```

| Text Level | Class / Value | HEX | RGB | Where Used |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Text** | `text-on-surface` | `#1e1b19` | `30, 27, 25` | Chat message bodies, conversation titles, headings, modal headers. |
| **Secondary Text** | `text-on-surface-variant` | `#44474c` | `68, 71, 76` | Timestamps, agent roles, group descriptions, member subtext. |
| **Tertiary / Section Label** | `text-outline` | `#74777c` | `116, 119, 124` | Uppercase section tracking titles ("PERMANENT AGENT POOL", "AI TEAM"). |
| **Placeholder Text** | `placeholder:text-on-surface-variant/60` | `rgba(68, 71, 76, 0.6)` | `—` | Textarea message composer, conversation search input. |
| **Disabled Text** | `text-on-surface-variant/40` | `rgba(68, 71, 76, 0.4)` | `—` | Disabled send button, inactive toggles. |
| **Link / Action Text** | `text-primary hover:underline` | `#152434` | `21, 36, 52` | "Add Member", "Manage Agent Pool →", "View activity & evaluation". |
| **Accent Text (Secondary)** | `text-secondary` | `#9b4500` | `155, 69, 0` | Priority indicators, tool labels, alert icons. |
| **Error Text** | `text-error` | `#ba1a1a` | `186, 26, 26` | Missed calls, "Remove member" hover state. |
| **Success / Status Text** | `text-emerald-700` / `text-emerald-800` | `#047857` | `4, 120, 87` | Online statuses, "Router Active", completion chips. |

---

## 5. Surface & Card Colors

| Component / Surface | Background | Border | Elevation | Visual Separation Method |
| :--- | :--- | :--- | :--- | :--- |
| **Main App Canvas** | `#fff8f5` (`bg-surface`) | None | None | Base foundation layer. |
| **Left Navigation Rail** | `#faf2ee` (`bg-surface-container-low`) | `border-r border-surface-container-high/60` | `shadow-[0_1px_8px_rgba(0,0,0,0.04)]` | Border + subtle right shadow. |
| **Conversation List Sidebar** | `#ffffff` (`bg-surface-container-lowest`)| `border-r border-surface-container-high/60` | None | Border-only separation. |
| **Conversation Header** | `#ffffff` (`bg-surface-container-lowest`)| `border-b border-surface-container-high/60` | `shadow-[0_1px_3px_rgba(0,0,0,0.02)]` | Border + 1px subtle shadow. |
| **Human Message Bubble (Self)** | `#ffffff` (`bg-surface-container-lowest`)| `border border-surface-container-high/60` | `shadow-xs` | White card on cream canvas with subtle border. |
| **Human Message Bubble (Peer)** | `#ffffff` (`bg-surface-container-lowest`)| `border border-surface-container-high/60` | `shadow-xs` | White card on cream canvas with subtle border. |
| **Agent Message Card** | Agent-specific tint (e.g. `rgba(238, 242, 255, 0.5)`) | `4px` Left accent border + agent cardBorder | `shadow-xs` | Left color stripe + tinted background + border. |
| **Inline Activity Event** | `#faf2ee` (`bg-surface-container-low`) | `border border-surface-container` | `shadow-xs` | Compact horizontal rounded-full pill. |
| **Message Composer Dock** | `#ffffff` (`bg-surface-container-lowest`)| `border-t border-surface-container-high/60` | None | Border-only top separation. |
| **Composer Form Field** | `#faf2ee` (`bg-surface-container-low`) | `border border-surface-container` | Ring on focus | Tonal background with focus ring. |
| **Right Contextual Panel** | `#ffffff` (`bg-surface-container-lowest`)| `border-l border-surface-container-high/60` | `shadow-xl` (mobile) / None (desktop) | Border-only (desktop), sheet drawer (mobile). |
| **Modal Dialog Containers** | `#ffffff` (`bg-surface-container-lowest`)| `border border-surface-container-high` | `shadow-2xl` | Backdrop blur + high drop shadow. |
| **Video Call Stage (In-Call)**| `#1c1917` (`bg-stone-900`) | `border-stone-800` | `shadow-2xl` | Intentional dark-canvas multimedia exception. |

---

## 6. Border System

### Border Tokens & Hierarchy

```text
Default Border:      #eee7e3 @ 60%  (border-surface-container-high/60)
Subtle Border:       #f4ece8        (border-surface-container)
Focus / Ring Border: #152434 @ 20%  (focus-within:ring-primary/20)
Active Selection:    #152434        (border-l-2 border-primary)
Agent Accent Border: 4px solid [Agent Accent Color] (e.g. #4338ca Indigo)
```

| Border Role | Value / Class | HEX Equivalent | Usage |
| :--- | :--- | :--- | :--- |
| **Default Border** | `border-surface-container-high/60` | `#eee7e3` (~60% opacity) | Primary panel dividers, message cards, conversation header bottom border. |
| **Subtle Border** | `border-surface-container` | `#f4ece8` | Search boxes, composer container, inner cards. |
| **Active / Selected Border**| `border-primary` (`border-l-2`) | `#152434` | Selected conversation card left accent indicator. |
| **Focus Ring** | `focus-within:ring-primary/20` | `rgba(21, 36, 52, 0.2)` | Composer and search box focus states. |
| **Error Border** | `border-error/40` | `rgba(186, 26, 26, 0.4)` | Form rejection, destructive confirmations. |
| **Agent Identification Border**| `borderLeftWidth: '4px'` | Agent Accent HEX | Vertical left stripe on all agent chat cards. |

> [!IMPORTANT]
> **Borders vs Shadows Strategy:** Synapse relies **85% on subtle borders (`border-surface-container-high/60`) and tonal background shifts** (`#ffffff` cards on `#fff8f5` canvas) rather than deep drop shadows. Drop shadows are reserved almost exclusively for floating overlays.

---

## 7. Button Color System

| Button Type | Background | Text Color | Border | Hover State | Disabled State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Button** | `#152434` (`bg-primary`) | `#ffffff` (`text-on-primary`) | None | `bg-primary-container` (`#2b3a4a`) | `bg-surface-container text-on-surface-variant/40` |
| **Secondary Button** | `#f4ece8` (`bg-surface-container`) | `#1e1b19` (`text-on-surface`) | `border-surface-container-high` | `bg-surface-container-high` (`#eee7e3`) | `opacity-50 cursor-not-allowed` |
| **Active Header Tab Pill**| `#ffffff` (`bg-surface-container-lowest`)| `#1e1b19` (font-semibold) | None (`shadow-xs`) | Retains active | `N/A` |
| **Inactive Header Tab Pill**| Transparent | `#44474c` (`text-on-surface-variant`) | None | `text-on-surface` (`#1e1b19`) | `N/A` |
| **Ghost / Icon Button** | Transparent | `#44474c` (`text-on-surface-variant`) | None | `bg-surface-container text-on-surface` | `opacity-40` |
| **Destructive Button** | Transparent | `#44474c` (`text-on-surface-variant`) | None | `bg-error-container text-error` (`#ffdad6` / `#ba1a1a`)| `opacity-50` |
| **Send Message Button** | `#152434` (when input present) | `#ffffff` | None | `bg-primary-container` | `bg-surface-container text-on-surface-variant/40` |

---

## 8. Input & Search Color System

### Search Box (`AccidentDetectionChat.jsx` & `SettingsWorkspace.jsx`)
* **Background:** `bg-surface-container-low` (`#faf2ee`)
* **Border:** `border-transparent` -> `focus-within:border-primary/20`
* **Focus Background:** `focus-within:bg-surface-container-lowest` (`#ffffff`)
* **Text Color:** `text-on-surface` (`#1e1b19`)
* **Placeholder:** `placeholder:text-on-surface-variant/70` (`rgba(68, 71, 76, 0.7)`)
* **Icon Color:** `text-on-surface-variant` (`#44474c`)
* **Radius:** `rounded-lg` (8px)

### Message Composer Field
* **Container Background:** `bg-surface-container-low` (`#faf2ee`)
* **Focus Container:** `focus-within:bg-surface-container-lowest` (`#ffffff`)
* **Focus Ring:** `focus-within:ring-2 focus-within:ring-primary/20`
* **Border:** `border border-surface-container` (`#f4ece8`)
* **Text Input:** Transparent textarea, `text-on-surface` (`#1e1b19`)
* **Placeholder:** `placeholder:text-on-surface-variant/60`
* **Action Icons:** Mic & Attachment buttons use `text-on-surface-variant` with `hover:bg-surface-container`
* **Radius:** `rounded-2xl` (16px)

---

## 9. Chat Message Colors

```text
HUMAN MESSAGE (Self)
┌────────────────────────────────────────────────────────┐
│ Team Member                              12:40 PM     │
│ Example message bubble text...                         │
│                                                   ✓✓  │
└────────────────────────────────────────────────────────┘
Bg: #ffffff | Border: #eee7e3 @ 60% | Check: #152434

AGENT MESSAGE (Backend Engineer)
┌█───────────────────────────────────────────────────────┐
│ [Icon] Backend Engineer · API & backend  ● PERMANENT   │
│ I examined the ingest pipeline benchmarks...          │
│ ─────────────────────────────────────────────────────  │
│ ◉ View activity & evaluation    [Used PostgreSQL MCP]  │
└────────────────────────────────────────────────────────┘
Stripe: #4338ca | Tint: rgba(238, 242, 255, 0.5) | Badge: #eef2ff
```

| Message Type | Background | Border / Stripe | Text Color | Metadata / Timestamp |
| :--- | :--- | :--- | :--- | :--- |
| **User (Self)** | `#ffffff` (`surface-container-lowest`) | `border-surface-container-high/60` | `#1e1b19` (`text-on-surface`) | Timestamp: `text-on-surface-variant/70`<br>Checks: `text-primary` (`#152434`) |
| **Peer Human** | `#ffffff` (`surface-container-lowest`) | `border-surface-container-high/60` | `#1e1b19` (`text-on-surface`) | Name: `text-primary`, Role: `text-on-surface-variant` |
| **Permanent Agent** | Agent-specific soft tint (`bgTint`) | `4px` solid `accentColor` + cardBorder | `#1e1b19` (`text-on-surface`) | Name: `nameColor`, Badge: `badgeBg` + `badgeText` (`● PERMANENT`) |
| **Temporary Agent** | Agent-specific soft tint (`bgTint`) | `4px` solid `accentColor` + cardBorder | `#1e1b19` (`text-on-surface`) | Name: `nameColor`, Badge: `badgeBg` + `badgeText` (`● TEMPORARY`) |
| **Router Message** | `rgba(245, 245, 244, 0.7)` (Neutral Stone) | `4px` solid `#57534e` + `#d6d3d1` | `#1c1917` | Badge: `#e7e5e4` (`● ORCHESTRATOR`) |
| **Inline Activity Event**| `#faf2ee` (`surface-container-low`) | `border-surface-container` (`#f4ece8`)| `#1e1b19` (bold name) | Icon: `eventColor`, Badge: `text-on-surface-variant` |
| **Decision Card** | `#faf2ee` (`surface-container-low`) | `border-surface-container-high` | `#1e1b19` | Icon: `#9b4500` (`text-secondary`) |
| **Call Event** | `#faf2ee` (`surface-container-low`) | `border-surface-container` | `#1e1b19` | Icon: `#047857` (connected) / `#ba1a1a` (missed) |

---

## 10. Agent Color System (Master Agent Identity Matrix)

Every agent in Synapse possesses a **strictly mapped, stable visual identity** defined in [agentRegistry.js](./src/data/agentRegistry.js):

| Agent Key | Agent Name | Role / Function | Type | Accent (`accentColor`) | Border (`cardBorder`) | Background (`bgTint`) | Avatar Bg / Text | Dot Color | Badge Label |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `workspace-router` | Workspace Router | Background Orchestration | Router | `#57534e` (Stone 600) | `#d6d3d1` (Stone 300) | `rgba(245, 245, 244, 0.7)` | `#e7e5e4` / `#292524` | `#78716c` | `ORCHESTRATOR` |
| `backend-eng` | Backend Engineer | API & Systems Architecture | Permanent | `#4338ca` (Indigo 700) | `#c7d2fe` (Indigo 200) | `rgba(238, 242, 255, 0.5)` | `#e0e7ff` / `#3730a3` | `#4f46e5` | `PERMANENT` |
| `qa-agent` | QA Agent | Testing & Verification | Permanent | `#047857` (Emerald 700)| `#a7f3d0` (Emerald 200)| `rgba(236, 253, 245, 0.5)` | `#d1fae5` / `#065f46` | `#059669` | `PERMANENT` |
| `product-mgr` | Product Manager | Requirements & Scope | Permanent | `#b45309` (Amber 700) | `#fde68a` (Amber 200) | `rgba(254, 252, 232, 0.55)`| `#fef3c7` / `#92400e` | `#d97706` | `PERMANENT` |
| `security-agent` | Security Agent | Zero-Trust & Governance | Permanent | `#be123c` (Rose 700) | `#fecdd3` (Rose 200) | `rgba(255, 241, 242, 0.5)` | `#ffe4e6` / `#9f1239` | `#e11d48` | `PERMANENT` |
| `database-arch` | Database Architect | DB Design & Indexing | Temporary | `#0f766e` (Teal 700) | `#99f6e4` (Teal 200) | `rgba(240, 253, 250, 0.5)` | `#ccfbf1` / `#115e59` | `#0d9488` | `TEMPORARY` |
| `performance-analyst`| Performance Analyst| Latency & Flamegraphs | Temporary | `#6d28d9` (Violet 700) | `#ddd6fe` (Violet 200) | `rgba(245, 243, 255, 0.5)` | `#ede9fe` / `#5b21b6` | `#7c3aed` | `TEMPORARY` |
| `research-agent` | Research Agent | Market & Academic Research | Permanent | `#0369a1` (Sky 700) | `#bae6fd` (Sky 200) | `rgba(240, 249, 255, 0.5)` | `#e0f2fe` / `#075985` | `#0284c7` | `PERMANENT` |
| `content-strat` | Content Strategist | Narrative & Documentation | Permanent | `#c2410c` (Orange 700) | `#fed7aa` (Orange 200) | `rgba(255, 247, 237, 0.5)` | `#ffedd5` / `#9a3412` | `#ea580c` | `PERMANENT` |
| `market-analyst` | Market Analyst | Competitor Matrix | Temporary | `#a16207` (Yellow 700) | `#fef08a` (Yellow 200) | `rgba(254, 252, 232, 0.5)` | `#fef9c3` / `#854d0e` | `#ca8a04` | `TEMPORARY` |
| `frontend-eng` | Frontend Engineer | UI Rendering & Vitals | Permanent | `#0e7490` (Cyan 700) | `#a5f3fc` (Cyan 200) | `rgba(236, 254, 255, 0.5)` | `#cffafe` / `#155e75` | `#0891b2` | `PERMANENT` |
| `ux-designer` | UX Designer | Interaction Architecture | Permanent | `#a21caf` (Fuchsia 700)| `#f5d0fe` (Fuchsia 200)| `rgba(253, 244, 255, 0.5)` | `#fae8ff` / `#86198f` | `#c026d3` | `PERMANENT` |
| `design-systems` | Design Systems Agent | Tokens & Figma Parity | Permanent | `#1d4ed8` (Blue 700) | `#bfdbfe` (Blue 200) | `rgba(239, 246, 255, 0.5)` | `#dbeafe` / `#1e40af` | `#2563eb` | `PERMANENT` |
| `a11y-spec` | Accessibility Specialist| WCAG & Screen Readers | Temporary | `#4d7c0f` (Lime 700) | `#d9f99d` (Lime 200) | `rgba(247, 254, 231, 0.5)` | `#ecfccb` / `#3f6212` | `#65a30d` | `TEMPORARY` |
| `compliance-agent` | Compliance Agent | SOC2 & Audit Vault | Permanent | `#44403c` (Stone 700) | `#d6d3d1` (Stone 300) | `rgba(250, 250, 249, 0.6)` | `#e7e5e4` / `#292524` | `#57534e` | `PERMANENT` |
| `vuln-researcher` | Vulnerability Researcher| CVE Surface & Exploits | Temporary | `#b91c1c` (Red 700) | `#fecaca` (Red 200) | `rgba(254, 242, 242, 0.5)` | `#fee2e2` / `#991b1b` | `#dc2626` | `TEMPORARY` |

---

## 11. Router Agent Theme

The **Workspace Router** maintains a **neutral orchestration identity**, distinguishing it from specialist domain agents:

* **Icon:** `hub` (or `alt_route` in activity trace)
* **Avatar Container:** `#e7e5e4` background with `#292524` charcoal icon
* **Status Badge:** `ORCHESTRATOR` in `#e7e5e4` with `#44403c` text and `#d6d3d1` border
* **Indicator Dot:** Static `#78716c` or Pulsing `#10b981` (active)
* **Card Accent Stripe:** `#57534e` (Stone 600 neutral)
* **Card Tint:** `rgba(245, 245, 244, 0.7)` (Stone 50 subtle graphite tint)
* **Activity Trace Color:** `#57534e` neutral milestone node

---

## 12. Temporary Agent Colors & Lifecycle

> [!NOTE]
> **Implementation Status:** Multi-agent lifecycle state transitions, active orchestration dots, and MCP gateway tool execution are **target design tokens only** (not connected yet). Currently, `ALL_AGENTS` entries render as display-only templates.

Temporary specialists execute through a discrete 4-stage lifecycle:

```mermaid
stateDiagram-v2
    [*] --> Invoked: Router Evaluates Need
    Invoked --> Working: Specialist Active
    Working --> Completed: Returns Result & MCP Tools
    Completed --> Terminated: Session Ended
    Terminated --> [*]: Unmounted from Active Panel
```

### Color Mapping Across Lifecycle Stages
1. **Invoked State:** Compact inline event pill in conversation using agent's `accentColor` (e.g. `✦ Router invoked Database Architect · Temporary specialist · Working` with `#0f766e` Teal accent).
2. **Working State (Right Drawer):** Renders in `Active Specialists` section with `border-teal-200/60`, pulsing `#10b981` green dot, and `TEMPORARY` pill badge (`#f0fdfa` bg / `#0f766e` text).
3. **Completed State:** The agent card appears in the chat with full teal visual identity (`#0f766e` left stripe, `rgba(240, 253, 250, 0.5)` background).
4. **Historical Persistence:** When the session completes, a green completion pill is posted (`✓ Database Architect completed · Temporary session ended` with `#059669`). The temporary specialist is unmounted from the active panel, **but all historical messages in the chat strictly retain their unique teal styling and TEMPORARY badge**.

---

## 13. Status Color Inventory

| Status Concept | Code Color Token | HEX Equivalent | Where Used | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Active / Online** | `bg-emerald-500` / `ring-surface` | `#10b981` | Member avatar badges, header status | Pulsing or solid dot. |
| **Autonomous Working** | `bg-emerald-500 animate-pulse` | `#10b981` | "AI agents working..." floating bar, right drawer Router badge | Real-time orchestration indication. |
| **Idle** | `text-on-surface-variant/70` | `rgba(68, 71, 76, 0.7)`| Agent card subtext | Non-executing state. |
| **Connected (MCP)** | `bg-tertiary-fixed text-on-tertiary-fixed`| `#adf3b8` / `#00210b` | GitHub, PostgreSQL, Notion MCP chips | High-visibility mint pill. |
| **Permanent Member** | Agent Badge: `badgeBg` / `badgeText` | Palette dependent | Agent cards in drawer & chat | Accompanied by solid colored dot. |
| **Temporary Specialist**| Agent Badge: `badgeBg` / `badgeText` | Palette dependent | Specialist cards in drawer & chat | Accompanied by pulsing dot. |
| **Resolved / Approved**| `bg-emerald-100 text-emerald-800` | `#d1fae5` / `#065f46` | Decision cards, Proposal cards | Consensus reached. |
| **Unresolved / In Review**| `bg-surface-container text-on-surface-variant`| `#f4ece8` / `#44474c` | Decision cards | Action pending. |
| **Missed / Error** | `bg-error-container text-error` | `#ffdad6` / `#ba1a1a` | Missed call history, error states | High-contrast warning. |

---

## 14. Navigation Rail Colors & Controls

* **Rail Background:** `bg-surface-container-low` (`#faf2ee`)
* **Right Divider:** `border-r border-surface-container-high/60` (`#eee7e3` @ 60%)
* **Default Nav Icon:** `text-on-surface-variant` (`#44474c`)
* **Nav Icon Hover:** `hover:bg-surface-container-high hover:text-on-surface` (`#eee7e3` / `#1e1b19`)
* **Active Selected Nav Item:** `bg-primary text-on-primary rounded-xl shadow-sm` (`#152434` / `#ffffff`)
* **Notification Unread Badge:** `bg-secondary` (`#9b4500` terracotta dot)
* **Profile Avatar:** `bg-primary text-on-primary` (`#152434`), hover `group-hover:ring-2 group-hover:ring-secondary` (`#9b4500`)
* **Profile Status Dot:** `bg-tertiary-fixed` (`#adf3b8`) with `border-2 border-surface-container-low`

---

## 15. Tabs & Filters Color System

### Conversation Category Tabs (`All`, `Unread`, `Groups`, `Direct`)
* **Active Tab:** `bg-primary text-on-primary font-medium shadow-xs` (`#152434` / `#ffffff`)
* **Inactive Tab:** `bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface` (`#f4ece8` -> `#eee7e3`)
* **Radius:** `rounded-full` (Pill shape)

### Right Drawer Segmented Tabs (`Squad Info`, `AI Activity`, `Agents`)
* **Container Track:** `bg-surface-container` (`#f4ece8`), `rounded-lg`, `p-0.5`
* **Active Tab:** `bg-surface-container-lowest text-on-surface font-semibold shadow-xs` (`#ffffff` / `#1e1b19`)
* **Inactive Tab:** `text-on-surface-variant hover:text-on-surface`
* **Tab Accent Icons:** `insights` uses `text-primary`, `smart_toy` uses `text-secondary`
* **Radius:** `rounded-md` (6px)

---

## 16. Icon Color Hierarchy

| Hierarchy Level | Color Class | HEX Equivalent | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Icon** | `text-primary` | `#152434` | Conversation search, active nav items, activity timeline icons. |
| **Secondary Icon** | `text-secondary` | `#9b4500` | Decision card balance scales, warnings, AI Team header tab icon. |
| **Muted Icon** | `text-on-surface-variant` | `#44474c` | Close modal buttons, attachment `+`, microphone, phone/video action icons. |
| **Inverted Icon** | `text-on-primary` | `#ffffff` | Inside active navigation tiles, inside primary action buttons. |
| **Status Icon** | `text-emerald-500` / `text-error` | `#10b981` / `#ba1a1a` | Live connection pulses, missed call indicators. |
| **Agent Avatar Icon** | `avatarText` (from palette) | Agent Palette | Terminal icon (`#3730a3`), Flaky icon (`#065f46`), Schema icon (`#115e59`). |

---

## 17. Avatar Colors & Generation

1. **Human Teammates:**
   * **Container:** `bg-primary-container` (`#2b3a4a`) with `text-on-primary-container` (`#94a4b7`)
   * **Active Self Avatar:** `bg-primary text-on-primary` (`#152434` / `#ffffff`)
   * **Generation:** Two-letter monogram initials derived from the user's profile name (e.g. `TM` for Team Member).
2. **AI Agents:**
   * **Container:** Assigned strictly by agent ID through `getAgentVisualIdentity()` (e.g. `#e0e7ff` for Backend Engineer, `#ccfbf1` for Database Architect).
   * **Generation:** Static Material Symbol icon based on capability (`terminal`, `flaky`, `inventory_2`, `schema`, `hub`).
3. **Conversation / Group Avatars:**
   * **Emergency / Warning Squad:** `bg-primary text-on-primary` (`#152434`)
   * **Standard Squad:** `bg-surface-container-high text-primary` (`#eee7e3` / `#152434`)

---

## 18. Shadow & Elevation System

| Elevation Level | Class | CSS Specification | Components Using It |
| :--- | :--- | :--- | :--- |
| **Subtle Card Elevation** | `shadow-xs` | `0 1px 2px 0 rgba(0, 0, 0, 0.05)` | Message cards, active segmented tabs, category pills. |
| **Low Element Elevation** | `shadow-sm` | `0 1px 3px 0 rgba(0, 0, 0, 0.1)` | Active rail navigation tile, user profile button. |
| **Floating Action Pill** | `shadow-lg` | `0 10px 15px -3px rgba(0, 0, 0, 0.1)` | "New messages ↓" floating scroll button. |
| **Mobile Drawer Sheet** | `shadow-xl` | `0 20px 25px -5px rgba(0, 0, 0, 0.1)` | Right contextual panel on viewports `< 1280px`. |
| **Modal Dialog Elevation** | `shadow-2xl` | `0 25px 50px -12px rgba(0, 0, 0, 0.25)`| `ManageAgentPoolModal`, Security modal, Reasoning modal. |

---

## 19. Hover, Active & Focus States

| Component | Default State | Hover State | Active / Pressed | Focus State |
| :--- | :--- | :--- | :--- | :--- |
| **Conversation List Item** | Transparent / `#faf2ee` | `hover:bg-surface-container-low` | `bg-surface-container border-l-2 border-primary` | Outline none |
| **Action Icon Buttons** | Transparent | `hover:bg-surface-container hover:text-on-surface` | Scale 0.96 transition | None |
| **Message Composer** | `bg-surface-container-low` | `hover:bg-surface-container-low` | Focus within | `focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/20` |
| **Primary Buttons** | `bg-primary` | `hover:bg-primary-container` | Dim 10% | Ring 2px |
| **Pool Agent Card (Modal)**| `#ffffff` / `#faf2ee` | `hover:bg-surface-container` | Selected checkbox check | Border primary |
| **Scrollbar Thumb** | `#e0d8d5` | `hover:bg-[#c4c6cc]` | Dragging active | N/A |

---

## 20. Dark / Light Theme Support Analysis

* **Tailwind Configuration:** `darkMode: "class"` is declared in [tailwind.config.js](./tailwind.config.js#L7).
* **Current App Implementation:** **Light Theme Only** (`Anthropic Ivory Light / Cream Canvas`).
* **Dark Mode Status:** **Dark theme is NOT currently implemented** across the primary interface (no global theme toggle, no `dark:` classes in chat, sidebar, navigation, or contextual panel).
* **Multimedia Exception:** [GroupVideoCallStage.jsx](./src/components/GroupVideoCallStage.jsx) intentionally implements a localized dark environment (`bg-stone-900`, `text-white`, `border-stone-800`, `bg-stone-950/80`) to provide cinema-style immersion for video conferences and picture-in-picture mode.

---

## 21. Corner Radius & Shape System

| Token | Dimension | Applied To |
| :--- | :--- | :--- |
| `rounded-tr-xs` / `rounded-tl-xs` | `0.125rem` (2px) | Directional anchor points on chat bubbles |
| `rounded-md` | `0.375rem` (6px) | Segmented tab buttons in right drawer |
| `rounded-lg` | `0.5rem` (8px) | Search boxes, drawer tab track bar |
| `rounded-xl` | `0.75rem` (12px) | Conversation items, action buttons, agent avatars |
| `rounded-2xl` | `1rem` (16px) | Message cards, modals, composer form, panels |
| `rounded-full` | `9999px` | Category filter pills, status dots, human avatars |

---

## 22. Typography & Color Relationship

| Typography Token | Font Family | Size / Line Height | Color Token | Role |
| :--- | :--- | :--- | :--- | :--- |
| `font-headline-md` | Geist / Inter | `1.25rem` / `1.75rem` (500) | `text-on-surface` (`#1e1b19`) | Modal titles, view headers. |
| `font-headline-sm` | Geist / Inter | `1rem` / `1.5rem` (600) | `text-on-surface` (`#1e1b19`) | Chat group title, sender name. |
| `font-body-md` | Inter | `0.875rem` / `1.5rem` (400) | `text-on-surface` (`#1e1b19`) | Chat message text content. |
| `font-body-sm` | Inter | `0.75rem` / `1.25rem` (400) | `text-on-surface-variant` (`#44474c`) | Subtitles, descriptions, roles. |
| `font-label-md` | Inter | `0.8125rem` / `1.125rem` (500)| `text-primary` or `text-on-primary` | Button labels, drawer tab titles. |
| `font-label-sm` | Inter | `0.6875rem` / `1rem` (500) | `text-outline` (`#74777c`) | Uppercase section tracking titles. |
| `font-code-sm` | JetBrains Mono| `0.6875rem` / `1.125rem` (400)| `text-on-surface-variant/70` | Timestamps, telemetry tokens. |

---

## 23. Accessibility & Contrast Observations (WCAG 2.1)

| Color Pair | Foreground | Background | Contrast Ratio | WCAG Compliance | Observation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Primary text on Cream Canvas | `#1e1b19` | `#FAF9F5` | **15.2 : 1** | **Pass AAA** | Excellent contrast and legibility. |
| Primary text on White Card | `#1e1b19` | `#ffffff` | **16.1 : 1** | **Pass AAA** | Optimal reading experience. |
| Secondary text on White Card| `#44474c` | `#ffffff` | **8.4 : 1** | **Pass AAA** | Solid metadata legibility. |
| Backend Eng text on Indigo Tint| `#312e81` | `#eef2ff` | **10.8 : 1** | **Pass AAA** | Accessible agent header text. |
| QA Agent text on Emerald Tint| `#064e3b` | `#ecfdf5` | **11.4 : 1** | **Pass AAA** | Accessible agent header text. |
| Database Arch on Teal Tint | `#134e4a` | `#f0fdfa` | **9.6 : 1** | **Pass AAA** | Accessible agent header text. |
| **Muted metadata with 60% opacity**| `rgba(68, 71, 76, 0.6)`| `#faf2ee` | **3.8 : 1** | **Fail AA for <14pt** | Timestamps in low-contrast areas fall below 4.5:1. |
| **Scrollbar Thumb on Canvas**| `#e0d8d5` | `#fff8f5` | **1.3 : 1** | Informational | Intended to be non-intrusive. |

---

## 24. Duplicate & Inconsistent Colors Report

1. **Canvas Hex Variance:**
   * `index.css` & `tailwind.config.js` use `#fff8f5` (warm peach-cream).
   * Logo SVG & Specification specify `#FAF9F5` (true Anthropic Ivory cream).
2. **Online Status Dot Inconsistency:**
   * Members in chat list & drawer use `bg-emerald-500` (`#10b981`).
   * User profile indicator in [NavigationRail.jsx](./src/components/NavigationRail.jsx#L90) uses `bg-tertiary-fixed` (`#adf3b8`).
3. **Muted Text Opacities:**
   * In different components, muted text alternates between `text-on-surface-variant`, `text-on-surface-variant/80`, `text-on-surface-variant/70`, and `text-on-surface-variant/60`.
4. **Tailwind Config `borderRadius.full` Override:**
   * `tailwind.config.js` declares `"full": "0.75rem"` (12px), conflicting with standard Tailwind expectations (`9999px`).

---

## 25. Final Theme Token Table

| Category | Design Token | Exact Value | RGB / Alpha | Canonical Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Canvas** | `canvas-primary` | `#FAF9F5` | `250, 249, 245` | Global body, page backdrop, chat canvas. |
| **Canvas** | `canvas-secondary` | `#faf2ee` | `250, 242, 238` | Left navigation rail, search boxes. |
| **Surface** | `surface-card` | `#ffffff` | `255, 255, 255` | Chat message bubbles, modals, drawer, headers. |
| **Surface** | `surface-track` | `#f4ece8` | `244, 236, 232` | Segmented tab bar tracks, pill container backdrops. |
| **Text** | `text-primary` | `#1e1b19` | `30, 27, 25` | All body text, headings, chat message copy. |
| **Text** | `text-secondary` | `#44474c` | `68, 71, 76` | Role subtitles, timestamps, descriptions. |
| **Text** | `text-muted` | `#74777c` | `116, 119, 124` | Section uppercase tracking titles. |
| **Border** | `border-subtle` | `rgba(238, 231, 227, 0.6)`| `#eee7e3 @ 60%` | Card borders, column dividers, drawer border. |
| **Border** | `border-focus` | `rgba(21, 36, 52, 0.2)` | `#152434 @ 20%` | Interactive search and composer focus rings. |
| **Accent** | `accent-primary` | `#152434` | `21, 36, 52` | Primary buttons, active nav indicators, brand logos. |
| **Accent** | `accent-secondary`| `#9b4500` | `155, 69, 0` | Notification badges, warnings, secondary tools. |
| **Status** | `status-online` | `#10b981` | `16, 185, 129` | Live member and agent status indicator dots. |
| **Status** | `status-mcp` | `#adf3b8` | `173, 243, 184` | Connected MCP tool badges. |
| **Status** | `status-error` | `#ba1a1a` | `186, 26, 26` | Missed calls, destructive action hover states. |

---

## 26. Component → Color Map

| UI Component | Background | Text Color | Border Color | Accent / Indicator |
| :--- | :--- | :--- | :--- | :--- |
| **Global Rail** | `#faf2ee` (`surface-container-low`) | `#44474c` (`on-surface-variant`) | `#eee7e3` (`surface-container-high/60`)| `#152434` active tile, `#9b4500` badge |
| **Conversation List** | `#ffffff` (`surface-container-lowest`)| `#1e1b19` (`on-surface`) | `#eee7e3` (`surface-container-high/60`)| `#152434` (`border-l-2`) on selected |
| **Conversation Search**| `#faf2ee` (`surface-container-low`) | `#1e1b19` (`on-surface`) | `transparent` -> `#152434 @ 20%` | `#44474c` search icon |
| **Chat Column** | `#fff8f5` (`surface`) | `#1e1b19` (`on-surface`) | None | Canvas foundation |
| **Chat Header** | `#ffffff` (`surface-container-lowest`)| `#1e1b19` (`on-surface`) | `#eee7e3` (`surface-container-high/60`)| `#10b981` online dot |
| **Human Message (Self)**| `#ffffff` (`surface-container-lowest`)| `#1e1b19` (`on-surface`) | `#eee7e3` (`surface-container-high/60`)| `#152434` double-check mark |
| **Agent Card (Backend)**| `rgba(238, 242, 255, 0.5)` | `#1e1b19` body / `#312e81` name | `4px` left `#4338ca` + `#c7d2fe` card | `#4f46e5` dot, `#eef2ff` badge |
| **Agent Card (QA)** | `rgba(236, 253, 245, 0.5)` | `#1e1b19` body / `#064e3b` name | `4px` left `#047857` + `#a7f3d0` card | `#059669` dot, `#ecfdf5` badge |
| **Agent Card (Temp DB)**| `rgba(240, 253, 250, 0.5)` | `#1e1b19` body / `#134e4a` name | `4px` left `#0f766e` + `#99f6e4` card | `#0d9488` dot, `#f0fdfa` badge |
| **Router Indicator** | `#ffffff` pill | `#1e1b19` name / `#44474c` subtext | `#eee7e3` | `#10b981` pulsing dot |
| **Message Composer** | `#ffffff` bar / `#faf2ee` field | `#1e1b19` body | `#f4ece8` -> `#152434 @ 20%` ring | `#152434` send button |
| **Right Drawer Panel** | `#ffffff` (`surface-container-lowest`)| `#1e1b19` (`on-surface`) | `#eee7e3` (`border-l`) | Tab pill track `#f4ece8` |
| **Manage Agent Pool Modal**| `#ffffff` (`surface-container-lowest`)| `#1e1b19` (`on-surface`) | `#eee7e3` + `shadow-2xl` | `#152434` save button, agent colors |

---

## 27. Recommended Theme Improvements

| # | Current State | Problem | Recommended Improvement | Priority |
| :--- | :--- | :--- | :--- | :--- |
| **1** | Canvas is `#fff8f5` in CSS/Tailwind, but `#FAF9F5` in SVG logo & specification. | Slight pinkish-orange tone in `#fff8f5` deviates from Anthropic Ivory `#FAF9F5`. | Standardize `surface`, `background`, and `html, body` strictly to `#FAF9F5`. | **High** |
| **2** | Online indicators alternate between `bg-emerald-500` and `bg-tertiary-fixed` (`#adf3b8`). | Visual inconsistency between navigation rail profile and in-chat member statuses. | Standardize all online status dots to `bg-emerald-500` (`#10b981`). | **Medium** |
| **3** | Timestamps use opacity modifiers down to `text-on-surface-variant/60` (contrast ratio 3.8:1). | Sub-4.5:1 contrast fails WCAG AA on small 10px fonts on tinted card backgrounds. | Replace fractional opacities with solid `#44474c` or minimum 75% opacity (`text-on-surface-variant/75`). | **Medium** |
| **4** | Tailwind `borderRadius.full` is mapped to `0.75rem` (12px). | Breaks standard Tailwind assumption that `rounded-full` is a true circle/pill (`9999px`). | Remove `"full": "0.75rem"` from `tailwind.config.js` or rename to `"xl2"`. | **Low** |
| **5** | Spacing mixes custom `space-md`, `space-sm` with standard Tailwind `p-3`, `px-4`. | Minor token fragmentation across components. | Consolidate spacing into standard 4px Tailwind grid tokens (`p-3`, `p-4`, `space-y-3`). | **Low** |

---

## 28. WhatsApp-Grade Interaction & Empty State Tokens

### A. Message Status Tick Tokens
* **Single Sent Tick (✓)**: `text-on-surface-variant/60` (`rgba(68, 71, 76, 0.6)`) — Confirms local message sent and recorded in database.
* **Double Delivered Ticks (✓✓)**: `text-on-surface-variant/70` (`rgba(68, 71, 76, 0.7)`) — Confirms payload delivered to peer/squad members.
* **Double Blue Read Ticks (✓✓)**: `#3b82f6` (`blue-500`) / `#2563eb` (`blue-600`) — Confirms recipient opened and read the message.

### B. Message Context Menu (`MessageContextMenu.jsx`)
* **Menu Container**: `#18222d` (`bg-[#18222d]`) / `rgba(24, 34, 45, 0.98)` with `backdrop-blur-md`, `border border-white/10`, `shadow-2xl`, and rounded `1.25rem`.
* **Action Items**: `text-white/90 hover:bg-white/10 active:bg-white/15` with `14px` Geist/Inter font.
* **Destructive Action**: `text-red-400 hover:bg-red-500/10`.

### C. Workspace Empty States (`TasksWorkspace.jsx` & `FilesWorkspace.jsx`)
* **Hero Container**: `bg-surface-container-lowest/90` (`#ffffff`) with subtle 1px border `border-surface-container-high` and glass icon badge (`glass-icon-badge`).
* **Unconnected Service Banner**: `bg-surface-container-low` with dashed border `border-dashed border-surface-container-high` indicating `"Not connected yet"` status alongside disabled or honest next actions (`bg-surface-container text-on-surface-variant/60`).

