import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { usePreferences } from '../context/PreferencesContext';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { canInstall, isInstalled, hasNativePrompt, isIOS, install } = usePWAInstall();
  const { t } = usePreferences();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || !canInstall) return null;

  const handleClick = async () => {
    if (hasNativePrompt) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300 whitespace-nowrap'
            : 'inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/70 dark:text-teal-200 dark:hover:bg-teal-900/70 whitespace-nowrap'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{t('installApp')}</span>
      </button>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t('installApp')} · {t('brand')}
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close install instructions"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Add this web app to your iPhone or iPad home screen for quick emergency access:
            </p>
            <ol className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                  01
                </span>
                <span>
                  Tap the <Share className="inline h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />{' '}
                  Share button in Safari.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                  02
                </span>
                <span>Scroll down and select &ldquo;Add to Home Screen&rdquo;.</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
                  03
                </span>
                <span>Tap &ldquo;Add&rdquo; to launch in standalone app mode.</span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
