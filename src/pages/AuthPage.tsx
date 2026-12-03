import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { apiFetch, ApiError } from '../lib/api';
import { dashboardPathForRole, useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

type AuthMode = 'login' | 'register' | 'admin-setup';
type RoleChoice = 'AUTO' | 'CUSTOMER' | 'DOCTOR' | 'RESCUE' | 'EMPLOYEE' | 'ADMIN';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function AuthPage() {
  const { user, login, loginWithGoogle, register, claimAdmin, dashboardPath } = useAuth();
  const { t, lang } = usePreferences();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [roleChoice, setRoleChoice] = useState<RoleChoice>('AUTO');
  const [adminClaimed, setAdminClaimed] = useState<boolean>(true);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(dashboardPath, { replace: true });
    }
  }, [user, dashboardPath, navigate]);

  useEffect(() => {
    apiFetch<{ adminClaimed: boolean }>('/api/v1/auth/admin-status', { skipAuthRefresh: true })
      .then((res) => setAdminClaimed(res.adminClaimed))
      .catch(() => {
        // default safe state
      });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const loggedIn = await login(
        username,
        password,
        roleChoice === 'AUTO' ? undefined : roleChoice,
      );
      navigate(dashboardPathForRole(loggedIn.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'ADMIN_SETUP_REQUIRED') {
        setAdminClaimed(false);
        setMode('admin-setup');
        setError('Admin password is not configured yet. Set it below to activate admin access.');
      } else {
        setError(err instanceof Error ? err.message : 'Sign in failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const loggedIn = await loginWithGoogle();
      navigate(dashboardPathForRole(loggedIn.role), { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In was cancelled or could not be completed.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await register({
        firstName,
        lastName,
        username: regUsername,
        email,
        phone,
        password: regPassword,
      });
      navigate(dashboardPathForRole(created.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (adminNewPassword.length < 8) {
      setError('Admin password must be at least 8 characters.');
      return;
    }
    if (adminNewPassword !== adminConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const adminUser = await claimAdmin(adminNewPassword);
      setAdminClaimed(true);
      navigate(dashboardPathForRole(adminUser.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete admin setup.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (u: string, p: string, r: RoleChoice) => {
    setMode('login');
    setRoleChoice(r);
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-teal-700 text-white dark:bg-teal-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {t('authTabSignIn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-teal-700 text-white dark:bg-teal-600'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {t('authTabRegister')}
              </button>
              {!adminClaimed && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('admin-setup');
                    setError(null);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                    mode === 'admin-setup'
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-amber-50 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/60'
                  }`}
                >
                  {t('authTabAdminSetup')}
                </button>
              )}
            </div>

            {error && (
              <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                {error}
              </div>
            )}

            {mode === 'login' && (
              <div className="mt-6 space-y-5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleLogin}
                  className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
                    />
                  </svg>
                  <span>{t('authGoogle')}</span>
                </button>

                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  <span className="mx-3 text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t('authOrCredentials')}
                  </span>
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      {t('authPortalRole')}
                    </label>
                    <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {(['AUTO', 'CUSTOMER', 'DOCTOR', 'RESCUE', 'EMPLOYEE', 'ADMIN'] as RoleChoice[]).map(
                        (r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setRoleChoice(r)}
                            className={`rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                              roleChoice === r
                                ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-300'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            {r === 'AUTO'
                              ? lang === 'bn' ? 'অটো' : 'Auto'
                              : r === 'EMPLOYEE'
                                ? lang === 'bn' ? 'স্টাফ' : 'Staff'
                                : r[0] + r.slice(1).toLowerCase()}
                          </button>
                        ),
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="login-username" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      {t('authUsername')}
                    </label>
                    <input
                      id="login-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. rupa, rescue1, emp16, customer1, or admin"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      {t('authPassword')}
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={lang === 'bn' ? 'আপনার পাসওয়ার্ড দিন' : 'Enter your password'}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>{submitting ? t('authSigningIn') : t('authTabSignIn')}</span>
                  </button>
                </form>
              </div>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      {lang === 'bn' ? 'প্রথম নাম' : 'First Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      {lang === 'bn' ? 'শেষ নাম' : 'Last Name'}
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      {lang === 'bn' ? 'ইউজারনেম' : 'Username'}
                    </label>
                    <input
                      type="text"
                      required
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      {lang === 'bn' ? 'ফোন নম্বর' : 'Phone'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'bn' ? 'ইমেইল' : 'Email'}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'bn' ? 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'Password (min. 6 characters)'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>
                    {submitting
                      ? lang === 'bn' ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'Creating account...'
                      : lang === 'bn' ? 'কাস্টমার অ্যাকাউন্ট তৈরি করুন' : 'Create Customer Account'}
                  </span>
                </button>
              </form>
            )}

            {mode === 'admin-setup' && !adminClaimed && (
              <form onSubmit={handleAdminClaim} className="mt-6 space-y-4">
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                  No static admin password is shipped by default. Choose a strong password (at least
                  8 characters) to claim the <span className="font-mono font-semibold">admin</span>{' '}
                  account, or set <span className="font-mono">ADMIN_PASSWORD</span> in your server
                  environment.
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    New Admin Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminNewPassword}
                    onChange={(e) => setAdminNewPassword(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Confirm Admin Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{submitting ? 'Activating Admin...' : 'Set Password & Sign In as Admin'}</span>
                </button>
              </form>
            )}

            <p className="mt-6 border-t border-slate-200 pt-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              {lang === 'bn' ? 'সাইন ইন বা নিবন্ধন করার মাধ্যমে আপনি আমাদের ' : 'By signing in or registering, you agree to our '}
              <Link to="/terms" className="font-semibold text-teal-700 hover:underline dark:text-teal-400">
                {lang === 'bn' ? 'শর্তাবলী' : 'Terms of Service'}
              </Link>{' '}
              {lang === 'bn' ? 'এবং ' : 'and '}
              <Link to="/privacy-policy" className="font-semibold text-teal-700 hover:underline dark:text-teal-400">
                {lang === 'bn' ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
              </Link>
              {lang === 'bn' ? ' মেনে নিচ্ছেন।' : '.'}
            </p>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t('authQuickDemo')}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {t('authQuickDemoSub')}
            </p>
            <div className="mt-4 space-y-2.5">
              {[
                {
                  u: 'rupa',
                  p: '1234',
                  r: 'DOCTOR' as RoleChoice,
                  title: lang === 'bn' ? 'ভেটেরিনারি ডাক্তার' : 'Veterinary Doctor',
                  sub: 'rupa · Dr. Rupa Rahman',
                },
                {
                  u: 'rescue1',
                  p: '1234',
                  r: 'RESCUE' as RoleChoice,
                  title: lang === 'bn' ? 'রেসকিউ ডিসপ্যাচ ইউনিট' : 'Rescue Dispatch Unit',
                  sub: 'rescue1 · Dhaka Unit',
                },
                {
                  u: 'emp16',
                  p: 'pass123',
                  r: 'EMPLOYEE' as RoleChoice,
                  title: lang === 'bn' ? 'হাসপাতাল অর্ডার স্টাফ' : 'Hospital Order Staff',
                  sub: 'emp16 · Order Operations',
                },
                {
                  u: 'customer1',
                  p: '1234',
                  r: 'CUSTOMER' as RoleChoice,
                  title: lang === 'bn' ? 'কাস্টমার পোর্টাল' : 'Customer Portal',
                  sub: 'customer1 · Afroza Ahmed',
                },
              ].map((demo) => (
                <button
                  key={demo.u}
                  type="button"
                  onClick={() => fillDemo(demo.u, demo.p, demo.r)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-left text-sm transition hover:border-teal-600 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-950/60 dark:hover:border-teal-500 dark:hover:bg-teal-950/40"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{demo.title}</p>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{demo.sub}</p>
                  </div>
                  <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {t('authFill')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
