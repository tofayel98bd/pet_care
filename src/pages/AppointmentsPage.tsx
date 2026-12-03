import React, { useEffect, useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

interface PublicDoctor {
  id: number;
  fullName: string;
  specialty: string;
  location: string;
}

interface AppointmentItem {
  id: number;
  petName: string;
  species: string;
  doctorName: string;
  appointmentDate: string;
  timeSlot: string;
  visitType: string;
  notes: string;
  status: string;
}

const SLOTS = ['09:30 AM', '10:30 AM', '11:30 AM', '02:00 PM', '04:00 PM', '06:00 PM'];
const VISIT_TYPES = ['Checkup', 'Vaccination', 'Surgery Consult', 'Dental'];

const FIELD_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400';

export function AppointmentsPage() {
  const { user } = useAuth();
  const { t, lang } = usePreferences();
  const location = useLocation();
  const prefill =
    (location.state as {
      petName?: string;
      species?: string;
      visitType?: string;
      notes?: string;
    } | null) || {};
  const [doctors, setDoctors] = useState<PublicDoctor[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [petName, setPetName] = useState(prefill.petName || '');
  const [species, setSpecies] = useState(prefill.species || 'Dog');
  const [doctorId, setDoctorId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400_000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [timeSlot, setTimeSlot] = useState(SLOTS[1]);
  const [visitType, setVisitType] = useState(prefill.visitType || VISIT_TYPES[0]);
  const [notes, setNotes] = useState(prefill.notes || '');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const docs = await apiFetch<PublicDoctor[]>('/api/doctors/public');
      setDoctors(docs);
      if (user) {
        const list = await apiFetch<AppointmentItem[]>('/api/appointments');
        setAppointments(list);
      } else {
        setAppointments([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load appointment schedule.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          petName,
          species,
          doctorId: doctorId || undefined,
          appointmentDate,
          timeSlot,
          visitType,
          notes,
        }),
      });
      setNotice(`Appointment booked for ${petName} on ${appointmentDate} at ${timeSlot}.`);
      setPetName('');
      setNotes('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const cancelAppointment = async (id: number) => {
    setError(null);
    try {
      await apiFetch(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Cancelled' }),
      });
      setNotice(`Appointment #${id} cancelled.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel appointment.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
          {t('aptKicker')}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t('aptTitle')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {t('aptSubtitle')}
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="mt-6 flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
          <span>{notice}</span>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          {!user ? (
            <div className="py-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'অ্যাপয়েন্টমেন্ট বুক করতে সাইন ইন করুন' : 'Sign in to book an appointment'}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'সময় নির্ধারণ এবং আপনার পোষা প্রাণীর টিকাদানের তথ্য সংরক্ষণের জন্য Google বা কাস্টমার অ্যাকাউন্টে সাইন ইন করুন।'
                  : "Sign in with Google or your customer account to reserve a time slot and manage your pet's vaccination history."}
              </p>
              <Link
                to="/auth"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <Calendar className="h-4 w-4" />
                <span>{lang === 'bn' ? 'সাইন ইন করুন' : 'Sign In to Schedule'}</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleBook} className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'নতুন ভিজিট নির্ধারণ করুন' : 'Schedule New Visit'}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'bn' ? 'পোষা প্রাণীর নাম' : 'Pet Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={petName}
                    onChange={(e) => setPetName(e.target.value)}
                    placeholder="e.g. Bruno"
                    className={FIELD_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'bn' ? 'প্রজাতি' : 'Species'}
                  </label>
                  <select
                    value={species}
                    onChange={(e) => setSpecies(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    <option value="Dog">Dog</option>
                    <option value="Cat">Cat</option>
                    <option value="Bird">Bird</option>
                    <option value="Rabbit">Rabbit</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'bn' ? 'ভিজিটের ধরন' : 'Visit Type'}
                  </label>
                  <select
                    value={visitType}
                    onChange={(e) => setVisitType(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    {VISIT_TYPES.map((vt) => (
                      <option key={vt} value={vt}>
                        {vt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'bn' ? 'পছন্দের ডাক্তার' : 'Preferred Veterinarian'}
                  </label>
                  <select
                    value={doctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                    className={FIELD_CLASS}
                  >
                    <option value="">Any Available Veterinarian</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName} ({d.specialty} · {d.location})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'bn' ? 'তারিখ' : 'Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className={`${FIELD_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {lang === 'bn' ? 'সময়' : 'Time Slot'}
                  </label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className={`${FIELD_CLASS} font-mono`}
                  >
                    {SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'নোট / টিকাদানের তথ্য (ঐচ্ছিক)' : 'Notes / Vaccination Details (Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Mention previous vaccine dates or symptoms..."
                  className={FIELD_CLASS}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <Calendar className="h-4 w-4" />
                <span>{submitting ? 'Booking...' : t('aptBookBtn')}</span>
              </button>
            </form>
          )}
        </div>

        <aside className="space-y-5 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t('aptYourVisits')}
            </h2>
            {loading ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Loading schedule...</p>
            ) : !user ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'আপনার আসন্ন ও পূর্ববর্তী ভিজিট দেখতে সাইন ইন করুন।'
                  : 'Sign in to view your upcoming and past veterinary visits.'}
              </p>
            ) : appointments.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'এখনও কোনো অ্যাপয়েন্টমেন্ট নেই।' : 'No appointments scheduled yet.'}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {appointments.map((a) => (
                  <li key={a.id} className="py-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {a.petName} · {a.visitType}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                          <Clock className="h-3 w-3 text-teal-700 dark:text-teal-400" />
                          <span>
                            {a.appointmentDate} · {a.timeSlot}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {a.doctorName} · {a.status}
                        </p>
                      </div>
                      {a.status === 'Scheduled' && (
                        <button
                          type="button"
                          onClick={() => cancelAppointment(a.id)}
                          className="text-xs font-semibold text-red-700 hover:underline dark:text-red-400"
                        >
                          {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
