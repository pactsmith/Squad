import { useState } from 'react';
import { authStore, DEFAULT_PERSONAS } from '../data/authStore';

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Staff Systems Eng');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim()) {
      setErrorMsg('Please enter your work email.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      if (mode === 'signin') {
        const res = authStore.login(email, password);
        setIsLoading(false);
        if (res.success) {
          onAuthenticated?.(res.user);
        }
      } else {
        if (!name.trim()) {
          setIsLoading(false);
          setErrorMsg('Please enter your full name.');
          return;
        }
        const res = authStore.register({ email, password, name, roleTitle });
        setIsLoading(false);
        if (res.success) {
          onAuthenticated?.(res.user);
        }
      }
    }, 350);
  };

  const handleSelectPersona = (persona) => {
    authStore.switchPersona(persona.id);
    onAuthenticated?.(persona);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 bg-[#FAF9F5] text-on-surface overflow-hidden">
      {/* Background Vector Doodle Overlay */}
      <div className="chat-doodle-bg absolute inset-0 opacity-[0.06] pointer-events-none" />

      {/* Ambient Radial Gradient Glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-secondary/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      {/* Main Glassmorphic Container */}
      <div className="relative z-10 w-full max-w-[460px] bg-white/85 backdrop-blur-2xl rounded-3xl border border-white/90 shadow-[0_24px_60px_rgba(21,36,52,0.08)] p-6 sm:p-8 space-y-6 transition-all">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl glass-icon-badge text-primary flex items-center justify-center shadow-md">
            <svg className="drop-shadow-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="34" height="34" fill="none">
              <rect width="32" height="32" rx="8" fill="#152434"/>
              <circle cx="11" cy="11" r="3.5" fill="#FAF9F5"/>
              <circle cx="21" cy="11" r="3" stroke="#FAF9F5" strokeWidth="1.5" strokeDasharray="2 2"/>
              <circle cx="16" cy="21" r="3.5" fill="#FAF9F5" fillOpacity="0.85"/>
              <path d="M12.5 13.5L14.5 18.5M19.5 13.5L17.5 18.5M13.5 11H18" stroke="#FAF9F5" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-on-surface font-headline-md">
              Synapse Workspace
            </h1>
            <p className="text-xs text-on-surface-variant font-medium mt-1">
              Invisible AI Background Multi-Agent Orchestration
            </p>
          </div>
        </div>

        {/* Tab Switcher: Sign In vs Register */}
        <div className="grid grid-cols-2 p-1 bg-surface-container-low rounded-xl border border-surface-container-high/80">
          <button
            type="button"
            onClick={() => { setMode('signin'); setErrorMsg(''); }}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              mode === 'signin'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setErrorMsg(''); }}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              mode === 'register'
                ? 'bg-surface-container-lowest text-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Auth Error Notice */}
        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200/80 text-red-700 text-xs flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-on-surface-variant">
                    badge
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Priyan Sharma"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Engineering Title / Job Role
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-on-surface-variant">
                    work
                  </span>
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g. Staff AI Researcher"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1">
              Work Email
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-on-surface-variant">
                alternate_email
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@synapse.ai"
                className="w-full pl-9 pr-3 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1">
              Password
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-on-surface-variant">
                lock
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-10 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-2 text-on-surface-variant hover:text-on-surface focus:outline-none"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-semibold shadow-md hover:bg-primary/95 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="material-symbols-outlined text-[16px] animate-spin">
                  progress_activity
                </span>
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <span>{mode === 'signin' ? 'Sign In to Workspace' : 'Create & Enter Workspace'}</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="border-t border-surface-container-high/90 w-full" />
          <span className="bg-white/85 px-3 text-[11px] font-medium text-on-surface-variant/80 uppercase tracking-wider">
            Or test with RBAC Personas
          </span>
        </div>

        {/* 1-Click Persona Quick-Switch Grid */}
        <div className="space-y-2">
          <p className="text-[11px] text-on-surface-variant/80 text-center font-medium">
            Click any seeded persona to test immediate permission hierarchy:
          </p>
          <div className="grid grid-cols-1 gap-2">
            {DEFAULT_PERSONAS.slice(0, 3).map((persona) => {
              const isOwner = persona.defaultSquadRole === 'owner';
              const isAdmin = persona.defaultSquadRole === 'admin';
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => handleSelectPersona(persona)}
                  className="w-full p-2.5 rounded-xl border border-surface-container-high bg-surface-container-lowest/80 hover:bg-surface-container-lowest hover:border-primary/40 transition-all flex items-center justify-between text-left group shadow-2xs hover:shadow-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-xs flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                      {persona.avatar}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-on-surface group-hover:text-primary transition-colors">
                          {persona.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            isOwner
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : isAdmin
                              ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {isOwner ? '👑 Owner' : isAdmin ? '🛡️ Admin' : '👤 Member'}
                        </span>
                      </div>
                      <p className="text-[10px] text-on-surface-variant">
                        {persona.role} · {persona.tagline}
                      </p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant group-hover:text-primary group-hover:translate-x-0.5 transition-all">
                    chevron_right
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center pt-1 border-t border-surface-container-high/60">
          <p className="text-[10px] text-on-surface-variant">
            Connected to Supabase PostgreSQL <span className="font-code-sm text-primary">outbmonhyuxstqgcgnix</span>
          </p>
        </div>

      </div>
    </div>
  );
}
