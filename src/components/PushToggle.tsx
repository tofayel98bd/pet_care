import { useEffect, useState } from 'react';
import { Bell, BellRing } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { usePreferences } from '../context/PreferencesContext';

export function PushToggle() {
  const { t } = usePreferences();
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ subscribed: boolean }>('/api/v1/realtime/push/status', { skipAuthRefresh: true })
      .then((res) => setSubscribed(Boolean(res.subscribed)))
      .catch(() => {
        // ignore if offline
      });
  }, []);

  const handleEnable = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      let permission: NotificationPermission = 'default';
      if (typeof Notification !== 'undefined') {
        permission = await Notification.requestPermission();
      }

      if (permission === 'denied') {
        setFeedback('Browser notifications are blocked in site settings.');
        return;
      }

      await apiFetch('/api/v1/realtime/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({
          endpoint: `webpush://${window.location.origin}/client`,
          topics: ['emergency-updates', 'rescue-dispatch', 'order-status'],
        }),
      });
      setSubscribed(true);
      setFeedback('Rescue and order alerts enabled.');
    } catch {
      setFeedback('Could not update alert subscription right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={handleEnable}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-600 hover:text-teal-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300 whitespace-nowrap"
      >
        {subscribed ? (
          <>
            <BellRing className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t('alertsActive')}</span>
          </>
        ) : (
          <>
            <Bell className="h-3.5 w-3.5" />
            <span>{busy ? '...' : t('enablePush')}</span>
          </>
        )}
      </button>
      {feedback && <span className="text-xs text-slate-600 dark:text-slate-400">{feedback}</span>}
    </div>
  );
}
