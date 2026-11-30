import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut, RefreshCw, Siren, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

interface OpenCase {
  id: number;
  applicant: string;
  phone: string;
  category: string;
  desc: string;
  location: string;
  area: string;
  image?: string;
  status: string;
}

interface PatientCase extends OpenCase {
  treatmentId: number;
  medicine: string;
  notes: string;
  updated?: string;
}

interface Medicine {
  id: number;
  name: string;
  dosage: string;
  category: string;
}

interface DoctorAppointment {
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

export function DoctorDashboard() {
  const { user, logout } = useAuth();
  const { t, lang } = usePreferences();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'patients' | 'open' | 'appointments'>('patients');
  const [patients, setPatients] = useState<PatientCase[]>([]);
  const [openCases, setOpenCases] = useState<OpenCase[]>([]);
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [draftMedicine, setDraftMedicine] = useState<Record<number, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [myPts, open, meds, appts] = await Promise.all([
        apiFetch<PatientCase[]>('/api/doctor/my_patients'),
        apiFetch<OpenCase[]>('/api/doctor/cases'),
        apiFetch<Medicine[]>('/api/medicines/list'),
        apiFetch<DoctorAppointment[]>('/api/appointments'),
      ]);
      setPatients(myPts);
      setOpenCases(open);
      setMedicines(meds);
      setAppointments(appts);
      const nextMed: Record<number, string> = {};
      const nextNotes: Record<number, string> = {};
      for (const p of myPts) {
        nextMed[p.treatmentId] = p.medicine || (meds[0]?.name ?? '');
        nextNotes[p.treatmentId] = p.notes || '';
      }
      setDraftMedicine(nextMed);
      setDraftNotes(nextNotes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load clinical queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const assignToMe = async (caseId: number) => {
    setError(null);
    try {
      await apiFetch('/api/doctor/assign_to_me', {
        method: 'POST',
        body: JSON.stringify({ caseId }),
      });
      setNotice(`Case #${caseId} assigned to your patient list.`);
      await loadAll();
      setTab('patients');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assign case.');
    }
  };

  const prescribeAndSave = async (treatmentId: number) => {
    setError(null);
    try {
      await apiFetch('/api/treatment/assign_medicine', {
        method: 'POST',
        body: JSON.stringify({
          treatmentId,
          medicine: draftMedicine[treatmentId] || '',
          notes: draftNotes[treatmentId] || '',
        }),
      });
      setNotice(`Prescription and notes saved for treatment #${treatmentId}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save treatment plan.');
    }
  };

  const markRecovered = async (treatmentId: number) => {
    setError(null);
    try {
      await apiFetch('/api/treatment/update_status', {
        method: 'POST',
        body: JSON.stringify({
          treatmentId,
          status: 'Completed',
          notes: draftNotes[treatmentId] || 'Recovered and cleared.',
        }),
      });
      setNotice(`Treatment #${treatmentId} marked as Completed.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark treatment completed.');
    }
  };

  const requestRescue = async (caseId: number) => {
    setError(null);
    try {
      const res = await apiFetch<{ success: boolean; message?: string }>(
        '/api/doctor/request_rescue',
        {
          method: 'POST',
          body: JSON.stringify({ id: caseId }),
        },
      );
      setNotice(res.message || `Rescue unit dispatched for case #${caseId}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to dispatch rescue.');
    }
  };

  const updateAppointmentStatus = async (
    id: number,
    status: 'Confirmed' | 'Completed' | 'Cancelled',
  ) => {
    setError(null);
    try {
      await apiFetch(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(`Appointment #${id} marked ${status}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update appointment.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            PORTAL / DOCTOR · Specialty: {user?.specialty || 'General Vet'}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {user?.fullName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/triage"
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('navTriage')}</span>
          </Link>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t('refresh')}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('signOut')}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="mt-5 flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
          <span>{notice}</span>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('patients')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'patients'
              ? 'bg-teal-700 text-white dark:bg-teal-600'
              : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          {lang === 'bn' ? `আমার রোগী (${patients.length})` : `My Assigned Patients (${patients.length})`}
        </button>
        <button
          type="button"
          onClick={() => setTab('open')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'open'
              ? 'bg-teal-700 text-white dark:bg-teal-600'
              : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          {lang === 'bn'
            ? `অনির্ধারিত জরুরি কেস (${openCases.length})`
            : `Unassigned Emergency Queue (${openCases.length})`}
        </button>
        <button
          type="button"
          onClick={() => setTab('appointments')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'appointments'
              ? 'bg-teal-700 text-white dark:bg-teal-600'
              : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          {lang === 'bn'
            ? `ক্লিনিক অ্যাপয়েন্টমেন্ট (${appointments.length})`
            : `Clinic Appointments (${appointments.length})`}
        </button>
      </div>

      {loading ? (
        <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">Loading clinical queue...</p>
      ) : tab === 'patients' ? (
        <div className="mt-6 space-y-4">
          {patients.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              No patients assigned to you yet. Switch to the Unassigned Emergency Queue to claim a
              case.
            </div>
          ) : (
            patients.map((pt) => (
              <article
                key={pt.treatmentId}
                className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div className="flex gap-4">
                    {pt.image && (
                      <img
                        src={pt.image}
                        alt={`Case #${pt.id}`}
                        referrerPolicy="no-referrer"
                        className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                      />
                    )}
                    <div>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        CASE #{pt.id} · {pt.category} · {pt.area} · Status: {pt.status}
                      </p>
                      <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                        Reporter: {pt.applicant} ({pt.phone})
                      </h2>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{pt.desc}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Location: {pt.location}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => requestRescue(pt.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-900/60"
                    >
                      <Siren className="h-3.5 w-3.5" />
                      <span>Dispatch Rescue</span>
                    </button>
                    {pt.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => markRecovered(pt.treatmentId)}
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                      >
                        Mark Recovered
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Prescribe Medicine
                    </label>
                    <select
                      value={draftMedicine[pt.treatmentId] || ''}
                      onChange={(e) =>
                        setDraftMedicine((prev) => ({
                          ...prev,
                          [pt.treatmentId]: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="">Select medicine...</option>
                      {medicines.map((m) => (
                        <option key={m.id} value={`${m.name} (${m.dosage})`}>
                          {m.name} — {m.dosage}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Clinical Notes
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="text"
                        value={draftNotes[pt.treatmentId] || ''}
                        onChange={(e) =>
                          setDraftNotes((prev) => ({
                            ...prev,
                            [pt.treatmentId]: e.target.value,
                          }))
                        }
                        placeholder="Treatment progress, vitals, follow-up..."
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={() => prescribeAndSave(pt.treatmentId)}
                        className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap"
                      >
                        Save Plan
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      ) : tab === 'open' ? (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <th className="px-4 py-3">Case</th>
                <th className="px-4 py-3">Reporter</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {openCases.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    All incoming emergency cases are currently assigned.
                  </td>
                </tr>
              ) : (
                openCases.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {c.image && (
                          <img
                            src={c.image}
                            alt={`Case #${c.id}`}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded border border-slate-200 object-cover dark:border-slate-700"
                          />
                        )}
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          #{c.id} · {c.category}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{c.applicant}</p>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {c.phone}
                      </p>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-slate-700 dark:text-slate-300">{c.desc}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {c.area} · {c.location}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => assignToMe(c.id)}
                          className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                        >
                          Claim Case
                        </button>
                        <button
                          type="button"
                          onClick={() => requestRescue(c.id)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Dispatch Rescue
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <th className="px-4 py-3">Pet & Visit</th>
                <th className="px-4 py-3">Schedule</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {appointments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    No scheduled clinic appointments.
                  </td>
                </tr>
              ) : (
                appointments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {a.petName} ({a.species})
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{a.visitType}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                      {a.appointmentDate} · {a.timeSlot}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {a.notes || '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-teal-700 dark:text-teal-400">
                      {a.status}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {a.status === 'Scheduled' && (
                          <button
                            type="button"
                            onClick={() => updateAppointmentStatus(a.id, 'Confirmed')}
                            className="rounded-md bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
                          >
                            Confirm
                          </button>
                        )}
                        {a.status !== 'Completed' && a.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => updateAppointmentStatus(a.id, 'Completed')}
                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
