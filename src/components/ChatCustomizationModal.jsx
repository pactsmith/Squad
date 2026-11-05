import React from 'react';
import { useThemePreferences, THEME_PRESETS, DEFAULT_THEME_PREFERENCES } from '../data/chatStore';

export default function ChatCustomizationModal({ isOpen, onClose }) {
  const { preferences, themePreset, updatePreferences, resetPreferences } = useThemePreferences();

  if (!isOpen) return null;

  const currentTheme = THEME_PRESETS[preferences.theme] || THEME_PRESETS.ivory;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/45 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-surface-container-lowest rounded-3xl shadow-2xl border border-surface-container-high overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customization-title"
      >
        {/* MODAL HEADER */}
        <header className="px-6 py-4.5 border-b border-surface-container flex items-center justify-between gap-4 bg-surface-container-low/40 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[24px]">palette</span>
            </div>
            <div className="min-w-0">
              <h2 id="customization-title" className="font-headline-sm text-headline-sm font-semibold text-on-surface truncate">
                Chat Appearance & Customization
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                Personalize theme canvas, font density, and Human vs. AI visual differentiation.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors focus-visible:outline-none"
            aria-label="Close customization modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </header>

        {/* MODAL BODY (SCROLLABLE) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-7 no-scrollbar">

          {/* 1. THEME PALETTE ENGINE */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-headline-sm text-label-lg font-semibold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[18px]">format_paint</span>
                  Theme Color Palette
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Select your primary chat canvas environment and color mood.
                </p>
              </div>
              <span className="font-code-sm text-code-sm text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-lg">
                Active: <strong className="text-primary font-semibold">{currentTheme.name}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {Object.values(THEME_PRESETS).map((t) => {
                const isSelected = preferences.theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => updatePreferences({ theme: t.id })}
                    className={`text-left p-3.5 rounded-2xl border transition-all relative flex flex-col justify-between group cursor-pointer ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/25 bg-surface-container-low shadow-sm'
                        : 'border-surface-container-high/80 bg-surface-container-lowest hover:border-outline hover:bg-surface-container-low/30'
                    }`}
                  >
                    <div>
                      {/* Color Preview Swatch */}
                      <div 
                        className="w-full h-16 rounded-xl border border-black/10 shadow-xs mb-3 flex items-center justify-center p-2 relative overflow-hidden"
                        style={{ backgroundColor: t.canvasBg }}
                      >
                        {/* Mini swatch chips */}
                        <div className="flex items-center gap-1.5 z-10">
                          <span 
                            className="w-5 h-5 rounded-full border border-black/10 shadow-xs" 
                            style={{ backgroundColor: t.surfaceBg }}
                            title="Surface"
                          />
                          <span 
                            className="w-5 h-5 rounded-full border border-black/10 shadow-xs" 
                            style={{ backgroundColor: t.accentColor }}
                            title="Accent"
                          />
                          <span 
                            className="w-5 h-5 rounded-full border border-black/10 shadow-xs" 
                            style={{ backgroundColor: t.textPrimary }}
                            title="Primary Text"
                          />
                        </div>
                        {isSelected && (
                          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-xs">
                            <span className="material-symbols-outlined text-[14px]">check</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-headline-sm text-body-md font-semibold text-on-surface">
                          {t.name}
                        </span>
                        <span className="text-[10px] font-code-sm px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant">
                          {t.tag}
                        </span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2 leading-snug">
                        {t.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. DENSITY & FONT SIZE CONTROLS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1 border-t border-surface-container">
            {/* DENSITY */}
            <div>
              <h3 className="font-headline-sm text-label-md font-semibold text-on-surface mb-1 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[18px]">density_medium</span>
                Chat Density
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-3">
                Adjust vertical spacing between telemetry and messages.
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => updatePreferences({ density: 'comfortable' })}
                  className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                    preferences.density === 'comfortable'
                      ? 'border-primary ring-2 ring-primary/20 bg-surface-container-low text-primary font-medium'
                      : 'border-surface-container-high bg-surface-container-lowest text-on-surface-variant hover:border-outline'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">view_agenda</span>
                  <div className="text-left">
                    <div className="text-body-sm font-semibold">Comfortable</div>
                    <div className="text-[11px] text-on-surface-variant">Spacious reading (Default)</div>
                  </div>
                </button>

                <button
                  onClick={() => updatePreferences({ density: 'compact' })}
                  className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                    preferences.density === 'compact'
                      ? 'border-primary ring-2 ring-primary/20 bg-surface-container-low text-primary font-medium'
                      : 'border-surface-container-high bg-surface-container-lowest text-on-surface-variant hover:border-outline'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">view_compact</span>
                  <div className="text-left">
                    <div className="text-body-sm font-semibold">Compact</div>
                    <div className="text-[11px] text-on-surface-variant">Dense telemetry view</div>
                  </div>
                </button>
              </div>
            </div>

            {/* FONT SCALE */}
            <div>
              <h3 className="font-headline-sm text-label-md font-semibold text-on-surface mb-1 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[18px]">format_size</span>
                Font Scale
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-3">
                Choose text sizing across messages and code blocks.
              </p>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'small', label: 'Small', size: '13px', sample: 'Aa' },
                  { id: 'medium', label: 'Medium', size: '14px', sample: 'Aa' },
                  { id: 'large', label: 'Large', size: '16px', sample: 'Aa' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => updatePreferences({ fontSize: f.id })}
                    className={`py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer ${
                      preferences.fontSize === f.id
                        ? 'border-primary ring-2 ring-primary/20 bg-surface-container-low text-primary font-semibold'
                        : 'border-surface-container-high bg-surface-container-lowest text-on-surface-variant hover:border-outline'
                    }`}
                  >
                    <div className="font-bold mb-0.5" style={{ fontSize: f.size }}>{f.sample}</div>
                    <div className="text-body-sm">{f.label}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. WALLPAPER CANVAS PATTERNS */}
          <div className="pt-1 border-t border-surface-container">
            <h3 className="font-headline-sm text-label-md font-semibold text-on-surface mb-1 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[18px]">texture</span>
              Background Canvas Pattern
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-3">
              Add subtle texture behind the chat conversation stream.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'clean', name: 'Minimal Clean', icon: 'crop_square', desc: 'Solid canvas, no overlay' },
                { id: 'grid', name: 'Subtle Grid', icon: 'grid_4x4', desc: 'Engineering blueprint grid' },
                { id: 'dots', name: 'Soft Dotted', icon: 'grain', desc: 'Modern dot matrix texture' }
              ].map((w) => (
                <button
                  key={w.id}
                  onClick={() => updatePreferences({ wallpaper: w.id })}
                  className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                    preferences.wallpaper === w.id
                      ? 'border-primary ring-2 ring-primary/20 bg-surface-container-low'
                      : 'border-surface-container-high bg-surface-container-lowest hover:border-outline'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[20px] mt-0.5 ${preferences.wallpaper === w.id ? 'text-primary' : 'text-on-surface-variant'}`}>
                    {w.icon}
                  </span>
                  <div>
                    <div className="text-body-sm font-semibold text-on-surface">{w.name}</div>
                    <div className="text-[11px] text-on-surface-variant">{w.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 4. LIVE INTERACTIVE PREVIEW BOX */}
          <div className="pt-2 border-t border-surface-container">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-code-sm text-code-sm uppercase tracking-wider text-on-surface-variant font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Preview · Real-Time Bubble Differentiation
              </h3>
              <span className="font-code-sm text-[11px] text-on-surface-variant">
                Theme: {currentTheme.name} · Font: {preferences.fontSize} · {preferences.density}
              </span>
            </div>

            {/* LIVE PREVIEW CANVAS */}
            <div 
              className={`rounded-2xl p-4 sm:p-5 border border-surface-container shadow-inner relative overflow-hidden transition-all ${
                preferences.wallpaper === 'grid' ? 'chat-pattern-grid' : preferences.wallpaper === 'dots' ? 'chat-pattern-dots' : ''
              }`}
              style={{
                backgroundColor: currentTheme.canvasBg,
                color: currentTheme.textPrimary
              }}
            >
              <div className={`space-y-3 max-w-xl mx-auto ${preferences.density === 'compact' ? 'space-y-2' : 'space-y-3.5'}`}>
                
                {/* PREVIEW: HUMAN MEMBER MESSAGE */}
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-xs border border-surface-container">
                    AS
                  </div>
                  <div 
                    className="flex-1 bg-surface-container-lowest rounded-2xl rounded-tl-xs p-3 shadow-xs border border-surface-container-high/70"
                    style={{
                      fontSize: preferences.fontSize === 'small' ? '13px' : preferences.fontSize === 'large' ? '16px' : '14px',
                      backgroundColor: currentTheme.cardBg,
                      borderColor: currentTheme.borderColor
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-primary" style={{ color: currentTheme.textPrimary }}>
                          Aman Sharma
                        </span>
                        <span className="text-[11px] text-on-surface-variant" style={{ color: currentTheme.textSecondary }}>
                          (Staff Systems Eng)
                        </span>
                      </div>
                      <span className="font-code-sm text-[11px] text-on-surface-variant" style={{ color: currentTheme.textSecondary }}>
                        12:40 PM
                      </span>
                    </div>
                    <p className="leading-relaxed">
                      We observed a 14,000 pkg/sec peak from telemetry ingress. Can we verify the database hypertable compression?
                    </p>
                  </div>
                </div>

                {/* PREVIEW: AI AGENT MESSAGE */}
                <div className="flex items-start gap-2.5">
                  <div 
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-xs"
                    style={{ backgroundColor: '#EEF2FF', color: '#3730A3' }}
                  >
                    <span className="material-symbols-outlined text-[16px]">terminal</span>
                  </div>
                  <div 
                    className="flex-1 rounded-2xl rounded-tl-xs p-3 shadow-xs border border-surface-container-high/70 transition-all"
                    style={{
                      borderLeftWidth: '3.5px',
                      borderLeftColor: '#3730A3',
                      backgroundColor: currentTheme.cardBg,
                      borderColor: currentTheme.borderColor,
                      fontSize: preferences.fontSize === 'small' ? '13px' : preferences.fontSize === 'large' ? '16px' : '14px'
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold" style={{ color: '#312E81' }}>
                          Backend Engineer
                        </span>
                        <span className="text-[11px] text-on-surface-variant" style={{ color: currentTheme.textSecondary }}>
                          (API & systems)
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F4F2EC] text-[#3730A3] border border-[#E0DED4] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#4338CA]" />
                          PERMANENT AGENT
                        </span>
                      </div>
                      <span className="font-code-sm text-[11px] text-on-surface-variant" style={{ color: currentTheme.textSecondary }}>
                        12:42 PM
                      </span>
                    </div>
                    <p className="leading-relaxed">
                      Ingest buffer pool sustains up to 18,500 pkg/sec with 50ms window batching. TimescaleDB hypertable partition configured.
                    </p>
                    <div className="mt-2 pt-1.5 border-t border-surface-container flex items-center gap-1 text-[11px] font-code-sm text-on-surface-variant" style={{ color: currentTheme.textSecondary }}>
                      <span className="material-symbols-outlined text-[12px] text-primary">extension</span>
                      <span>Used PostgreSQL MCP (hypertable_compression_explain)</span>
                    </div>
                  </div>
                </div>

                {/* PREVIEW: SELF HUMAN MESSAGE */}
                <div className="flex justify-end">
                  <div 
                    className="max-w-[85%] rounded-2xl rounded-tr-xs p-3 shadow-xs border transition-all"
                    style={{
                      backgroundColor: currentTheme.humanSelfBg,
                      borderColor: currentTheme.humanSelfBorder,
                      fontSize: preferences.fontSize === 'small' ? '13px' : preferences.fontSize === 'large' ? '16px' : '14px'
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold" style={{ color: currentTheme.textPrimary }}>
                          You (Sachin Varma)
                        </span>
                        <span className="px-1.5 py-0.2 rounded text-[10px] bg-primary/10 text-primary font-semibold">
                          Self
                        </span>
                      </div>
                      <span className="font-code-sm text-[11px] text-on-surface-variant" style={{ color: currentTheme.textSecondary }}>
                        12:45 PM
                      </span>
                    </div>
                    <p className="leading-relaxed">
                      Approved. Let's proceed with the zero-downtime partition schema rollout.
                    </p>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>

        {/* MODAL FOOTER */}
        <footer className="px-6 py-4 border-t border-surface-container flex items-center justify-between gap-3 bg-surface-container-low/40 flex-shrink-0 flex-wrap">
          <button
            onClick={() => resetPreferences()}
            className="px-3.5 py-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high font-label-md text-body-sm flex items-center gap-1.5 transition-colors focus-visible:outline-none"
          >
            <span className="material-symbols-outlined text-[18px]">restart_alt</span>
            <span>Reset to Default</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container font-label-md text-body-sm font-semibold flex items-center gap-1.5 shadow-sm transition-colors focus-visible:outline-none"
          >
            <span className="material-symbols-outlined text-[18px]">check</span>
            <span>Apply & Close</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
