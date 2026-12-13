import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, Sparkles, Ticket, UserCheck } from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';

interface AuthPageProps {
  onLogin: (payload: { email: string; password: string }) => Promise<void>;
  onRegister: (payload: { name: string; email: string; password: string }) => Promise<void>;
}

export function AuthPage({ onLogin, onRegister }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailInvalid =
    Boolean(touched.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordInvalid = Boolean(touched.password) && password.length < 6;
  const nameInvalid = mode === 'register' && Boolean(touched.name) && name.trim().length < 2;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });
    setError(null);

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length < 6 ||
      (mode === 'register' && name.trim().length < 2)
    ) {
      setError('Please complete all required fields accurately.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin({ email: email.trim(), password });
      } else {
        await onRegister({ name: name.trim(), email: email.trim(), password });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setError(null);
    setSubmitting(true);
    try {
      await onLogin({ email: demoEmail, password: demoPassword });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span className="block font-display text-lg font-bold leading-none">EventHub</span>
            <span className="block text-[11px] text-[var(--text-secondary)]">
              Live Ticketing Studio
            </span>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid w-full grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Hero Showcase */}
          <section className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-400">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Atomic Seat Locking · Real-Time Availability</span>
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl leading-[1.1]">
              Discover unforgettable live events,{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
                booked in seconds.
              </span>
            </h1>

            <p className="text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
              Browse concerts, tech summits, championship sports, and Broadway theatre with
              instant ticket confirmation, digital QR passes, and zero-friction cancellations
              before showtime.
            </p>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 pt-2">
              <div className="surface-card rounded-2xl p-4 space-y-1">
                <Lock className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                <p className="text-sm font-bold">Zero Overselling</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  SQLite WAL atomic seat transactions protect every ticket.
                </p>
              </div>
              <div className="surface-card rounded-2xl p-4 space-y-1">
                <Ticket className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <p className="text-sm font-bold">Instant E-Tickets</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Price-locked confirmations with printable digital passes.
                </p>
              </div>
              <div className="surface-card rounded-2xl p-4 space-y-1">
                <ShieldCheck className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <p className="text-sm font-bold">Admin Suite</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Create events, edit pricing, and release extra seats live.
                </p>
              </div>
            </div>
          </section>

          {/* Right Auth Form Card */}
          <section className="lg:col-span-6 lg:pl-8">
            <div className="surface-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
              <div role="tablist" aria-label="Authentication mode" className="grid grid-cols-2 gap-1.5 rounded-2xl p-1 surface-elevated">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-sm font-medium mb-1.5">
                      Full Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      required
                      minLength={2}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                      aria-invalid={nameInvalid || undefined}
                      aria-describedby={nameInvalid ? 'auth-name-err' : undefined}
                      placeholder="Ayush Singh"
                      className="surface-input w-full rounded-xl px-4 py-2.5 text-base min-h-[48px]"
                    />
                    {nameInvalid && (
                      <p id="auth-name-err" className="mt-1 text-xs text-rose-400">
                        Enter at least 2 characters.
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-sm font-medium mb-1.5">
                    Email Address <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    aria-invalid={emailInvalid || undefined}
                    aria-describedby={emailInvalid ? 'auth-email-err' : undefined}
                    placeholder="you@example.com"
                    className="surface-input w-full rounded-xl px-4 py-2.5 text-base min-h-[48px]"
                  />
                  {emailInvalid && (
                    <p id="auth-email-err" className="mt-1 text-xs text-rose-400">
                      Enter a valid email address.
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-password" className="text-sm font-medium">
                      Password <span aria-hidden="true">*</span>
                    </label>
                    <span id="auth-password-hint" className="text-xs text-[var(--text-secondary)]">
                      Minimum 6 characters
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                      aria-invalid={passwordInvalid || undefined}
                      aria-describedby={
                        passwordInvalid ? 'auth-password-err auth-password-hint' : 'auth-password-hint'
                      }
                      placeholder="••••••••"
                      className="surface-input w-full rounded-xl pl-4 pr-12 py-2.5 text-base min-h-[48px]"
                    />
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {passwordInvalid && (
                    <p id="auth-password-err" className="mt-1 text-xs text-rose-400">
                      Password must be at least 6 characters.
                    </p>
                  )}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-300"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition-all cursor-pointer disabled:opacity-60 min-h-[48px]"
                >
                  {submitting
                    ? 'Authenticating...'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Free Account'}
                </button>
              </form>

              <div className="border-t border-[var(--border-subtle)] pt-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] text-center">
                  Instant Demo Access
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin('user@eventhub.local', 'User@123')}
                    className="flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold surface-elevated hover:border-indigo-500/50 transition-colors cursor-pointer"
                  >
                    <UserCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>Demo Member</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin('admin@eventhub.local', 'Admin@123')}
                    className="flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold surface-elevated hover:border-indigo-500/50 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                    <span>Demo Admin</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
