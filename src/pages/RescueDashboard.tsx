import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut, MapPin, Phone, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

interface Mission {
  id: number;
  applicant: string;
  category: string;
  desc: string;
  location: string;
  area: string;
  phone: string;
  image?: string;
  status: string;
  updated?: string;
}

export function RescueDashboard() {
  const { user, logout } = useAuth();
  const { t, lang } = usePreferences();
  const navigate = useNavigate();

  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMissions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<Mission[]>(`/api/rescue/${user.id}/missions`);
      setMissions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load rescue missions.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadMissions();
  }, [loadMissions]);

  const completeMission = async (caseId: number) => {
    setError(null);
    try {
      const res = await apiFetch<{ success: boolean; message?: string }>(
        `/api/rescue/complete/${caseId}`,
        { method: 'POST' },
      );
      setNotice(res.message || `Rescue mission #${caseId} handed off to doctor.`);
      await loadMissions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete mission.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const activeCount = missions.filter(
    (m) =>
      !['completed', 'awaiting doctor', 'under treatment', 'moved to adoption'].includes(
        m.status.toLowerCase(),
      ),
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            PORTAL / RESCUE UNIT · {user?.username}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {user?.fullName}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadMissions}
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

      <div className="mt-6 grid grid-cols-2 gap-4 sm:max-w-md">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'অপেক্ষমাণ উদ্ধার' : 'Pending Pickups'}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-red-700 dark:text-red-400 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'মোট নির্ধারিত মিশন' : 'Total Assigned Missions'}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {missions.length}
          </p>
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

      {loading ? (
        <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">
          Loading assigned rescue missions...
        </p>
      ) : missions.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No emergency pickups are currently assigned to your rescue unit.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {missions.map((m) => {
            const canComplete = [
              'rescue assigned',
              'rescuerequested',
              'emergency submitted',
              'assigned',
            ].includes(m.status.toLowerCase());
            return (
              <article
                key={m.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
              >
                <div className="flex gap-4">
                  {m.image && (
                    <img
                      src={m.image}
                      alt={`Mission #${m.id}`}
                      referrerPolicy="no-referrer"
                      className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                  )}
                  <div>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      CASE #{m.id} · {m.category} · Status: {m.status}
                    </p>
                    <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                      {m.desc}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                        {m.area} — {m.location}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                        {m.phone} ({m.applicant})
                      </span>
                    </div>
                  </div>
                </div>

                {canComplete ? (
                  <button
                    type="button"
                    onClick={() => completeMission(m.id)}
                    className="rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
                  >
                    {lang === 'bn'
                      ? 'উদ্ধার সম্পন্ন ও ডাক্তারের কাছে হস্তান্তর'
                      : 'Mark Rescued & Hand Off to Doctor'}
                  </button>
                ) : (
                  <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    Handed Off · {m.status}
                  </span>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
