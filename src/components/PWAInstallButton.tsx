import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { usePreferences } from '../context/PreferencesContext';

export type PWAInstallButtonVariant = 'navbar' | 'hero' | 'drawer' | 'compact';

interface PWAInstallButtonProps {
  compact?: boolean;
  variant?: PWAInstallButtonVariant;
  className?: string;
  onAction?: () => void;
}

export function PWAInstallButton({
  compact = false,
  variant,
  className = '',
  onAction,
}: PWAInstallButtonProps) {
  const { isStandalone, isInstalled, isMobile, triggerInstall } = usePWAInstall();
  const { t } = usePreferences();

  // Hide completely ONLY when already running as an installed PWA / TWA
  if (isStandalone || isInstalled) return null;

  const resolvedVariant: PWAInstallButtonVariant = variant ?? (compact ? 'compact' : 'hero');
  const label = isMobile ? t('getApp') : t('installApp');
  const tooltip = isMobile ? t('installMobileTooltip') : t('installDesktopTooltip');
  const Icon = isMobile ? Smartphone : Download;

  const handleClick = async () => {
    onAction?.();
    await triggerInstall();
  };

  const variantClasses: Record<PWAInstallButtonVariant, string> = {
    navbar:
      'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-800/80 dark:bg-teal-950/70 dark:text-teal-300 dark:hover:bg-teal-900/70 whitespace-nowrap shrink-0',
    hero:
      'inline-flex items-center justify-center gap-2 rounded-lg border border-teal-400/45 bg-teal-500/20 px-5 py-3 text-sm font-semibold text-teal-50 backdrop-blur-sm transition hover:bg-teal-500/30 whitespace-nowrap',
    drawer:
      'inline-flex w-full items-center justify-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-800/80 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60',
    compact:
      'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-teal-500 dark:hover:text-teal-300 whitespace-nowrap',
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={tooltip}
      aria-label={tooltip}
      className={`${variantClasses[resolvedVariant]} ${className}`.trim()}
    >
      <Icon className={resolvedVariant === 'hero' ? 'h-4 w-4 shrink-0 text-teal-300' : 'h-3.5 w-3.5 shrink-0'} />
      <span>{label}</span>
    </button>
  );
}
