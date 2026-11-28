import { useState } from 'react';
import { authStore } from '../data/authStore';
import PipCompanion from './PipCompanion';

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'register'
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Software Engineer');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [focusedField, setFocusedField] = useState(null);
  const [authSuccess, setAuthSuccess] = useState(false);

  const activeTextLength =
    focusedField === 'name' ? name.length
    : focusedField === 'username' ? username.length
    : focusedField === 'role' ? roleTitle.length
    : focusedField === 'email' ? email.length
    : focusedField === 'password' ? password.length
    : 0;

  const validate = () => {
    const errors = {};
    if (mode === 'signin') {
      if (!email.trim()) {
        errors.email = 'Enter your work email or @username';
      }
      if (!password) {
        errors.password = 'Enter your password';
      }
    } else {
      if (!name.trim()) {
        errors.name = 'Full name is required';
      }
      if (!username.trim()) {
        errors.username = 'Choose a unique username';
      } else if (!/^[a-z0-9_]{3,30}$/.test(username.trim())) {
        errors.username = '3-30 letters, numbers, or underscores';
      }
      if (!email.trim()) {
        errors.email = 'Work email is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errors.email = 'Enter a valid email address';
      }
      if (!password) {
        errors.password = 'Password is required';
      } else if (password.length < 6) {
        errors.password = 'Password must be at least 6 characters';
      }
    }
    return errors;
  };

  const handleFieldChange = (field, setter) => (e) => {
    setter(e.target.value);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    if (mode === 'signin') {
      setIsLoading(true);
      try {
        const res = await authStore.login(email.trim(), password);
        setIsLoading(false);
        if (res.success) {
          setAuthSuccess(true);
          onAuthenticated?.(res.user);
        } else {
          setErrorMsg(res.error || 'Invalid credentials or user not found.');
        }
      } catch (err) {
        setIsLoading(false);
        setErrorMsg('An unexpected error occurred. Please try again.');
      }
    } else {
      setIsLoading(true);
      try {
        const res = await authStore.register({
          email: email.trim(),
          username: username.trim(),
          password,
          name: name.trim(),
          roleTitle: roleTitle.trim() || 'Software Engineer'
        });
        setIsLoading(false);
        if (res.success) {
          setAuthSuccess(true);
          onAuthenticated?.(res.user);
        } else if (res.needsEmailConfirmation) {
          setInfoMsg(res.message);
          setMode('signin');
          setPassword('');
        } else {
          setErrorMsg(res.error || 'Registration failed.');
        }
      } catch (err) {
        setIsLoading(false);
        setErrorMsg('An unexpected error occurred. Please try again.');
      }
    }
  };

  const submitContent = isLoading ? (
    <>
      <span className="material-symbols-outlined text-[16px] animate-spin motion-reduce:animate-none">
        progress_activity
      </span>
      <span>Verifying…</span>
    </>
  ) : (
    <>
      <span>{mode === 'signin' ? 'Sign In to Workspace' : 'Launch Squad'}</span>
      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
    </>
  );

  return (
    <div className="app-obsidian relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-gradient-to-b from-[var(--lp-sky-0)] via-[var(--lp-sky-1)] to-[var(--lp-bg)] text-[var(--lp-ink)] overflow-x-hidden">
      {/* Subtle pixel sky backdrop elements */}
      <div className="lp-dot-grid lp-dot-grid-layer opacity-45" />
      <div className="lp-hero-aura opacity-45" />

      {/* Pixel stars layer */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="12%" y="15%" width="4" height="4" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="28%" y="22%" width="3" height="3" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="45%" y="12%" width="4" height="4" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="68%" y="18%" width="3" height="3" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="85%" y="26%" width="4" height="4" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="22%" y="58%" width="3" height="3" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="76%" y="65%" width="4" height="4" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="90%" y="48%" width="3" height="3" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="15%" y="78%" width="4" height="4" fill="#f6f6f4" shapeRendering="crispEdges" />
        <rect x="58%" y="82%" width="3" height="3" fill="#f6f6f4" shapeRendering="crispEdges" />
      </svg>

      {/* Main Centered Authentication Card with Pip perched at top-right edge */}
      <div className="relative z-10 w-full max-w-[460px] mx-auto mt-16 sm:mt-20">
        <div className="relative z-10 w-full lp-rv-card rounded-2xl border p-6 pt-8 sm:p-8 sm:pt-9">
          <div className="absolute right-5 sm:right-6 -top-[82px] z-20 pointer-events-none">
            <PipCompanion
              focusedField={focusedField}
              textLength={activeTextLength}
              isPasswordHidden={!showPassword}
              hasError={Boolean(errorMsg || Object.keys(fieldErrors).length > 0)}
              isLoading={isLoading}
              isSuccess={authSuccess}
            />
          </div>

          {/* Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--lp-ink)] font-headline-md">
              Squad Workspace
            </h1>
            <p className="text-xs text-[var(--lp-muted)] mt-1 max-w-xs font-body-sm leading-relaxed">
              Autonomous multi-agent orchestration with human governance
            </p>
          </div>

        {/* Tab Switcher: Sign In vs Create Account */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 p-1 mb-5 bg-[var(--lp-sunken)] rounded-xl border border-[var(--lp-line)]"
        >
          <button
            type="button"
            role="tab"
            id="tab-signin"
            aria-selected={mode === 'signin'}
            aria-controls="auth-form"
            onClick={() => {
              setMode('signin');
              setErrorMsg('');
              setInfoMsg('');
              setFieldErrors({});
            }}
            disabled={isLoading}
            className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] active:scale-[0.99] motion-reduce:active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed ${mode === 'signin'
              ? 'bg-[var(--lp-raised-2)] text-[var(--lp-ink)] shadow-xs border border-[var(--lp-line-2)]'
              : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised)]'
              }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            id="tab-register"
            aria-selected={mode === 'register'}
            aria-controls="auth-form"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
              setInfoMsg('');
              setFieldErrors({});
            }}
            disabled={isLoading}
            className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] active:scale-[0.99] motion-reduce:active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed ${mode === 'register'
              ? 'bg-[var(--lp-raised-2)] text-[var(--lp-ink)] shadow-xs border border-[var(--lp-line-2)]'
              : 'text-[var(--lp-muted)] hover:text-[var(--lp-ink)] hover:bg-[var(--lp-raised)]'
              }`}
          >
            Create Account
          </button>
        </div>

        {/* Global Status Notices */}
        {infoMsg && (
          <div
            role="status"
            className="mb-4 px-3.5 py-2.5 rounded-xl bg-[var(--lp-ok)]/15 border border-[var(--lp-ok)]/40 text-[var(--lp-ink)] text-xs flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px] text-[var(--lp-ok)] flex-shrink-0">
              check_circle
            </span>
            <span className="font-medium">{infoMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="mb-4 px-3.5 py-2.5 rounded-xl bg-[var(--lp-danger)]/15 border border-[var(--lp-danger)]/40 text-[var(--lp-ink)] text-xs flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px] text-[var(--lp-danger)] flex-shrink-0">
              error
            </span>
            <span className="font-medium">{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form id="auth-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[var(--lp-ink)] mb-1">
                  Full Name <span className="text-[var(--lp-danger)]">*</span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-[var(--lp-muted)] pointer-events-none">
                    badge
                  </span>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    disabled={isLoading}
                    value={name}
                    onChange={handleFieldChange('name', setName)}
                    onFocus={() => setFocusedField('name')}
                    onBlur={() => setFocusedField((prev) => (prev === 'name' ? null : prev))}
                    placeholder="Ada Lovelace"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                    className={`w-full pl-9 pr-3 py-2 text-xs bg-[var(--lp-sunken)] rounded-xl border text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] focus:bg-[var(--lp-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)]/40 focus:border-[var(--lp-agent)] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${fieldErrors.name
                      ? 'border-[var(--lp-danger)]'
                      : 'border-[var(--lp-line)] hover:border-[var(--lp-line-strong)]'
                      }`}
                  />
                </div>
                {fieldErrors.name && (
                  <p id="name-error" role="alert" className="text-[11px] text-[var(--lp-danger)] font-medium flex items-center gap-1 mt-1">
                    <span className="material-symbols-outlined text-[14px]">error</span>
                    <span>{fieldErrors.name}</span>
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-username" className="block text-xs font-semibold text-[var(--lp-ink)]">
                    Unique Username <span className="text-[var(--lp-danger)]">*</span>
                  </label>
                  <span className="text-[10px] text-[var(--lp-muted)] font-normal">teammates add you with this</span>
                </div>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-[var(--lp-agent)] pointer-events-none">
                    alternate_email
                  </span>
                  <input
                    id="auth-username"
                    type="text"
                    required
                    disabled={isLoading}
                    value={username}
                    onChange={handleFieldChange('username', (val) =>
                      setUsername(val.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                    )}
                    onFocus={() => setFocusedField('username')}
                    onBlur={() => setFocusedField((prev) => (prev === 'username' ? null : prev))}
                    placeholder="username"
                    aria-invalid={Boolean(fieldErrors.username)}
                    aria-describedby={fieldErrors.username ? 'username-error' : undefined}
                    className={`w-full pl-9 pr-3 py-2 text-xs bg-[var(--lp-sunken)] rounded-xl border text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] focus:bg-[var(--lp-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)]/40 focus:border-[var(--lp-agent)] transition-colors duration-150 font-mono disabled:opacity-50 disabled:cursor-not-allowed ${fieldErrors.username
                      ? 'border-[var(--lp-danger)]'
                      : 'border-[var(--lp-line)] hover:border-[var(--lp-line-strong)]'
                      }`}
                  />
                </div>
                {fieldErrors.username && (
                  <p id="username-error" role="alert" className="text-[11px] text-[var(--lp-danger)] font-medium flex items-center gap-1 mt-1">
                    <span className="material-symbols-outlined text-[14px]">error</span>
                    <span>{fieldErrors.username}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="auth-role" className="block text-xs font-semibold text-[var(--lp-ink)] mb-1">
                  Engineering Role
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-[var(--lp-muted)] pointer-events-none">
                    work
                  </span>
                  <input
                    id="auth-role"
                    type="text"
                    disabled={isLoading}
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    onFocus={() => setFocusedField('role')}
                    onBlur={() => setFocusedField((prev) => (prev === 'role' ? null : prev))}
                    placeholder="e.g. Full Stack Engineer"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--lp-sunken)] rounded-xl border border-[var(--lp-line)] hover:border-[var(--lp-line-strong)] text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] focus:bg-[var(--lp-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)]/40 focus:border-[var(--lp-agent)] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[var(--lp-ink)] mb-1">
              {mode === 'signin' ? 'Email or @Username' : 'Work Email'}{' '}
              <span className="text-[var(--lp-danger)]">*</span>
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-[var(--lp-muted)] pointer-events-none">
                {mode === 'signin' ? 'person' : 'mail'}
              </span>
              <input
                id="auth-email"
                type={mode === 'signin' ? 'text' : 'email'}
                required
                disabled={isLoading}
                value={email}
                onChange={handleFieldChange('email', setEmail)}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField((prev) => (prev === 'email' ? null : prev))}
                placeholder={mode === 'signin' ? 'you@company.com or @username' : 'you@company.com'}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                className={`w-full pl-9 pr-3 py-2 text-xs bg-[var(--lp-sunken)] rounded-xl border text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] focus:bg-[var(--lp-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)]/40 focus:border-[var(--lp-agent)] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${fieldErrors.email
                  ? 'border-[var(--lp-danger)]'
                  : 'border-[var(--lp-line)] hover:border-[var(--lp-line-strong)]'
                  }`}
              />
            </div>
            {fieldErrors.email && (
              <p id="email-error" role="alert" className="text-[11px] text-[var(--lp-danger)] font-medium flex items-center gap-1 mt-1">
                <span className="material-symbols-outlined text-[14px]">error</span>
                <span>{fieldErrors.email}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-[var(--lp-ink)] mb-1">
              Password <span className="text-[var(--lp-danger)]">*</span>
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-[var(--lp-muted)] pointer-events-none">
                lock
              </span>
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                disabled={isLoading}
                value={password}
                onChange={handleFieldChange('password', setPassword)}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField((prev) => (prev === 'password' ? null : prev))}
                placeholder="••••••••••••"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                className={`w-full pl-9 pr-10 py-2 text-xs bg-[var(--lp-sunken)] rounded-xl border text-[var(--lp-ink)] placeholder:text-[var(--lp-faint)] focus:bg-[var(--lp-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--lp-agent)]/40 focus:border-[var(--lp-agent)] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${fieldErrors.password
                  ? 'border-[var(--lp-danger)]'
                  : 'border-[var(--lp-line)] hover:border-[var(--lp-line-strong)]'
                  }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-2 text-[var(--lp-muted)] hover:text-[var(--lp-ink)] active:scale-95 motion-reduce:active:scale-100 transition-colors duration-150 rounded p-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--lp-agent)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {fieldErrors.password && (
              <p id="password-error" role="alert" className="text-[11px] text-[var(--lp-danger)] font-medium flex items-center gap-1 mt-1">
                <span className="material-symbols-outlined text-[14px]">error</span>
                <span>{fieldErrors.password}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-[var(--lp-agent)] text-[var(--lp-on-agent)] hover:bg-[var(--lp-agent-2)] active:scale-[0.99] motion-reduce:active:scale-100 text-xs font-semibold shadow-md transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-agent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lp-bg)] whitespace-nowrap"
          >
            {submitContent}
          </button>
        </form>

        {/* Footer Security Badge */}
        <div className="pt-4 mt-6 border-t border-[var(--lp-line)] flex items-center justify-center gap-2 text-[11px] text-[var(--lp-muted)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-ok)]" />
          <span>Authenticated via Supabase Auth & PostgreSQL</span>
        </div>
        </div>
      </div>
    </div>
  );
}
