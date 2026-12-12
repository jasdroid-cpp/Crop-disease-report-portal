
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Leaf, Sprout, UserRound } from 'lucide-react';

import { PageHeader, ErrorNote } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/lib/i18n';

export default function Login() {
  const { signIn, signInAsGuest } = useAuth();
  const { t } = useLanguage();

  const nav = useNavigate();
  const location = useLocation();

  const from =
    (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [guestBusy, setGuestBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (busy) return;

    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setBusy(true);

    try {
      const { error: authError } = await signIn(email, password);

      if (authError) {
        setError(authError);
        return;
      }

      nav(from, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to log in. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const onGuest = async () => {
    if (busy || guestBusy) return;

    setError(null);
    setGuestBusy(true);

    try {
      const { error: authError } = await signInAsGuest();

      if (authError) {
        setError(authError);
        return;
      }

      nav(from, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to start a guest session. Please try again.'
      );
    } finally {
      setGuestBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Login"
        subtitle="Welcome back. Log in to report problems, track your reports and receive expert guidance."
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/30 px-4 py-1.5 text-xs text-primary-100 mt-6">
          <Leaf className="w-3.5 h-3.5" />
          Visitors can browse all farming guides without logging in
        </span>
      </PageHeader>

      <div className="container-page py-12">
        <div className="max-w-md mx-auto card p-8">

          {/* Logo */}
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-50 mb-6">
            <Sprout className="w-7 h-7 text-primary-700" />
          </div>

          <h2 className="text-xl font-semibold text-ink">
Log in to {t('brandName')}
          </h2>

          <p className="text-sm text-muted mt-1">
            Use your registered email and password.
          </p>

          {/* Error message */}
          {error && (
            <div className="mt-4">
              <ErrorNote message={error} />
            </div>
          )}

          {/* Login form */}
          <form
            onSubmit={onSubmit}
            className="mt-6 space-y-4"
          >

            {/* Email */}
            <div>
              <label htmlFor="email" className="input-label">
                Email
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                required
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="input-label">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="input-field pr-12"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="notranslate absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                  translate="no"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={busy}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember me and forgot password */}
            <div className="flex items-center justify-between text-sm">

              <label className="flex items-center gap-2 text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-gray-300 text-primary-700 focus:ring-primary-600"
                  disabled={busy}
                />

                Remember me
              </label>

              <button
                type="button"
                onClick={() =>
                  setError(
                    'Password reset is not available in this demonstration. Please register a new account.'
                  )
                }
                className="text-primary-700 font-medium hover:underline"
                disabled={busy}
              >
                Forgot password?
              </button>

            </div>

            {/* Login button */}
            <button
              type="submit"
              disabled={busy}
              translate="no"
              className="notranslate btn-primary w-full !py-3 disabled:opacity-60"
            >

              {/* Keep the same DOM structure during loading */}
              <span
                className="notranslate inline-flex items-center justify-center"
                translate="no"
                aria-hidden="true"
              >

                <LogIn
                  className={`w-4 h-4 ${busy ? 'hidden' : ''}`}
                />

                <span
                  className={`w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin ${
                    busy ? '' : 'hidden'
                  }`}
                />

              </span>

              <span className="notranslate" translate="no">
                {busy ? 'Logging in...' : 'Login'}
              </span>

            </button>

          </form>

          {/* Guest access */}
          <div className="mt-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-gray-200" />
            <span className="text-xs uppercase tracking-wide text-muted">
              or
            </span>
            <span className="h-px flex-1 bg-gray-200" />
          </div>

          <button
            type="button"
            onClick={onGuest}
            disabled={busy || guestBusy}
            className="btn-outline w-full !py-3 mt-4"
          >
            <UserRound className="w-4 h-4" />
            {guestBusy ? 'Starting guest session...' : 'Continue as guest'}
          </button>

          <p className="mt-2 text-xs text-muted text-center">
            No sign-up needed. Guest accounts can upload a crop photo and
            delete their own reports. Create an account to keep your reports
            and reach them from any device.
          </p>

          {/* Registration link */}
          <p className="mt-6 text-sm text-muted text-center">
            New to KrishiMitra?{' '}

            <Link
              to="/register"
              className="text-primary-700 font-semibold hover:underline"
            >
              Create an account
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
}
