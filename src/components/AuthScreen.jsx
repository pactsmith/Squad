import { useState } from 'react';
import { authStore, DEFAULT_PERSONAS } from '../data/authStore';

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'register'
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Staff Systems Eng');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showDemoLogins, setShowDemoLogins] = useState(false);

  const handleFillDemo = (persona) => {
    setEmail(persona.username || persona.email);
    setPassword('synapse2026!');
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'signin') {
      if (!email.trim()) {
        setErrorMsg('Please enter your work email or @username.');
        return;
      }
      if (!password.trim()) {
        setErrorMsg('Please enter your password.');
        return;
      }

      setIsLoading(true);
      try {
        const res = await authStore.login(email.trim(), password);
        setIsLoading(false);
        if (res.success) {
          onAuthenticated?.(res.user);
        } else {
          setErrorMsg(res.error || 'Invalid credentials or user not found.');
        }
      } catch (err) {
        setIsLoading(false);
        setErrorMsg('An unexpected error occurred. Please try again.');
      }
    } else {
      if (!name.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (!username.trim()) {
        setErrorMsg('Please choose a unique @username.');
        return;
      }
      if (!email.trim()) {
        setErrorMsg('Please enter your work email.');
        return;
      }
      if (!password.trim()) {
        setErrorMsg('Please choose a secure password.');
        return;
      }

      setIsLoading(true);
      try {
        const res = await authStore.register({
          email: email.trim(),
          username: username.trim(),
          password,
          name: name.trim(),
          roleTitle: roleTitle.trim()
        });
        setIsLoading(false);
        if (res.success) {
          onAuthenticated?.(res.user);
        } else {
          setErrorMsg(res.error || 'Registration failed.');
        }
      } catch (err) {
        setIsLoading(false);
        setErrorMsg('An unexpected error occurred. Please try again.');
      }
    }
  };

  const handleSelectPersona = (persona) => {
    authStore.switchPersona(persona.id);
    onAuthenticated?.(persona);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-surface text-on-surface overflow-x-hidden">
      {/* Background Vector Doodle Overlay */}
      <div className="chat-doodle-bg absolute inset-0 opacity-[0.05] pointer-events-none" />

      {/* Ambient Radial Gradient Glows */}
      <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-secondary/10 blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-primary/10 blur-[100px] pointer-events-none" />

      {/* Main Dual-Column Showcase Container */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* LEFT COLUMN: Brand Hero & Architectural Showcase (Hidden on small mobile, visible on lg) */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between space-y-8 pr-4">
          <div className="space-y-4">
            {/* Logo Badge */}
            <div className="inline-flex items-center gap-3 px-3.5 py-1.5 rounded-2xl bg-surface-container-low border border-surface-container-high/80 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-xs">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="20" height="20" fill="none">
                  <rect width="32" height="32" rx="8" fill="#152434"/>
                  <circle cx="11" cy="11" r="3.5" fill="#FAF9F5"/>
                  <circle cx="21" cy="11" r="3" stroke="#FAF9F5" strokeWidth="1.5" strokeDasharray="2 2"/>
                  <circle cx="16" cy="21" r="3.5" fill="#FAF9F5" fillOpacity="0.85"/>
                  <path d="M12.5 13.5L14.5 18.5M19.5 13.5L17.5 18.5M13.5 11H18" stroke="#FAF9F5" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
              </div>
              <div>
                <span className="text-xs font-bold text-primary tracking-wide uppercase font-headline-sm">
                  Synapse Orchestration
                </span>
                <span className="block text-[10px] text-on-surface-variant font-medium">
                  v2.4 GA Production
                </span>
              </div>
            </div>

            <h1 className="text-3xl xl:text-4xl font-bold tracking-tight text-on-surface font-headline-md leading-[1.15]">
              Human-Agent Collaboration, <span className="text-primary font-extrabold underline decoration-secondary decoration-2 underline-offset-4">Invisible Background AI</span>.
            </h1>

            <p className="text-xs xl:text-sm text-on-surface-variant leading-relaxed font-body-md">
              A WhatsApp-grade engineering workspace combining clean team conversations with background multi-agent routing, dynamic specialist invokers, and cryptographic human sign-off safety gates.
            </p>
          </div>

          {/* Three Feature Highlight Pills */}
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-surface-container-lowest/90 border border-surface-container-high/80 shadow-xs flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-[19px]">chat_bubble</span>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-on-surface">Clean Human-First Chat</h4>
                <p className="text-[11px] text-on-surface-variant leading-normal">
                  Zero raw chain-of-thought dumps. Conversational Intelligence silently evaluates tone, intent, and seriousness.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-lowest/90 border border-surface-container-high/80 shadow-xs flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-[19px]">hub</span>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-on-surface">Dual-Layer AI Orchestrator</h4>
                <p className="text-[11px] text-on-surface-variant leading-normal">
                  Permanent squads coordinate with on-demand specialists (Data Architect, Vuln Researcher) with automatic output consolidation.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-lowest/90 border border-surface-container-high/80 shadow-xs flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-[19px]">verified_user</span>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-on-surface">Role-Based Access Control (RBAC)</h4>
                <p className="text-[11px] text-on-surface-variant leading-normal">
                  👑 Owner danger zone authority, 🛡️ Admin workforce controls, and 👤 Member task execution with human-in-the-loop gates.
                </p>
              </div>
            </div>
          </div>

          {/* Infrastructure Footer Pill */}
          <div className="p-3 bg-surface-container-low rounded-xl border border-surface-container-high/80 flex items-center justify-between text-[11px] font-code-sm text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>PostgreSQL 17.11 (Supabase)</span>
            </div>
            <span className="font-semibold text-primary">Mumbai Central</span>
          </div>
        </div>

        {/* RIGHT COLUMN: Authentication & 1-Click Role Access Card */}
        <div className="lg:col-span-7 w-full max-w-[500px] mx-auto bg-white/90 backdrop-blur-2xl rounded-3xl border border-white/90 shadow-[0_24px_60px_rgba(21,36,52,0.08)] p-6 sm:p-8 space-y-6">
          
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden flex-col items-center text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-[24px]">hub</span>
            </div>
            <h2 className="text-xl font-bold text-on-surface font-headline-md">
              Synapse Workspace
            </h2>
            <p className="text-xs text-on-surface-variant">
              Invisible AI Background Multi-Agent Orchestration
            </p>
          </div>

          {/* Tab Switcher: Sign In vs Create Account */}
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
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Full Name *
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
                      placeholder="e.g. Raghav Patidar"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Unique Username * <span className="text-[10px] text-on-surface-variant font-normal">(Used by teammates to add you to squads)</span>
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-primary">
                      alternate_email
                    </span>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      placeholder="e.g. raghav"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all font-code-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Engineering Role / Job Title
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-on-surface-variant">
                      work
                    </span>
                    <input
                      type="text"
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      placeholder="e.g. Full Stack Engineer"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-on-surface">
                  {mode === 'signin' ? 'Email or @Username *' : 'Work Email *'}
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => handleFillDemo(DEFAULT_PERSONAS[0])}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Auto-Fill Demo
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-on-surface-variant">
                  {mode === 'signin' ? 'person' : 'mail'}
                </span>
                <input
                  type={mode === 'signin' ? 'text' : 'email'}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'signin' ? 'raghav or raghav@synapse.ai' : 'name@company.com'}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-surface-container-low rounded-xl border border-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Password *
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
                  <span>Verifying credentials...</span>
                </>
              ) : (
                <>
                  <span>{mode === 'signin' ? 'Sign In to Workspace' : 'Create & Launch Squad'}</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </>
              )}
            </button>
          </form>

          {/* Collapsible Developer Demo Accounts */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowDemoLogins(!showDemoLogins)}
              className="w-full py-1.5 text-center text-[11px] text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center gap-1 font-medium"
            >
              <span>{showDemoLogins ? 'Hide Seeded Demo Personas' : 'Explore with Seeded Demo Accounts'}</span>
              <span className="material-symbols-outlined text-[14px]">
                {showDemoLogins ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {showDemoLogins && (
              <div className="mt-2.5 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="grid grid-cols-1 gap-1.5">
                  {DEFAULT_PERSONAS.slice(0, 3).map((persona) => {
                    const isOwner = persona.defaultSquadRole === 'owner';
                    const isAdmin = persona.defaultSquadRole === 'admin';
                    return (
                      <button
                        key={persona.id}
                        type="button"
                        onClick={() => handleSelectPersona(persona)}
                        className="w-full p-2 rounded-xl border border-surface-container-high bg-surface-container-lowest hover:border-primary/40 hover:shadow-xs transition-all flex items-center justify-between text-left group"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                            {persona.avatar}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-on-surface group-hover:text-primary transition-colors">
                                {persona.name}
                              </span>
                              <span className="text-[10px] text-on-surface-variant font-code-sm">
                                @{persona.username || persona.name.toLowerCase().split(' ')[0]}
                              </span>
                              <span
                                className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${
                                  isOwner
                                    ? 'bg-amber-100 text-amber-800'
                                    : isAdmin
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {isOwner ? 'Owner' : isAdmin ? 'Admin' : 'Member'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="material-symbols-outlined text-[15px] text-on-surface-variant group-hover:text-primary transition-all">
                          login
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer Security Notice */}
          <div className="text-center pt-2 border-t border-surface-container-high/60 flex items-center justify-center gap-2 text-[10px] text-on-surface-variant">
            <span className="material-symbols-outlined text-[14px] text-emerald-600">lock</span>
            <span>Zero-Retention Enclave · Cryptographically Audited</span>
          </div>

        </div>

      </div>
    </div>
  );
}
