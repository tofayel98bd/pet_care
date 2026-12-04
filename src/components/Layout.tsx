import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar,
  HeartPulse,
  House,
  Menu,
  Moon,
  MoreVertical,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { usePreferences } from '../context/PreferencesContext';
import { PWAInstallButton } from './PWAInstallButton';
import { PushToggle } from './PushToggle';
import { OfflineIndicator } from './OfflineIndicator';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, dashboardPath, logout } = useAuth();
  const { itemCount } = useCart();
  const { theme, lang, setTheme, toggleTheme, setLang, toggleLang, t } = usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const navLinks = [
    { to: '/emergency', label: t('navEmergency') },
    { to: '/track', label: t('navTrack') },
    { to: '/triage', label: t('navTriage') },
    { to: '/shop', label: t('navShop') },
    { to: '/adoption', label: t('navAdoption') },
  ];

  const secondaryMenuLinks = [
    { to: '/emergency', label: t('navEmergencyRescue') },
    { to: '/track', label: t('navLiveTracking') },
    { to: '/adoption', label: t('navAdoption') },
    { to: '/donate', label: t('navDonate') },
  ];

  const portalTarget = user ? dashboardPath : '/login';
  const isPortalActive = ['/auth', '/login', '/dashboard', '/doctor', '/rescue', '/admin'].includes(
    location.pathname,
  );

  const bottomTabs = [
    {
      to: '/',
      label: t('tabHome'),
      icon: House,
      active: location.pathname === '/',
    },
    {
      to: '/triage',
      label: t('tabTriage'),
      icon: Sparkles,
      active: location.pathname === '/triage',
    },
    {
      to: '/appointments',
      label: t('tabBooking'),
      icon: Calendar,
      active: location.pathname === '/appointments',
    },
    {
      to: '/shop',
      label: t('tabShop'),
      icon: ShoppingBag,
      active: location.pathname === '/shop',
      badgeCount: itemCount,
    },
    {
      to: portalTarget,
      label: t('tabPortal'),
      icon: User,
      active: isPortalActive,
    },
  ];

  const portalLabel = () => {
    if (!user) return t('signIn');
    switch (user.role) {
      case 'ADMIN':
        return t('adminPortal');
      case 'DOCTOR':
        return t('doctorPortal');
      case 'RESCUE':
        return t('rescuePortal');
      case 'EMPLOYEE':
        return t('staffPortal');
      default:
        return t('myPortal');
    }
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F8FAFC] pb-20 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 md:pb-0">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-6 sm:px-6 lg:px-8">
          {/* Brand Wordmark */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-1.5 text-[13px] font-extrabold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap sm:gap-2.5 sm:text-base"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-600 sm:h-8 sm:w-8">
              <HeartPulse className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <span>{t('brand')}</span>
          </Link>

          {/* Primary Navigation (Desktop — 5 concise links) */}
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'font-semibold text-teal-700 dark:text-teal-400'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
                {item.to === '/shop' && itemCount > 0 ? ` (${itemCount})` : ''}
              </NavLink>
            ))}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Mobile Compact Single-Button Toggles (< md) so Brand Title Never Truncates */}
            <button
              type="button"
              onClick={toggleLang}
              aria-label={`Switch language to ${t('langSwitchLabel')}`}
              className="inline-flex h-8 min-w-[42px] items-center justify-center rounded-lg border border-slate-200 bg-slate-100 px-2 text-xs font-semibold text-teal-800 transition hover:bg-slate-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-slate-700 md:hidden whitespace-nowrap"
            >
              {t('langSwitchLabel')}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('modeBright') : t('modeDark')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 transition hover:bg-slate-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700 md:hidden"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 shrink-0" />
              ) : (
                <Moon className="h-4 w-4 shrink-0 text-slate-700" />
              )}
            </button>

            {/* Desktop & Tablet Segmented Language Selector (>= md) */}
            <div
              role="group"
              aria-label="Language selector"
              className="hidden h-9 items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800 md:inline-flex shrink-0"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`inline-flex h-full items-center rounded-md px-2 text-xs font-semibold transition whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-white text-teal-800 shadow-xs dark:bg-slate-950 dark:text-teal-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                aria-pressed={lang === 'bn'}
                className={`inline-flex h-full items-center rounded-md px-2 text-xs font-semibold transition whitespace-nowrap ${
                  lang === 'bn'
                    ? 'bg-white text-teal-800 shadow-xs dark:bg-slate-950 dark:text-teal-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                বাংলা
              </button>
            </div>

            {/* Desktop & Tablet Segmented Theme Selector (>= md) */}
            <div
              role="group"
              aria-label="Theme mode selector"
              className="hidden h-9 items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800 md:inline-flex shrink-0"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                aria-label={t('modeBright')}
                className={`inline-flex h-full items-center gap-1 rounded-md px-2 text-xs font-semibold transition whitespace-nowrap ${
                  theme === 'light'
                    ? 'bg-white text-amber-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Sun className="h-3.5 w-3.5 shrink-0" />
                <span>{t('modeBright')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                aria-label={t('modeDark')}
                className={`inline-flex h-full items-center gap-1 rounded-md px-2 text-xs font-semibold transition whitespace-nowrap ${
                  theme === 'dark'
                    ? 'bg-slate-950 text-teal-300 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Moon className="h-3.5 w-3.5 shrink-0" />
                <span>{t('modeDark')}</span>
              </button>
            </div>

            {/* Desktop Primary Actions (>= lg) */}
            <div className="hidden items-center gap-2 lg:flex shrink-0">
              <PWAInstallButton variant="navbar" />
              {user ? (
                <Link
                  to={dashboardPath}
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
                >
                  {portalLabel()}
                </Link>
              ) : (
                <Link
                  to="/auth"
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
                >
                  {t('signIn')}
                </Link>
              )}
            </div>

            {/* Secondary More / Tablet Menu Trigger (< lg) */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={t('menuMore')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 md:h-9 md:w-9 lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4 md:h-5 md:w-5" />
              ) : (
                <>
                  <MoreVertical className="h-4 w-4 md:hidden" />
                  <Menu className="hidden h-5 w-5 md:block" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Secondary Menu / Tablet Navigation Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg dark:border-slate-800 dark:bg-slate-900 lg:hidden">
            <div className="flex flex-col gap-1.5">
              {/* Secondary pages not in the 5 mobile bottom tabs */}
              {secondaryMenuLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-teal-50 font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              {/* Tablet-only primary links (md to lg, where bottom nav is hidden) */}
              <div className="hidden flex-col gap-1.5 border-t border-slate-200 pt-2 dark:border-slate-800 md:flex">
                <NavLink
                  to="/triage"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-teal-50 font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  {t('navTriage')}
                </NavLink>
                <NavLink
                  to="/appointments"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-teal-50 font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  {t('navAppointments')}
                </NavLink>
                <NavLink
                  to="/shop"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-teal-50 font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  {t('navShop')}
                  {itemCount > 0 ? ` (${itemCount})` : ''}
                </NavLink>
              </div>

              <div className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <PWAInstallButton variant="drawer" onAction={() => setMobileOpen(false)} />
                {user ? (
                  <>
                    <Link
                      to={dashboardPath}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg bg-teal-700 px-3 py-2.5 text-center text-sm font-semibold text-white dark:bg-teal-600"
                    >
                      {t('openPortal')} ({user.fullName})
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {t('signOut')}
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-teal-700 px-3 py-2.5 text-center text-sm font-semibold text-white dark:bg-teal-600"
                  >
                    {t('signInRegister')}
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-900 dark:text-slate-100">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-700 text-white dark:bg-teal-600">
                  <HeartPulse className="h-4 w-4" />
                </span>
                <span>{t('brand')}</span>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {t('footerDesc')}
              </p>
              <div className="mt-5 flex flex-wrap items-start gap-3">
                <PWAInstallButton compact />
                <PushToggle />
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('footerServices')}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <li>
                  <Link to="/emergency" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerEmergency')}
                  </Link>
                </li>
                <li>
                  <Link to="/triage" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerTriage')}
                  </Link>
                </li>
                <li>
                  <Link to="/track" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerTrack')}
                  </Link>
                </li>
                <li>
                  <Link to="/appointments" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerAppointments')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-400"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>{t('footerShop')}</span>
                  </Link>
                </li>
                <li>
                  <Link to="/adoption" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerAdoption')}
                  </Link>
                </li>
                <li>
                  <Link to="/donate" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerDonate')}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('footerPortals')}
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <li>
                  <Link to="/dashboard" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerCustomerPortal')}
                  </Link>
                </li>
                <li>
                  <Link to="/doctor" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerDoctorDesk')}
                  </Link>
                </li>
                <li>
                  <Link to="/rescue" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerRescueUnit')}
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="hover:text-teal-700 dark:hover:text-teal-400">
                    {t('footerHospitalAdmin')}
                  </Link>
                </li>
              </ul>
              <p className="mt-4 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {t('footerHotline')}
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center">
            <p>
              &copy; {new Date().getFullYear()} {t('brand')}. {t('footerRights')}
            </p>
            <p>{t('footerDistricts')}</p>
          </div>
        </div>
      </footer>

      {/* Native-App-Style Fixed Bottom Navigation Bar (Mobile Only) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 inset-x-0 z-50 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden print:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-stretch">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                onClick={() => setMobileOpen(false)}
                aria-current={tab.active ? 'page' : undefined}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 px-1 transition-colors ${
                  tab.active
                    ? 'font-semibold text-teal-700 dark:text-teal-400'
                    : 'font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-teal-600 dark:bg-teal-400"
                  />
                )}
                <span className="relative inline-flex items-center justify-center">
                  <Icon
                    className="h-5 w-5 shrink-0"
                    strokeWidth={tab.active ? 2.3 : 1.85}
                  />
                  {tab.badgeCount && tab.badgeCount > 0 ? (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold leading-none text-white dark:bg-teal-500">
                      {tab.badgeCount > 9 ? '9+' : tab.badgeCount}
                    </span>
                  ) : null}
                </span>
                <span className="max-w-full truncate text-[11px] leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
