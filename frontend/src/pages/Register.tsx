
import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, Sprout, Info } from 'lucide-react';
import { PageHeader, ErrorNote } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

export default function Register() {
  const { signUp } = useAuth();
  const nav = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'farmer' as 'farmer' | 'user',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm({ ...form, [key]: e.target.value });
    };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.fullName.trim())
      return setError('Please enter your full name.');

    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      return setError('Please enter a valid email address.');

    if (!/^\d{10}$/.test(form.mobile.replace(/\s/g, '')))
      return setError('Please enter a valid 10-digit mobile number.');

    if (form.password.length < 8)
      return setError('Password must be at least 8 characters long.');

    if (form.password !== form.confirmPassword)
      return setError('Passwords do not match.');

    setBusy(true);

    const { error: err } = await signUp(
      form.email,
      form.password,
      form.fullName,
      form.mobile,
      form.role
    );

    setBusy(false);

    if (err) return setError(err);

    nav('/dashboard', { replace: true });
  };

  return (
    <div>
      <PageHeader
        translatable
        title="Create Your Account"
        subtitle="Join KrishiMitra to report crop problems and get instant solutions."
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/30 px-4 py-1.5 text-xs text-primary-100 mt-6">
          <Info className="w-3.5 h-3.5" />
          Registration is free. Browsing guides needs no account.
        </span>
      </PageHeader>

      <div className="container-page py-12">
        <div className="max-w-lg mx-auto card p-8">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-50 mb-6">
            <Sprout className="w-7 h-7 text-primary-700" />
          </div>

          <h2 className="text-xl font-semibold text-ink">Register</h2>
          <p className="text-sm text-muted mt-1">Takes less than a minute.</p>

          {error && (
            <div className="mt-4">
              <ErrorNote message={error} />
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="fullName" className="input-label">
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                className="input-field"
                placeholder="e.g. Ramesh Patil"
                value={form.fullName}
                onChange={set('fullName')}
                required
              />
            </div>

            <div>
              <label htmlFor="mobile" className="input-label">
                Mobile number
              </label>
              <input
                id="mobile"
                type="tel"
                inputMode="numeric"
                className="input-field"
                placeholder="10-digit mobile number"
                value={form.mobile}
                onChange={set('mobile')}
                required
              />
            </div>

            <div>
              <label htmlFor="regEmail" className="input-label">
                Email address
              </label>
              <input
                id="regEmail"
                type="email"
                autoComplete="email"
                className="input-field"
                placeholder="you@example.com"
                value={form.email}
                onChange={set('email')}
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="regPassword" className="input-label">
                  Password
                </label>

                <div className="relative">
                  <input
                    id="regPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="input-field pr-12"
                    placeholder="Min. 8 characters"
                    value={form.password}
                    onChange={set('password')}
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword
                      ? <EyeOff className="w-5 h-5" />
                      : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="input-label">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="input-field"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={set('confirmPassword')}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="role" className="input-label">
                I am registering as
              </label>

              <select
                id="role"
                className="input-field"
                value={form.role}
                onChange={set('role')}
              >
                <option value="farmer">Farmer</option>
                <option value="user">General User</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full !py-3"
            >
              {busy ? (
                <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}

              {busy ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-sm text-muted text-center">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-primary-700 font-semibold hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
