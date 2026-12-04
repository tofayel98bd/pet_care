import { Link } from 'react-router-dom';
import {
  ArrowRight,
  HeartHandshake,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Siren,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { usePreferences } from '../context/PreferencesContext';

export function HomePage() {
  const { t } = usePreferences();

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-slate-950 text-white dark:border-slate-800">
        <picture>
          <source srcSet="/hero_bg.webp" type="image/webp" />
          <img
            src="/hero_bg.png"
            alt="Pets Care Hospital emergency veterinary clinic"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        </picture>
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-teal-300">
              {t('heroKicker')}
            </p>
            <h1
              className="mt-4 font-extrabold tracking-tight text-white"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', lineHeight: 1.12 }}
            >
              {t('heroTitle')}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {t('heroSubtitle')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                <Siren className="h-4 w-4" />
                <span>{t('heroCtaEmergency')}</span>
              </Link>
              <Link
                to="/triage"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Sparkles className="h-4 w-4 text-teal-300" />
                <span>{t('heroCtaTriage')}</span>
              </Link>
              <PWAInstallButton variant="hero" />
            </div>

            <div className="mt-10 grid grid-cols-3 gap-3 border-t border-white/15 pt-6 sm:gap-6">
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums whitespace-nowrap sm:text-3xl">
                  {t('heroStatDistrictsValue')}
                </p>
                <p className="mt-1 text-xs text-slate-300">{t('heroStatDistricts')}</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums whitespace-nowrap sm:text-3xl">
                  {t('heroStatDispatchValue')}
                </p>
                <p className="mt-1 text-xs text-slate-300">{t('heroStatDispatch')}</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums whitespace-nowrap sm:text-3xl">
                  {t('heroStatTrackingValue')}
                </p>
                <p className="mt-1 text-xs text-slate-300">{t('heroStatTracking')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities — Asymmetric Bento Layout */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
            {t('capKicker')}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {t('capHeading')}
          </h2>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {/* Primary Wide Capability */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">01</span>
                <Siren className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
                {t('cap1Title')}
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t('cap1Desc')}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-5 border-t border-slate-100 pt-5 text-sm font-semibold dark:border-slate-800">
              <Link
                to="/emergency"
                className="inline-flex items-center gap-1.5 text-red-700 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
              >
                <span>{t('cap1Link1')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
              >
                <span>{t('cap1Link2')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Secondary Capability */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">02</span>
                <Stethoscope className="h-5 w-5 text-teal-700 dark:text-teal-400" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('cap2Title')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t('cap2Desc')}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-5 border-t border-slate-100 pt-5 dark:border-slate-800">
              <Link
                to="/triage"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
              >
                <span>{t('cap2Link1')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/appointments"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-teal-700 dark:text-slate-200 dark:hover:text-teal-300"
              >
                <span>{t('cap2Link2')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Shop Capability */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">03</span>
                <ShoppingBag className="h-5 w-5 text-teal-700 dark:text-teal-400" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('cap3Title')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t('cap3Desc')}
              </p>
            </div>
            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
              >
                <span>{t('cap3Link')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Adoption & Donation Wide Capability */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">04</span>
                <HeartHandshake className="h-5 w-5 text-teal-700 dark:text-teal-400" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
                {t('cap4Title')}
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t('cap4Desc')}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-5 border-t border-slate-100 pt-5 text-sm font-semibold dark:border-slate-800">
              <Link
                to="/adoption"
                className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
              >
                <span>{t('cap4Link1')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center gap-1.5 text-slate-800 hover:text-teal-700 dark:text-slate-200 dark:hover:text-teal-300"
              >
                <span>{t('cap4Link2')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Clinical Standards & Proof */}
      <section className="border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="grid grid-cols-2 gap-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
              <picture>
                <source srcSet="/vet_dog.webp" type="image/webp" />
                <img
                  src="/vet_dog.png"
                  alt="Veterinarian examining a rescued dog"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-64 w-full object-cover"
                />
              </picture>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
              <picture>
                <source srcSet="/why_choose_us.webp" type="image/webp" />
                <img
                  src="/why_choose_us.png"
                  alt="Pets Care Hospital recovery ward"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-64 w-full object-cover"
                />
              </picture>
            </div>
          </div>

          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
              {t('coordKicker')}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              {t('coordTitle')}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t('coordDesc')}
            </p>

            <div className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                <span>{t('coordPoint1')}</span>
              </div>
              <div className="flex items-start gap-3">
                <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                <span>{t('coordPoint2')}</span>
              </div>
            </div>

            <div className="mt-8">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <span>{t('coordCta')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
