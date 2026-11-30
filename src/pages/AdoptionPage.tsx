import React, { useEffect, useState } from 'react';
import { CheckCircle2, Heart, PawPrint, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { usePreferences } from '../context/PreferencesContext';

interface AdoptionPet {
  id: number;
  name: string;
  category: string;
  desc: string;
  status: string;
  image: string;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function AdoptionPage() {
  const { t, lang } = usePreferences();
  const [pets, setPets] = useState<AdoptionPet[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [selectedPet, setSelectedPet] = useState<AdoptionPet | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AdoptionPet[]>('/api/adoption/list')
      .then((list) => setPets(list))
      .catch(() => setPets([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    filter === 'All'
      ? pets
      : pets.filter((p) => p.category.toLowerCase() === filter.toLowerCase());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPet) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ success: boolean; message?: string }>('/api/adoption/request', {
        method: 'POST',
        body: JSON.stringify({
          petId: selectedPet.id,
          name,
          phone,
          email,
          reason,
        }),
      });
      if (!res.success) {
        setErrorMsg(res.message || 'Could not submit adoption request.');
        return;
      }
      setSuccessMsg(`Your adoption application for ${selectedPet.name} has been received.`);
      setSelectedPet(null);
      setName('');
      setPhone('');
      setEmail('');
      setReason('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
          {t('adpKicker')}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t('adpTitle')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {t('adpSubtitle')}
        </p>
      </div>

      {successMsg && (
        <div className="mt-6 flex items-center gap-3 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {['All', 'Dog', 'Cat', 'Bird'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition ${
              filter === cat
                ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-600 dark:bg-teal-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 rounded-xl border border-slate-200 bg-white opacity-60 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          {lang === 'bn'
            ? 'এই ক্যাটাগরিতে বর্তমানে কোনো প্রাণী তালিকাভুক্ত নেই।'
            : 'No pets are currently available in this category. Check back soon as hospitalized rescues recover.'}
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pet) => (
            <article
              key={pet.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex h-56 items-center justify-center bg-slate-100 dark:bg-slate-800">
                {pet.image ? (
                  <img
                    src={pet.image}
                    alt={pet.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <PawPrint className="h-12 w-12 text-slate-400" />
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {pet.category} · {pet.status}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                    {pet.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {pet.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPet(pet);
                    setErrorMsg(null);
                  }}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  <Heart className="h-4 w-4" />
                  <span>
                    {t('adpApplyBtn')} ({pet.name})
                  </span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedPet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {lang === 'bn' ? `${selectedPet.name} দত্তক নিন` : `Adopt ${selectedPet.name}`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedPet.category} · Hospital Adoption Screening
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPet(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'bn' ? 'আপনার পূর্ণ নাম' : 'Your full name'}
                className={INPUT_CLASS}
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={lang === 'bn' ? 'ফোন নম্বর' : 'Phone number'}
                className={INPUT_CLASS}
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={lang === 'bn' ? 'ইমেইল (ঐচ্ছিক)' : 'Email address (optional)'}
                className={INPUT_CLASS}
              />
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'আপনার বাসার পরিবেশ ও পোষা প্রাণী পালনের অভিজ্ঞতা লিখুন...'
                    : 'Tell us about your home environment and pet care experience...'
                }
                className={INPUT_CLASS}
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                {submitting
                  ? lang === 'bn' ? 'জমা দেওয়া হচ্ছে...' : 'Submitting...'
                  : lang === 'bn' ? 'দত্তকের আবেদন জমা দিন' : 'Submit Adoption Application'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
