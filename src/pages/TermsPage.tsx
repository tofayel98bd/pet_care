import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';

export function TermsPage() {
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
          <FileText className="h-4 w-4" />
          <span>Terms of Service</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {lang === 'bn' ? 'ব্যবহারের শর্তাবলী (Terms of Service)' : 'Terms of Service'}
        </h1>
        <p className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
          Effective Date: December 2026 · Pets Care Hospital BD
        </p>
      </div>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            1. Acceptance of Terms
          </h2>
          <p className="mt-2">
            By accessing or using the Pets Care Hospital web or mobile application, you agree to be
            bound by these Terms of Service and our{' '}
            <Link
              to="/privacy-policy"
              className="font-semibold text-teal-700 underline dark:text-teal-400"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            2. Veterinary &amp; AI Triage Services
          </h2>
          <p className="mt-2">
            The AI Veterinary Triage feature provides automated, informational urgency grading and
            first-aid guidance only. It is not a substitute for in-person examination by a licensed
            veterinarian. In life-threatening emergencies, immediately submit an Emergency Rescue
            request or bring the animal to the nearest veterinary clinic.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            3. Emergency Rescue Dispatch
          </h2>
          <p className="mt-2">
            Users must provide accurate contact numbers, district, and landmark details when
            requesting emergency rescue. Misuse or false emergency reporting may result in account
            suspension.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            4. Pet Shop Orders, Adoptions &amp; Donations
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              Shop orders are subject to real-time stock availability and delivery confirmation in
              supported districts.
            </li>
            <li>
              Adoption applications are reviewed by hospital staff to ensure animal welfare and safe
              placement.
            </li>
            <li>
              Donations support emergency rescue operations, medicine, and shelter care.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            5. Account Termination
          </h2>
          <p className="mt-2">
            You may delete your customer account at any time from your Customer Portal. We reserve
            the right to suspend accounts that violate these terms or abuse emergency services.
          </p>
        </section>
      </div>
    </div>
  );
}
