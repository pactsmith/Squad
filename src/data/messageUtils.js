// Message and Agent Status Display Filtering Utilities for SquadChat
// Suppresses status-only agent execution messages (e.g. "[QA Agent]: pass", "completed", "success")
// from the chat timeline while preserving meaningful reports, explanations, code reviews, and errors.

const SENDER_TO_AGENT_ID = {
  'Tech Lead': 'tech-lead',
  'Backend Engineer': 'backend-eng',
  'QA Agent': 'qa-agent',
  'Product Manager': 'product-mgr',
  'Security Agent': 'security-agent',
  'Database Architect': 'database-arch',
  'Workspace Router': 'workspace-router'
};

/**
 * Normalizes status text by stripping:
 * 1. Brackets like [QA Agent]: or [Tech Lead]
 * 2. Prefix labels like "QA Agent:", "Status:", "Result:", "Execution:"
 * 3. Leading emojis, checkmarks, bullets, dashes, markdown formatting
 * 4. Trailing punctuation, markdown, and whitespace
 * 5. Case normalization to lowercase
 */
export function normalizeStatusText(rawText) {
  if (typeof rawText !== 'string') return '';
  let text = rawText.trim();

  // Strip leading agent tags such as "[QA Agent]:", "[Tech Lead]:", "[qa-agent]"
  text = text.replace(/^\[[^\]\r\n]+\]\s*:?\s*/i, '').trim();

  // Strip leading sender or status labels such as "QA Agent:", "Status:", "Execution:", "Result:"
  text = text.replace(/^(?:status|execution|result|state|[a-z0-9_\-\s]+agent|[a-z0-9_\-\s]+lead|[a-z0-9_\-\s]+manager)\s*:\s*/i, '').trim();

  // Strip leading emojis, symbols, checkmarks, dashes, markdown markers
  text = text.replace(/^[✓✔✅✦•\-\s*#_`~]+/, '').trim();

  // Strip trailing punctuation, markdown markers, and whitespace
  text = text.replace(/[.!?:\;\s*#_`~]+$/, '').trim();

  return text.toLowerCase();
}

/**
 * Set of exact status-only indicators representing successful execution or pass status.
 * Meaningful responses (testing summaries with counts/details, explanations, bug reports,
 * code reviews, suggestions, failures, and errors) are NOT in this set.
 */
export const STATUS_ONLY_VALUES = new Set([
  'pass',
  'passed',
  'success',
  'successful',
  'completed',
  'complete',
  'task completed',
  'task complete',
  'done',
  'ok',
  'finished',
  'all passed',
  'all tests passed',
  'tests passed',
  'test passed',
  'check passed',
  'checks passed',
  'run completed',
  'run successful',
  'execution completed',
  'execution successful',
  'workflow completed',
  'action completed',
  'action successful',
  'status: pass',
  'status: passed',
  'status: completed',
  'status: success'
]);

/**
 * Determine if a message originates from an AI agent.
 */
export function isAgentMessage(msg) {
  if (!msg) return false;
  // If explicitly flagged as human self-message, not an agent
  if (msg.isSelf && !msg.isAgent && !msg.is_agent) return false;

  return Boolean(
    msg.isAgent ||
    msg.is_agent ||
    msg.agentId ||
    msg.agent_id ||
    msg.role === 'Autonomous Specialist' ||
    msg.role_title === 'Autonomous Specialist' ||
    (typeof msg.senderId === 'string' && msg.senderId.startsWith('agent-')) ||
    (typeof msg.id === 'string' && msg.id.startsWith('agent-')) ||
    (typeof msg.sender === 'string' && (
      Boolean(SENDER_TO_AGENT_ID[msg.sender]) ||
      msg.sender.toLowerCase().endsWith(' agent') ||
      msg.sender.toLowerCase() === 'workspace router'
    )) ||
    (typeof msg.senderName === 'string' && (
      Boolean(SENDER_TO_AGENT_ID[msg.senderName]) ||
      msg.senderName.toLowerCase().endsWith(' agent') ||
      msg.senderName.toLowerCase() === 'workspace router'
    ))
  );
}

/**
 * Evaluates whether an agent message is a status-only notification that should be
 * hidden from the chat conversation UI.
 *
 * Requirements met:
 * 1. Hides status-only responses ("pass", "success", "passed", "completed", "task completed", etc.).
 * 2. Applies to all agents (QA Agent, Tech Lead, Product Manager, etc.).
 * 3. Suppresses card, reactions, and dismiss buttons completely.
 * 4. Preserves meaningful agent responses (reviews, bugs, test metrics, explanations, errors).
 * 5. Does not mutate or delete messages from the database.
 */
export function isAgentStatusOnlyMessage(msg) {
  if (!msg) return false;

  // Only agent messages can be status-only agent messages
  if (!isAgentMessage(msg)) return false;

  // Keep interactive actions (e.g. MCP sign-off cards) visible
  if (msg.pendingAction || msg.actionRequired) return false;

  // Keep custom non-standard card types visible (decision-card, proposal-card, etc.)
  if (msg.type && msg.type !== 'message' && msg.type !== 'agent') return false;

  const rawText = msg.text || '';
  if (!rawText.trim()) return false;

  const normalized = normalizeStatusText(rawText);
  return STATUS_ONLY_VALUES.has(normalized);
}

/**
 * Filter an array of messages to only those that should be visible in the chat UI.
 */
export function filterVisibleChatMessages(messages) {
  if (!Array.isArray(messages)) return [];
  return messages.filter((m) => m && !isAgentStatusOnlyMessage(m));
}
