import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('SettingsWorkspace & Appearance Features Suite', async (t) => {
  const vite = await createServer({
    logLevel: 'silent',
    envFile: false,
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
    appType: 'custom'
  });

  try {
    const {
      default: SettingsWorkspace,
      THEME_PRESETS,
      ACCENT_PRESETS,
      DENSITY_PRESETS,
      BUBBLE_STYLES,
      CHIME_SOUNDS,
      WALLPAPER_PRESETS
    } = await vite.ssrLoadModule('/src/components/SettingsWorkspace.jsx');

    // 1. Verify Presets Constants Integrity
    await t.test('1. Appearance and Audio presets are defined with expected options', () => {
      assert.ok(Array.isArray(THEME_PRESETS) && THEME_PRESETS.length >= 5, 'Must have at least 5 theme presets');
      const themeIds = THEME_PRESETS.map(p => p.id);
      assert.ok(themeIds.includes('midnight-slate'), 'Must include midnight-slate');
      assert.ok(themeIds.includes('obsidian'), 'Must include obsidian');
      assert.ok(themeIds.includes('ivory-light'), 'Must include ivory-light');
      assert.ok(themeIds.includes('cyber'), 'Must include cyber');
      assert.ok(themeIds.includes('amethyst'), 'Must include amethyst');

      assert.ok(Array.isArray(ACCENT_PRESETS) && ACCENT_PRESETS.length >= 5, 'Must have at least 5 accent presets');
      const accentIds = ACCENT_PRESETS.map(a => a.id);
      assert.ok(accentIds.includes('amber'), 'Must include amber');
      assert.ok(accentIds.includes('blue'), 'Must include blue');
      assert.ok(accentIds.includes('emerald'), 'Must include emerald');
      assert.ok(accentIds.includes('violet'), 'Must include violet');
      assert.ok(accentIds.includes('rose'), 'Must include rose');

      assert.ok(Array.isArray(BUBBLE_STYLES) && BUBBLE_STYLES.length >= 3, 'Must have 3 bubble styles');
      const bubbleIds = BUBBLE_STYLES.map(b => b.id);
      assert.ok(bubbleIds.includes('modern') && bubbleIds.includes('sharp') && bubbleIds.includes('glass'));

      assert.ok(Array.isArray(CHIME_SOUNDS) && CHIME_SOUNDS.length >= 3, 'Must have chime sounds');
      assert.ok(Array.isArray(WALLPAPER_PRESETS) && WALLPAPER_PRESETS.length >= 8, 'Must have 8 wallpaper presets');
    });

    // 2. Render SettingsWorkspace for Appearance
    await t.test('2. Renders Appearance & UI Theme view cleanly', () => {
      const html = renderToString(React.createElement(SettingsWorkspace, { initialSection: 'appearance' }));
      assert.ok(html.includes('Appearance &amp; UI Theme') || html.includes('Appearance & UI Theme'), 'Must contain Appearance title');
      assert.ok(html.includes('Workspace Color Theme'), 'Must contain Workspace Color Theme');
      assert.ok(html.includes('Accent Color Highlight'), 'Must contain Accent Color Highlight');
      assert.ok(html.includes('Chat Bubble Geometry'), 'Must contain Chat Bubble Geometry');
      assert.ok(html.includes('Interface Density'), 'Must contain Interface Density');
      assert.ok(html.includes('Live Stream Appearance Preview'), 'Must render live preview card');
    });

    // 3. Navigation Sections Check
    await t.test('3. Master menu lists all updated functional sections', () => {
      const html = renderToString(React.createElement(SettingsWorkspace, {}));
      assert.ok(html.includes('Chats &amp; Wallpapers') || html.includes('Chats & Wallpapers'));
      assert.ok(html.includes('Storage &amp; Data') || html.includes('Storage & Data'));
      assert.ok(html.includes('Notifications &amp; Audio') || html.includes('Notifications & Audio'));
      assert.ok(html.includes('MCP &amp; Tools Gateways') || html.includes('MCP & Tools Gateways'));
      assert.ok(html.includes('AI &amp; Agents') || html.includes('AI & Agents'));
      assert.ok(html.includes('Activity &amp; Audit Logs') || html.includes('Activity & Audit Logs'));
      assert.ok(html.includes('Linked Devices'));
      assert.ok(html.includes('Help &amp; System Health') || html.includes('Help & System Health'));
    });
  } finally {
    await vite.close();
  }
});
