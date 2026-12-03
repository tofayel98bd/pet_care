import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Phone, Siren, Sparkles, Upload } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { usePreferences } from '../context/PreferencesContext';

interface EmergencyResponse {
  success: boolean;
  message: string;
  id: number;
  category: string;
  assignedRescueName: string;
  assignedRescuePhone: string;
  assignedRescueLocation: string;
  assignedRescueStatus: string;
  assignedDoctorName: string;
  assignedDoctorSpecialty: string;
  assignedDoctorPhone: string;
}

const DISTRICTS = ['Dhaka', 'Khulna', 'Rajshahi', 'Pabna', 'Satkhira', 'Chattogram', 'Sylhet'];
const SPECIES = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Cow / Goat', 'Other'];

const FIELD_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function EmergencyPage() {
  const { t, lang } = usePreferences();
  const location = useLocation();
  const prefill = (location.state as { species?: string; area?: string; description?: string } | null) || {};

  const [applicantName, setApplicantName] = useState('');
  const [phone, setPhone] = useState('');
  const [animalCategory, setAnimalCategory] = useState(prefill.species || 'Dog');
  const [area, setArea] = useState(prefill.area || 'Dhaka');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState(prefill.description || '');
  const [imageBase64, setImageBase64] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EmergencyResponse | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Please select an image smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageBase64(reader.result);
      }
    };
    reader.onerror = () => {
      setError('Could not read the selected image file. Please try another photo.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<EmergencyResponse>('/api/emergency/submit', {
        method: 'POST',
        body: JSON.stringify({
          applicantName,
          phone,
          animalCategory,
          area,
          location: address,
          description,
          image: imageBase64,
        }),
      });
      if (!res.success) {
        setError(res.message || 'Unable to submit emergency request.');
      } else {
        setResult(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-red-700 dark:text-red-400">
            {t('emgKicker')}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {t('emgTitle')}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t('emgSubtitle')}</p>
        </div>
        <Link
          to="/triage"
          className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60 whitespace-nowrap self-start sm:self-auto"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{t('emgTriageCta')}</span>
        </Link>
      </div>

      {result ? (
        <div className="mt-8 rounded-xl border border-teal-200 bg-white p-6 dark:border-teal-800 dark:bg-slate-900 sm:p-8">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-teal-700 dark:text-teal-400" />
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? `রেসকিউ পাঠানো হয়েছে · কেস #${result.id}` : `Rescue Dispatched · Case #${result.id}`}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{result.message}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'নির্ধারিত রেসকিউ ইউনিট' : 'Assigned Rescue Unit'}
              </p>
              <p className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                {result.assignedRescueName}
              </p>
              <p className="mt-1 font-mono text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                {result.assignedRescuePhone}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                District: {result.assignedRescueLocation} · {result.assignedRescueStatus}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'নির্ধারিত ভেটেরিনারি ডাক্তার' : 'Matched Veterinary Specialist'}
              </p>
              <p className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                {result.assignedDoctorName}
              </p>
              <p className="mt-1 font-mono text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                {result.assignedDoctorPhone}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Specialty: {result.assignedDoctorSpecialty}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={`/track?id=${result.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              <span>{lang === 'bn' ? `কেস #${result.id} লাইভ ট্র্যাক করুন` : `Track Case #${result.id} Live`}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setDescription('');
                setAddress('');
                setImageBase64('');
              }}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {lang === 'bn' ? 'আরেকটি আবেদন করুন' : 'Submit Another Request'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'আপনার নাম' : 'Your Name'}
                </label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder={lang === 'bn' ? 'পূর্ণ নাম' : 'Full name'}
                  className={FIELD_CLASS}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'যোগাযোগের ফোন নম্বর' : 'Contact Phone'}
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className={FIELD_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'প্রাণীর ধরন' : 'Animal Category'}
                </label>
                <select
                  value={animalCategory}
                  onChange={(e) => setAnimalCategory(e.target.value)}
                  className={FIELD_CLASS}
                >
                  {SPECIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'জেলা / এলাকা' : 'District / Area'}
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className={FIELD_CLASS}
                >
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'সঠিক ঠিকানা / ল্যান্ডমার্ক' : 'Exact Street Address / Landmark'}
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'রাস্তা, বাসা নম্বর বা নিকটতম পরিচিত স্থান'
                    : 'Road, house number, nearby market or landmark'
                }
                className={FIELD_CLASS}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'অবস্থা ও আঘাতের বিবরণ' : 'Condition & Injury Description'}
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'রক্তপাত, নড়াচড়া, শ্বাসপ্রশ্বাস বা আশপাশের ঝুঁকি সম্পর্কে লিখুন...'
                    : 'Describe bleeding, mobility, consciousness, breathing, or hazards nearby...'
                }
                className={FIELD_CLASS}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'ঘটনাস্থলের ছবি (ঐচ্ছিক)' : 'Incident Photo (Optional)'}
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600 transition hover:border-teal-600 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:bg-teal-950/30">
                <Upload className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                <span>
                  {imageBase64
                    ? lang === 'bn' ? 'ছবি সংযুক্ত হয়েছে (পরিবর্তন করতে ক্লিক করুন)' : 'Photo attached (click to replace)'
                    : lang === 'bn' ? 'ছবি আপলোড করুন (সর্বোচ্চ ৪ MB)' : 'Upload photo (max 4 MB)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
              {imageBase64 && (
                <img
                  src={imageBase64}
                  alt="Incident preview"
                  className="mt-3 h-36 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              <Siren className="h-4 w-4" />
              <span>{submitting ? t('emgSubmitting') : t('emgSubmitBtn')}</span>
            </button>
          </div>

          <aside className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('emgHotline')}
              </h2>
              <p className="mt-2 flex items-center gap-2 font-mono text-base font-semibold text-red-700 dark:text-red-400 tabular-nums">
                <Phone className="h-4 w-4" />
                <span>+880 1700-000-000</span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'প্রাণীটি অজ্ঞান থাকলে বা অতিরিক্ত রক্তপাত হলে নিরাপদ ও শান্ত জায়গায় রাখুন এবং রেসকিউ ড্রাইভারের জন্য ফোন চালু রাখুন।'
                  : 'If the animal is unconscious or actively bleeding heavily, keep it warm in a quiet spot and stay reachable by phone for our rescue driver.'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('emgNextTitle')}
              </h3>
              <ol className="mt-3 space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">01</span>
                  <span>
                    {lang === 'bn'
                      ? 'আপনার জেলার নিকটতম সক্রিয় রেসকিউ ইউনিট তাৎক্ষণিকভাবে নির্ধারিত হবে।'
                      : 'Nearest available rescue unit in your district is assigned immediately.'}
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">02</span>
                  <span>
                    {lang === 'bn'
                      ? 'রেসকিউ টিম প্রাণীটিকে নিরাপদে হাসপাতালে নিয়ে আসবে।'
                      : 'Rescue team transports the animal to our hospital intake desk.'}
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">03</span>
                  <span>
                    {lang === 'bn'
                      ? 'সংশ্লিষ্ট বিশেষজ্ঞ ডাক্তার চিকিৎসা শুরু করবেন এবং লাইভ আপডেট দেবেন।'
                      : 'A species-matched veterinarian begins treatment and logs live updates.'}
                  </span>
                </li>
              </ol>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
