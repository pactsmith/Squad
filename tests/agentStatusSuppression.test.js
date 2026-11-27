import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isAgentMessage,
  normalizeStatusText,
  STATUS_ONLY_VALUES,
  isAgentStatusOnlyMessage,
  filterVisibleChatMessages
} from '../src/data/messageUtils.js';

test('Agent Status Message Suppression Suite', async (t) => {
  await t.test('1. Status text normalization handles prefixes, brackets, markdown, emojis, and punctuation', () => {
    assert.equal(normalizeStatusText('pass'), 'pass');
    assert.equal(normalizeStatusText('PASS'), 'pass');
    assert.equal(normalizeStatusText('[QA Agent]: pass'), 'pass');
    assert.equal(normalizeStatusText('[Tech Lead]: pass.'), 'pass');
    assert.equal(normalizeStatusText('QA Agent: pass!'), 'pass');
    assert.equal(normalizeStatusText('**pass**'), 'pass');
    assert.equal(normalizeStatusText('✅ task completed'), 'task completed');
    assert.equal(normalizeStatusText('Status: completed'), 'completed');
    assert.equal(normalizeStatusText('Result: success'), 'success');
    assert.equal(normalizeStatusText('✓ passed'), 'passed');
    assert.equal(normalizeStatusText('  [Product Manager]:  completed  '), 'completed');
  });

  await t.test('2. Status-only values set includes all common execution success indicators', () => {
    assert.ok(STATUS_ONLY_VALUES.has('pass'));
    assert.ok(STATUS_ONLY_VALUES.has('passed'));
    assert.ok(STATUS_ONLY_VALUES.has('success'));
    assert.ok(STATUS_ONLY_VALUES.has('successful'));
    assert.ok(STATUS_ONLY_VALUES.has('completed'));
    assert.ok(STATUS_ONLY_VALUES.has('task completed'));
    assert.ok(STATUS_ONLY_VALUES.has('task complete'));
    assert.ok(STATUS_ONLY_VALUES.has('done'));
    assert.ok(STATUS_ONLY_VALUES.has('ok'));
    assert.ok(STATUS_ONLY_VALUES.has('run completed'));
    assert.ok(STATUS_ONLY_VALUES.has('execution completed'));
    assert.ok(STATUS_ONLY_VALUES.has('workflow completed'));
  });

  await t.test('3. Detects agent messages across all agent identities and metadata formats', () => {
    // Explicit isAgent
    assert.ok(isAgentMessage({ isAgent: true, text: 'pass' }));
    assert.ok(isAgentMessage({ is_agent: true, text: 'pass' }));

    // By agentId / agent_id
    assert.ok(isAgentMessage({ agentId: 'qa-agent', text: 'pass' }));
    assert.ok(isAgentMessage({ agent_id: 'tech-lead', text: 'pass' }));
    assert.ok(isAgentMessage({ agentId: 'product-mgr', text: 'pass' }));

    // By senderId prefix or message id prefix
    assert.ok(isAgentMessage({ senderId: 'agent-custom-1', text: 'pass' }));
    assert.ok(isAgentMessage({ id: 'agent-qa-agent-msg-1', text: 'pass' }));

    // By known agent sender names
    assert.ok(isAgentMessage({ sender: 'QA Agent', text: 'pass' }));
    assert.ok(isAgentMessage({ sender: 'Tech Lead', text: 'pass' }));
    assert.ok(isAgentMessage({ sender: 'Product Manager', text: 'pass' }));
    assert.ok(isAgentMessage({ sender: 'Workspace Router', text: 'pass' }));
    assert.ok(isAgentMessage({ role: 'Autonomous Specialist', text: 'pass' }));

    // Human messages must NOT be classified as agent messages
    assert.equal(isAgentMessage({ sender: 'Alice', isSelf: true, text: 'pass' }), false);
    assert.equal(isAgentMessage({ sender: 'Bob', senderId: 'user-bob', role: 'Developer', text: 'pass' }), false);
    assert.equal(isAgentMessage(null), false);
  });

  await t.test('4. Hides status-only agent messages for all agents', () => {
    // QA Agent pass
    assert.ok(isAgentStatusOnlyMessage({
      id: 'm-qa-1',
      isAgent: true,
      agentId: 'qa-agent',
      sender: 'QA Agent',
      text: '[QA Agent]: pass'
    }));
    assert.ok(isAgentStatusOnlyMessage({
      id: 'm-qa-2',
      isAgent: true,
      agentId: 'qa-agent',
      sender: 'QA Agent',
      text: 'pass'
    }));

    // Tech Lead pass
    assert.ok(isAgentStatusOnlyMessage({
      id: 'm-tl-1',
      isAgent: true,
      agentId: 'tech-lead',
      sender: 'Tech Lead',
      text: '[Tech Lead]: pass'
    }));

    // Product Manager completed
    assert.ok(isAgentStatusOnlyMessage({
      id: 'm-pm-1',
      isAgent: true,
      agentId: 'product-mgr',
      sender: 'Product Manager',
      text: 'task completed'
    }));

    // Backend Engineer success
    assert.ok(isAgentStatusOnlyMessage({
      id: 'm-be-1',
      isAgent: true,
      agentId: 'backend-eng',
      sender: 'Backend Engineer',
      text: 'success'
    }));

    // Database Architect passed
    assert.ok(isAgentStatusOnlyMessage({
      id: 'm-da-1',
      isAgent: true,
      agentId: 'database-arch',
      sender: 'Database Architect',
      text: 'passed'
    }));

    // Any agent with emoji or status prefix
    assert.ok(isAgentStatusOnlyMessage({
      id: 'm-gen-1',
      isAgent: true,
      sender: 'Custom Agent',
      text: '✅ completed'
    }));
  });

  await t.test('5. Meaningful agent responses are preserved and NEVER hidden', () => {
    // Code review results
    assert.equal(isAgentStatusOnlyMessage({
      isAgent: true,
      sender: 'Tech Lead',
      text: 'Code review results: Found 2 missing null checks in authService.js'
    }), false);

    // Bug reports
    assert.equal(isAgentStatusOnlyMessage({
      isAgent: true,
      sender: 'QA Agent',
      text: 'Bug report: Button does not respond to clicks when offline.'
    }), false);

    // Testing summaries
    assert.equal(isAgentStatusOnlyMessage({
      isAgent: true,
      sender: 'QA Agent',
      text: 'Testing summary: 18 unit tests passed, 0 failed in 1.25s.'
    }), false);

    // Suggestions
    assert.equal(isAgentStatusOnlyMessage({
      isAgent: true,
      sender: 'Tech Lead',
      text: 'Suggestion: We should add a composite index on (squad_id, created_at).'
    }), false);

    // Explanations
    assert.equal(isAgentStatusOnlyMessage({
      isAgent: true,
      sender: 'Product Manager',
      text: 'Explanation: The PRD requires user onboarding before squad creation.'
    }), false);

    // Errors and failure reports
    assert.equal(isAgentStatusOnlyMessage({
      isAgent: true,
      sender: 'QA Agent',
      text: 'Failed: 2 regression tests broke after the migration.'
    }), false);
    assert.equal(isAgentStatusOnlyMessage({
      isAgent: true,
      sender: 'Backend Engineer',
      text: 'Error: Database connection pool exhausted.'
    }), false);

    // Interactive actions requiring sign-off
    assert.equal(isAgentStatusOnlyMessage({
      isAgent: true,
      sender: 'Tech Lead',
      text: 'pass',
      pendingAction: { tool_name: 'github_merge_pr', risk_level: 'High' }
    }), false);
  });

  await t.test('6. Human messages are never suppressed, even if text is "pass" or "ok"', () => {
    const humanPass = {
      id: 'm-human-1',
      sender: 'Raghav',
      senderId: 'user-1',
      isSelf: true,
      isAgent: false,
      text: 'pass'
    };
    assert.equal(isAgentStatusOnlyMessage(humanPass), false);

    const teammateOk = {
      id: 'm-human-2',
      sender: 'Sarah',
      senderId: 'user-2',
      isSelf: false,
      isAgent: false,
      role: 'Frontend Engineer',
      text: 'ok'
    };
    assert.equal(isAgentStatusOnlyMessage(teammateOk), false);
  });

  await t.test('7. filterVisibleChatMessages cleanly strips status-only messages from chat stream', () => {
    const conversation = [
      { id: '1', sender: 'Raghav', text: '@qa-agent Please run sanity check', isAgent: false },
      { id: '2', sender: 'QA Agent', text: '[QA Agent]: pass', isAgent: true, agentId: 'qa-agent' },
      { id: '3', sender: 'Tech Lead', text: 'Reviewed the PR, looks good to merge.', isAgent: true, agentId: 'tech-lead' },
      { id: '4', sender: 'Product Manager', text: 'task completed', isAgent: true, agentId: 'product-mgr' },
      { id: '5', sender: 'QA Agent', text: 'Testing summary: All 45 regression suites passed.', isAgent: true, agentId: 'qa-agent' }
    ];

    const visible = filterVisibleChatMessages(conversation);

    assert.equal(visible.length, 3);
    assert.deepEqual(visible.map(m => m.id), ['1', '3', '5']);
    assert.equal(visible[0].text, '@qa-agent Please run sanity check');
    assert.equal(visible[1].text, 'Reviewed the PR, looks good to merge.');
    assert.equal(visible[2].text, 'Testing summary: All 45 regression suites passed.');
  });
});
