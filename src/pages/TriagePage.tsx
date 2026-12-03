import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Calendar, ShieldAlert, Siren, Sparkles, Upload } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { usePreferences } from '../context/PreferencesContext';

interface TriageAssessment {
  urgencyLevel: 'CRITICAL' | 'URGENT' | 'MODERATE' | 'LOW';
  summary: string;
  possibleCauses: string[];
  immediateFirstAid: string[];
  redFlags: string[];
  recommendedAction: string;
  dispatchRescue: boolean;
  recommendedSpecialty: string;
  disclaimer: string;
}

const SPECIES = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Cow / Goat', 'Other'];
const DISTRICTS = ['Dhaka', 'Khulna', 'Rajshahi', 'Pabna', 'Satkhira', 'Chattogram'];

function urgencyTextColor(level: TriageAssessment['urgencyLevel']): string {
  switch (level) {
    case 'CRITICAL':
      return 'text-red-700 dark:text-red-400';
    case 'URGENT':
      return 'text-amber-700 dark:text-amber-400';
    case 'MODERATE':
      return 'text-teal-700 dark:text-teal-400';
    default:
      return 'text-slate-700 dark:text-slate-300';
  }
}

const FIELD_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function TriagePage() {
  const { t, lang } = usePreferences();
  const navigate = useNavigate();

  const [species, setSpecies] = useState('Dog');
  const [age, setAge] = useState('');
  const [duration, setDuration] = useState('');
  const [locationArea, setLocationArea] = useState('Dhaka');
  const [symptoms, setSymptoms] = useState('');
  const [imageBase64, setImageBase64] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assessment, setAssessment] = useState<TriageAssessment | null>(null);

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Image must be smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageBase64(reader.result);
    };
    reader.onerror = () => {
      setError('Could not read the selected image file. Please try another photo.');
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAssessment(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ assessment: TriageAssessment }>('/api/v1/triage', {
        method: 'POST',
        body: JSON.stringify({
          species,
          age,
          duration,
          locationArea,
          symptoms,
          imageBase64: imageBase64 || undefined,
        }),
      });
      setAssessment(res.assessment);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'AI triage is currently unavailable. Please submit an Emergency Rescue request directly.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handoffToEmergency = () => {
    const summaryPrefix = assessment
      ? `[AI Triage: ${assessment.urgencyLevel}] ${assessment.summary}\nReported symptoms: ${symptoms}`
      : symptoms;
    navigate('/emergency', {
      state: {
        species,
        area: locationArea,
        description: summaryPrefix,
      },
    });
  };

  const handoffToAppointment = () => {
    const triageNotes = assessment
      ? `[AI Triage: ${assessment.urgencyLevel} · ${assessment.recommendedSpecialty}] ${assessment.summary}\nSymptoms: ${symptoms}`
      : symptoms;
    navigate('/appointments', {
      state: {
        species,
        visitType: 'Checkup',
        notes: triageNotes,
      },
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
          {t('trgKicker')}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t('trgTitle')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {t('trgSubtitle')}
        </p>
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
          <span>
            {lang === 'bn'
              ? 'সতর্কতা: এআই ট্রায়াজ শুধুমাত্র প্রাথমিক নির্দেশনার জন্য এবং এটি লাইসেন্সপ্রাপ্ত ভেটেরিনারি ডাক্তারের চিকিৎসার বিকল্প নয়।'
              : 'Veterinary Disclaimer: AI Triage provides preliminary urgency guidance only and is not a substitute for an in-person veterinary diagnosis.'}
          </span>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={handleAnalyze}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 self-start dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'প্রজাতি' : 'Species'}
              </label>
              <select
                value={species}
                onChange={(e) => setSpecies(e.target.value)}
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
                value={locationArea}
                onChange={(e) => setLocationArea(e.target.value)}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'বয়স / ওজন (ঐচ্ছিক)' : 'Age / Size (Optional)'}
              </label>
              <input
                type="text"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 6-month puppy, ~8kg"
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {lang === 'bn' ? 'সময়কাল (ঐচ্ছিক)' : 'Duration (Optional)'}
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. Started 2 hours ago"
                className={FIELD_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {lang === 'bn' ? 'পরিলক্ষিত লক্ষণসমূহ' : 'Observed Symptoms'}
            </label>
            <textarea
              rows={5}
              required
              minLength={8}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'শ্বাসপ্রশ্বাস, ক্ষত, বমি, খাওয়া-দাওয়া বা আঘাতের বিবরণ লিখুন...'
                  : 'Describe breathing, wounds, vomiting, appetite, consciousness, or trauma...'
              }
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {lang === 'bn' ? 'ছবি সংযুক্ত করুন (ঐচ্ছিক)' : 'Visual Reference Photo (Optional)'}
            </label>
            <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-600 hover:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-teal-500">
              <Upload className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              <span>
                {imageBase64
                  ? lang === 'bn' ? 'ছবি সংযুক্ত হয়েছে' : 'Photo attached (click to change)'
                  : lang === 'bn' ? 'আঘাত বা লক্ষণের ছবি আপলোড করুন' : 'Upload injury or symptom photo'}
              </span>
              <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Sparkles className="h-4 w-4" />
            <span>{loading ? t('trgRunning') : t('trgBtn')}</span>
          </button>
        </form>

        {/* Triage Output Panel */}
        <div className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" />
                <div>
                  <p className="font-semibold">Triage Service Notice</p>
                  <p className="mt-1">{error}</p>
                  <button
                    type="button"
                    onClick={handoffToEmergency}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 underline dark:text-red-300"
                  >
                    <span>Proceed directly to Emergency Rescue Dispatch</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {!assessment && !error && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'বিস্তারিত বিশ্লেষণ ফলাফল' : 'Structured Assessment Output'}
              </h2>
              <p className="mt-2 leading-relaxed">
                {lang === 'bn'
                  ? 'লক্ষণের বিবরণ জমা দিলে জরুরি মাত্রা (Critical, Urgent, Moderate বা Low), তাৎক্ষণিক নিরাপদ প্রাথমিক পরিচর্যা এবং বিশেষজ্ঞ পরামর্শ এখানে দেখাবে।'
                  : 'Submit the symptom form to receive an urgency classification (Critical, Urgent, Moderate, or Low), immediate safe stabilization steps, red flags to watch for, and specialist routing.'}
              </p>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'দ্রষ্টব্য: এআই ট্রায়াজ প্রাথমিক নির্দেশনা দেয়; এটি লাইসেন্সপ্রাপ্ত ভেটেরিনারি ডাক্তারের বিকল্প নয়।'
                  : 'Note: AI triage provides rapid guidance and does not replace a licensed veterinarian for physical examination or prescriptions.'}
              </p>
            </div>
          )}

          {assessment && (
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Triage Classification · {assessment.recommendedSpecialty}
                  </p>
                  <p
                    className={`mt-1 font-mono text-2xl font-bold ${urgencyTextColor(
                      assessment.urgencyLevel,
                    )}`}
                  >
                    {assessment.urgencyLevel}
                  </p>
                </div>
                {assessment.dispatchRescue && (
                  <button
                    type="button"
                    onClick={handoffToEmergency}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <Siren className="h-3.5 w-3.5" />
                    <span>Dispatch Rescue</span>
                  </button>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Summary
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {assessment.summary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Immediate Safe First-Aid Steps
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {assessment.immediateFirstAid.map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                        0{i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-700 dark:text-red-400">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Red Flags Requiring Immediate Transport</span>
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
                  {assessment.redFlags.map((flag, i) => (
                    <li key={i}>{flag}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Recommended Action
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                  {assessment.recommendedAction}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handoffToAppointment}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  <Calendar className="h-4 w-4" />
                  <span>
                    {lang === 'bn'
                      ? 'ডাক্তারের অ্যাপয়েন্টমেন্ট বুক করুন'
                      : 'Book Urgent Vet Appointment'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handoffToEmergency}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-red-600 dark:hover:bg-red-700"
                >
                  <Siren className="h-4 w-4 text-red-400 dark:text-white" />
                  <span>
                    {lang === 'bn'
                      ? 'জরুরি রেসকিউ পাঠান'
                      : 'Call Emergency Rescue'}
                  </span>
                </button>
              </div>

              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {assessment.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
