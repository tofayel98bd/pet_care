import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Printer, RefreshCw, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { usePreferences } from '../context/PreferencesContext';

interface TrackResponse {
  success: boolean;
  message?: string;
  id?: number;
  applicantName?: string;
  category?: string;
  area?: string;
  location?: string;
  image?: string;
  status?: string;
  medicine?: string;
  notes?: string;
  rescueName?: string | null;
  doctorName?: string | null;
  updated?: string;
}

const STAGES_EN = [
  'Emergency Submitted',
  'Rescue Assigned',
  'Awaiting Doctor',
  'Under Treatment',
  'Completed',
];

const STAGES_BN = [
  'আবেদন জমা হয়েছে',
  'রেসকিউ নির্ধারিত',
  'ডাক্তারের অপেক্ষায়',
  'চিকিৎসাধীন',
  'সম্পন্ন',
];

function getStageIndex(status: string): number {
  const s = status.toLowerCase();
  if (s.includes('completed') || s.includes('adoption')) return 4;
  if (s.includes('treatment')) return 3;
  if (s.includes('awaiting doctor')) return 2;
  if (s.includes('rescue')) return 1;
  return 0;
}

const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function TrackPage() {
  const { t, lang } = usePreferences();
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';

  const [caseId, setCaseId] = useState(initialId);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackResponse | null>(null);

  const runLookup = useCallback(
    async (payload: { id?: string; name?: string; phone?: string }, silent = false) => {
      if (!silent) {
        setError(null);
        setLoading(true);
      }
      try {
        const res = await apiFetch<TrackResponse>('/api/track', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (!res.success) {
          if (!silent) {
            setResult(null);
            setError(res.message || 'No matching emergency case found.');
          }
        } else {
          setResult(res);
        }
      } catch (err) {
        if (!silent) setError(err instanceof Error ? err.message : 'Unable to check status.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (initialId) {
      runLookup({ id: initialId });
    }
  }, [initialId, runLookup]);

  useEffect(() => {
    if (!autoRefresh || !result?.id) return;
    const timer = window.setInterval(() => {
      runLookup({ id: String(result.id) }, true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, result?.id, runLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup({ id: caseId.trim(), name: name.trim(), phone: phone.trim() });
  };

  const activeStage = result?.status ? getStageIndex(result.status) : -1;
  const stages = lang === 'bn' ? STAGES_BN : STAGES_EN;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
          {t('trkKicker')}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t('trkTitle')}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t('trkSubtitle')}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {lang === 'bn' ? 'আবেদন আইডি' : 'Application ID'}
            </label>
            <input
              type="text"
              value={caseId}
              onChange={(e) => setCaseId(e.target.value)}
              placeholder="e.g. 2 or #2"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {lang === 'bn' ? 'অথবা আবেদনকারীর নাম' : 'Or Applicant Name'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'bn' ? 'পূর্ণ নাম' : 'Full name'}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {lang === 'bn' ? 'ফোন নম্বর' : 'Phone Number'}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="015XXXXXXXX"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'ডেমো আইডি চেষ্টা করুন: #1, #2, #3, বা #4' : 'Try seeded demo IDs: #1, #2, #3, or #4'}
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? t('trkChecking') : t('trkBtn')}</span>
          </button>
        </div>
      </form>

      {loading && !result && (
        <div className="mt-6 animate-pulse rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-16 rounded-lg bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </div>
      )}

      {result && result.success && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
            <div>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                CASE #{result.id} · {result.category} · {result.area}
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {result.status}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {lang === 'bn' ? 'আবেদনকারী' : 'Applicant'}: {result.applicantName} · {result.location}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setAutoRefresh((v) => !v)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  autoRefresh
                    ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {autoRefresh ? 'Auto-Refresh: On (15s)' : 'Auto-Refresh: Off'}
              </button>
              <button
                type="button"
                onClick={() => runLookup({ id: String(result.id) })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t('refresh')}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? 'প্রিন্ট' : 'Print'}</span>
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-5">
            {stages.map((label, idx) => {
              const done = idx <= activeStage;
              const current = idx === activeStage;
              return (
                <div
                  key={label}
                  className={`rounded-lg border p-3 ${
                    current
                      ? 'border-teal-600 bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/50'
                      : done
                        ? 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70'
                        : 'border-slate-200 bg-white opacity-60 dark:border-slate-800 dark:bg-slate-950/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                      0{idx + 1}
                    </span>
                    {done && <Check className="h-4 w-4 text-teal-700 dark:text-teal-400" />}
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {label}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid gap-6 border-t border-slate-100 pt-6 dark:border-slate-800 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'নির্ধারিত টিম' : 'Assigned Team'}
              </p>
              <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {lang === 'bn' ? 'রেসকিউ ইউনিট' : 'Rescue Unit'}: {result.rescueName || 'Pending dispatch'}
              </p>
              <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {lang === 'bn' ? 'ডাক্তার' : 'Veterinarian'}: {result.doctorName || 'Awaiting doctor review'}
              </p>
              {result.image && (
                <img
                  src={result.image}
                  alt={`Case #${result.id}`}
                  referrerPolicy="no-referrer"
                  className="mt-4 h-36 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'চিকিৎসা আপডেট' : 'Clinical Update'}
              </p>
              <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {lang === 'bn' ? 'ওষুধ' : 'Medication'}: {result.medicine || 'None recorded yet'}
              </p>
              {result.notes && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {lang === 'bn' ? 'নোট' : 'Notes'}: {result.notes}
                </p>
              )}
              <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {lang === 'bn' ? 'সর্বশেষ আপডেট' : 'Last Updated'}:{' '}
                {result.updated ? new Date(result.updated).toLocaleString() : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
