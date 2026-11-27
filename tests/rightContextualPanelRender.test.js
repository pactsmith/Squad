import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('RightContextualPanel renders cleanly for all tabs (info, activity, agents)', async (t) => {
  const vite = await createServer({
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
    appType: 'custom'
  });

  try {
    const { default: RightContextualPanel } = await vite.ssrLoadModule('/src/components/RightContextualPanel.jsx');
    const { chatStore } = await vite.ssrLoadModule('/src/data/chatStore.js');

    const dummyChat = {
      id: 'test-squad-1',
      title: 'Engineering Core',
      description: 'Core engineering squad',
      type: 'group',
      icon: 'terminal',
      createdBy: 'Tech Lead',
      createdAt: '2026-11-27',
      humans: [
        { id: 'user-1', name: 'Raghav', role: 'Engineer', isSelf: true }
      ],
      permanentAgentIds: ['tech-lead', 'qa-agent'],
      temporaryAgents: [],
      activities: [],
      tools: []
    };

    // 1. Test Info tab ("i" button)
    await t.test('1. Renders Info tab ("i" button) without crashing', () => {
      const html = renderToString(
        React.createElement(RightContextualPanel, {
          chat: dummyChat,
          isOpen: true,
          activeTab: 'info',
          setActiveTab: () => {},
          onClose: () => {},
          onOpenManagePool: () => {},
          onAddHumanMember: () => {},
          onStartCall: () => {}
        })
      );
      assert.ok(html.includes('Engineering Core'), 'Must contain chat title');
      assert.ok(html.includes('Human Members'), 'Must contain members section');
    });

    // 2. Test AI Team tab ("AI Team" button)
    await t.test('2. Renders AI Team tab ("AI Team" button) without crashing', () => {
      const html = renderToString(
        React.createElement(RightContextualPanel, {
          chat: dummyChat,
          isOpen: true,
          activeTab: 'agents',
          setActiveTab: () => {},
          onClose: () => {},
          onOpenManagePool: () => {},
          onAddHumanMember: () => {},
          onStartCall: () => {}
        })
      );
      assert.ok(html.includes('AI AGENTS'), 'Must contain AI agents header');
      assert.ok(html.includes('Workspace Router'), 'Must contain Workspace Router');
      assert.ok(html.includes('QA Agent') || html.includes('Tech Lead'), 'Must contain assigned agents');
    });

    // 3. Test Activity tab ("Activity" / "Action" button)
    await t.test('3. Renders Activity tab ("Activity" button) without crashing', () => {
      const html = renderToString(
        React.createElement(RightContextualPanel, {
          chat: dummyChat,
          isOpen: true,
          activeTab: 'activity',
          setActiveTab: () => {},
          onClose: () => {},
          onOpenManagePool: () => {},
          onAddHumanMember: () => {},
          onStartCall: () => {}
        })
      );
      assert.ok(html.includes('AI Activity Timeline'), 'Must contain Activity timeline header');
    });
  } finally {
    await vite.close();
  }
});
