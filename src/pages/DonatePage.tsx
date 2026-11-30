import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartHandshake } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { usePreferences } from '../context/PreferencesContext';

interface DonationRecord {
  id: number;
  donorName: string;
  amount: number;
  purpose: string;
  status: string;
  date: string;
  transactionId: string;
}

const PRESETS = [250, 500, 1000, 2500];
const PURPOSES = [
  'Emergency Rescue Fund',
  'Medical Treatment & Vaccines',
  'Shelter Food Supply',
  'General Pet Welfare',
];

const FIELD_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function DonatePage() {
  const { t, lang } = usePreferences();
  const navigate = useNavigate();
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('500');
  const [purpose, setPurpose] = useState(PURPOSES[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<DonationRecord[]>('/api/donation/list')
      .then((list) => setDonations(list))
      .catch(() => setDonations([]));
  }, []);

  const totalRaised = donations.reduce((sum, d) => sum + d.amount, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ success: boolean; url?: string; message?: string }>(
        '/api/donation/init',
        {
          method: 'POST',
          body: JSON.stringify({ name, phone, amount, purpose }),
        },
      );
      if (!res.success) {
        setError(res.message || 'Could not process donation.');
        return;
      }
      navigate(res.url || '/thank-you?type=donation');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Donation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
          {t('donKicker')}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t('donTitle')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {t('donSubtitle')}
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8 lg:col-span-3"
        >
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {lang === 'bn' ? 'অনুদানের পরিমাণ নির্বাচন করুন (BDT)' : 'Select Amount (BDT)'}
            </label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(String(val))}
                  className={`rounded-lg border py-2 font-mono text-sm font-semibold tabular-nums transition ${
                    Number(amount) === val
                      ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={50}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`${FIELD_CLASS} mt-3 font-mono`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {lang === 'bn' ? 'অনুদানের খাত' : 'Allocation Purpose'}
            </label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className={FIELD_CLASS}
            >
              {PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'দাতার নাম' : 'Donor Name'}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'bn' ? 'আপনার নাম (অথবা বেনামী)' : 'Your name (or Anonymous)'}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'ফোন নম্বর' : 'Phone'}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className={FIELD_CLASS}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <HeartHandshake className="h-4 w-4" />
            <span>
              {submitting
                ? lang === 'bn' ? 'অনুদান প্রক্রিয়াকরণ হচ্ছে...' : 'Processing Contribution...'
                : lang === 'bn' ? `${amount || 0} টাকা অনুদান দিন` : `Donate ${amount || 0} BDT`}
            </span>
          </button>
        </form>

        <aside className="space-y-5 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('donTotalTitle')}
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {totalRaised.toLocaleString()} BDT
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'bn'
                ? `মোট ${donations.length}টি নথিভুক্ত অনুদান`
                : `Across ${donations.length} recorded contributions`}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('donRecentTitle')}
            </h2>
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {donations.slice(0, 6).map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{d.donorName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{d.purpose}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                    {d.amount.toLocaleString()} BDT
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
