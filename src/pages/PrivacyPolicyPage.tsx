import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';

export function PrivacyPolicyPage() {
  const { lang } = usePreferences();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{lang === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home'}</span>
      </Link>

      <div className="mt-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
          <ShieldCheck className="h-4 w-4" />
          <span>Legal &amp; Compliance</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {lang === 'bn' ? 'গোপনীয়তা নীতি (Privacy Policy)' : 'Privacy Policy'}
        </h1>
        <p className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
          Effective Date: December 2026 · Pets Care Hospital BD
        </p>
      </div>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            1. Information We Collect
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              <strong>Account &amp; Contact Information:</strong> Name, username, email address,
              phone number, and optional Google Sign-In profile identifiers when you register or
              sign in.
            </li>
            <li>
              <strong>Pet Health &amp; Appointment Records:</strong> Pet names, species, age,
              vaccination notes, upcoming vaccine reminder dates, and scheduled veterinary visits.
            </li>
            <li>
              <strong>Emergency Rescue &amp; Location Data:</strong> District, street landmark or
              address, incident description, and optional uploaded photos submitted for 24/7 animal
              rescue dispatch.
            </li>
            <li>
              <strong>Shop &amp; Donation Transactions:</strong> Delivery address, phone number,
              ordered items, and payment method reference (Cash on Delivery or SSLCommerz).
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            2. How We Use Your Data
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Dispatching geo-matched field rescue units and matching veterinary specialists.</li>
            <li>Providing real-time treatment and rescue status tracking.</li>
            <li>Managing veterinary clinic appointments, pharmacy orders, and adoption requests.</li>
            <li>
              Sending opt-in push notifications for rescue updates, order status, and vaccination
              reminders.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            3. AI Veterinary Triage Disclaimer
          </h2>
          <p className="mt-2">
            Symptom descriptions and optional photos submitted to the AI Veterinary Triage tool are
            processed solely to generate preliminary urgency guidance and first-aid stabilization
            suggestions. AI triage output does not constitute a formal veterinary diagnosis or
            prescription. Always consult a licensed veterinarian for medical decisions.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            4. Data Retention &amp; Account Deletion
          </h2>
          <p className="mt-2">
            We retain your account and pet records only as long as your account is active or as
            required for clinical and legal compliance. You can permanently delete your account and
            associated personal data at any time from your{' '}
            <Link to="/dashboard" className="font-semibold text-teal-700 underline dark:text-teal-400">
              Customer Portal
            </Link>{' '}
            under <strong>Account Settings &rarr; Delete Account</strong>.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            5. Contact Us
          </h2>
          <p className="mt-2">
            For privacy inquiries or data requests, contact Pets Care Hospital BD at{' '}
            <span className="font-mono text-teal-700 dark:text-teal-400">
              support@petscare.local
            </span>{' '}
            or call our 24/7 hotline at{' '}
            <span className="font-mono">+880 1700-000-000</span>.
          </p>
        </section>
      </div>
    </div>
  );
}
