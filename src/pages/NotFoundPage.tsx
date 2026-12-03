import { Link } from 'react-router-dom';
import { ArrowLeft, HeartPulse, Siren, Sparkles } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';

export function NotFoundPage() {
  const { lang } = usePreferences();

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:px-8">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
        <HeartPulse className="h-7 w-7" />
      </div>
      <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
        {lang === 'bn' ? 'পৃষ্ঠাটি পাওয়া যায়নি' : 'Page not found'}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {lang === 'bn'
          ? 'আপনি যে পৃষ্ঠাটি খুঁজছেন তা সরানো হয়েছে বা অস্তিত্ব নেই। হোমে ফিরে যান বা জরুরি সেবা ব্যবহার করুন।'
          : 'The page you are looking for does not exist or may have been moved. Return home or jump directly to emergency rescue.'}
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home'}</span>
        </Link>
        <Link
          to="/emergency"
          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
        >
          <Siren className="h-4 w-4" />
          <span>{lang === 'bn' ? 'জরুরি রেসকিউ' : 'Emergency Rescue'}</span>
        </Link>
        <Link
          to="/triage"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-400" />
          <span>{lang === 'bn' ? 'এআই ট্রায়াজ' : 'AI Triage'}</span>
        </Link>
      </div>
    </div>
  );
}
