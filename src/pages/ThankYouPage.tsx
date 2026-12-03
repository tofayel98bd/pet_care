import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Printer } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';

export function ThankYouPage() {
  const { lang } = usePreferences();
  const [params] = useSearchParams();
  const type = params.get('type') || 'order';
  const ref = params.get('ref') || '';
  const isDonation = type === 'donation';

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-slate-900 dark:text-slate-100">
          {isDonation
            ? lang === 'bn' ? 'রেসকিউ সেবায় সহায়তার জন্য ধন্যবাদ' : 'Thank You for Supporting Rescue Care'
            : lang === 'bn' ? 'অর্ডার নিশ্চিত হয়েছে' : 'Order Confirmed'}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {isDonation
            ? lang === 'bn'
              ? 'আপনার অনুদান আমাদের হাসপাতালের রেসকিউ তহবিলে সফলভাবে নথিভুক্ত হয়েছে।'
              : 'Your contribution has been recorded in our hospital rescue fund ledger.'
            : lang === 'bn'
              ? 'আমরা আপনার পেট শপ ও ফার্মেসি অর্ডার পেয়েছি এবং ডেলিভারির জন্য প্রস্তুত করা হচ্ছে।'
              : 'We have received your pharmacy and pet shop order and queued it for dispatch.'}
        </p>
        {ref && (
          <p className="mt-4 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Reference ID: {ref}
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            <span>{lang === 'bn' ? 'রসিদ প্রিন্ট করুন' : 'Print Receipt'}</span>
          </button>
          <Link
            to={isDonation ? '/donate' : '/shop'}
            className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            {isDonation
              ? lang === 'bn' ? 'রেসকিউ লেজার দেখুন' : 'View Rescue Ledger'
              : lang === 'bn' ? 'আরও শপিং করুন' : 'Continue Shopping'}
          </Link>
          <Link
            to="/"
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Return Home'}
          </Link>
        </div>
      </div>
    </div>
  );
}
