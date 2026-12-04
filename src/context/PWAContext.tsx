import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Laptop,
  MoreVertical,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { APP_DISPLAY_NAME, PLAY_STORE_URL } from '../config/pwa';
import { usePreferences } from './PreferencesContext';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type DevicePlatform = 'desktop' | 'android' | 'ios';

// Module-level early capture so beforeinstallprompt is never missed before React mounts
let earlyDeferredPrompt: BeforeInstallPromptEvent | null = null;
let earlyAppInstalled = false;
let listenersInitialized = false;

type PromptListener = (event: BeforeInstallPromptEvent | null) => void;
type InstalledListener = () => void;

const promptListeners = new Set<PromptListener>();
const installedListeners = new Set<InstalledListener>();

export function initEarlyPWAListeners(): void {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    earlyDeferredPrompt = event as BeforeInstallPromptEvent;
    promptListeners.forEach((cb) => cb(earlyDeferredPrompt));
  });

  window.addEventListener('appinstalled', () => {
    earlyAppInstalled = true;
    earlyDeferredPrompt = null;
    promptListeners.forEach((cb) => cb(null));
    installedListeners.forEach((cb) => cb());
  });
}

// Attach listeners as soon as this module is loaded
initEarlyPWAListeners();

export function detectIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true ||
    document.referrer.includes('android-app://')
  );
}

export function detectDevicePlatform(): DevicePlatform {
  if (typeof window === 'undefined') return 'desktop';
  const ua = window.navigator.userAgent || '';
  const platform = window.navigator.platform || '';

  const isIOS =
    /iphone|ipad|ipod/i.test(ua) ||
    (platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';

  if (/android/i.test(ua)) return 'android';

  return 'desktop';
}

export interface PWAContextValue {
  isStandalone: boolean;
  isInstalled: boolean;
  canTriggerNativePrompt: boolean;
  platform: DevicePlatform;
  isMobile: boolean;
  isModalOpen: boolean;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  triggerInstall: () => Promise<void>;
}

const PWAContext = createContext<PWAContextValue | null>(null);

function PWAInstallModal({
  open,
  detectedPlatform,
  onClose,
}: {
  open: boolean;
  detectedPlatform: DevicePlatform;
  onClose: () => void;
}) {
  const { lang } = usePreferences();
  const isBn = lang === 'bn';
  const [selectedTab, setSelectedTab] = useState<DevicePlatform>(detectedPlatform);

  useEffect(() => {
    if (open) {
      setSelectedTab(detectedPlatform);
    }
  }, [open, detectedPlatform]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hasPlayStoreUrl = PLAY_STORE_URL.trim().length > 0;

  const tabs: { id: DevicePlatform; label: string; icon: React.ReactNode }[] = [
    {
      id: 'desktop',
      label: isBn ? 'পিসি / ডেস্কটপ' : 'PC / Desktop',
      icon: <Laptop className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: 'android',
      label: 'Android',
      icon: <Smartphone className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: 'ios',
      label: 'iOS (Safari)',
      icon: <Share className="h-3.5 w-3.5 shrink-0" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300">
              <Download className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h3
                id="pwa-install-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                {isBn ? 'পেটস কেয়ার হাসপাতাল অ্যাপ ইনস্টল করুন' : `Install ${APP_DISPLAY_NAME}`}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'দ্রুত অ্যাক্সেস, ফুল-স্ক্রিন ভিউ ও অফলাইন সাপোর্টের জন্য ইনস্টল করুন।'
                  : 'Get instant home-screen access, full-screen view, and offline support.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Device Switcher Tabs */}
        <div
          role="tablist"
          aria-label={isBn ? 'ডিভাইস নির্বাচন করুন' : 'Select device instructions'}
          className="mt-5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950"
        >
          {tabs.map((tab) => {
            const active = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-teal-800 shadow-xs dark:bg-slate-800 dark:text-teal-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Instructions Body */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          {selectedTab === 'desktop' && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                {isBn ? 'পিসি (Chrome / Edge / Brave)' : 'PC (Chrome / Edge / Brave)'}
              </p>
              <ol className="mt-3 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    1
                  </span>
                  <span>
                    {isBn ? (
                      <>
                        ব্রাউজারের অ্যাড্রেস বারের ডান পাশে থাকা{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          ইনস্টল (⊕ / মনিটর)
                        </strong>{' '}
                        আইকনে ক্লিক করুন।
                      </>
                    ) : (
                      <>
                        Click the{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Install (⊕ / monitor)
                        </strong>{' '}
                        icon on the right side of the browser address bar.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    2
                  </span>
                  <span>
                    {isBn ? (
                      <>
                        অথবা ব্রাউজার মেনু (
                        <span className="font-mono font-bold">⋮</span> /{' '}
                        <span className="font-mono font-bold">☰</span>) খুলে{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Install {APP_DISPLAY_NAME}
                        </strong>{' '}
                        নির্বাচন করুন।
                      </>
                    ) : (
                      <>
                        Or open the browser menu (
                        <span className="font-mono font-bold">⋮</span> /{' '}
                        <span className="font-mono font-bold">☰</span>) and click{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Install {APP_DISPLAY_NAME}
                        </strong>
                        .
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    3
                  </span>
                  <span>
                    {isBn
                      ? 'কনফার্মেশন বক্সে "Install" বাটনে ক্লিক করলেই ডেস্কটপ অ্যাপটি চালু হবে।'
                      : 'Click "Install" in the confirmation prompt to add the desktop web app.'}
                  </span>
                </li>
              </ol>
            </div>
          )}

          {selectedTab === 'android' && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                {isBn ? 'অ্যান্ড্রয়েড (Chrome / Brave)' : 'Android (Chrome / Brave)'}
              </p>
              <ol className="mt-3 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    1
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    {isBn ? (
                      <>
                        ব্রাউজারের উপরের ডান কোণায় মেনু আইকনে (
                        <MoreVertical className="inline h-3.5 w-3.5 text-slate-900 dark:text-white" />
                        ) ট্যাপ করুন।
                      </>
                    ) : (
                      <>
                        Tap the browser menu icon (
                        <MoreVertical className="inline h-3.5 w-3.5 text-slate-900 dark:text-white" />
                        ) in the top-right corner.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    2
                  </span>
                  <span>
                    {isBn ? (
                      <>
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Install App
                        </strong>{' '}
                        অথবা{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Add to Home Screen
                        </strong>{' '}
                        অপশনে ট্যাপ করুন।
                      </>
                    ) : (
                      <>
                        Tap{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Install App
                        </strong>{' '}
                        or{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Add to Home Screen
                        </strong>
                        .
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    3
                  </span>
                  <span>
                    {isBn
                      ? 'কনফার্ম করতে "Install" ট্যাপ করুন — অ্যাপটি আপনার হোম স্ক্রিনে যুক্ত হয়ে যাবে।'
                      : 'Tap "Install" to confirm and add the app directly to your home screen.'}
                  </span>
                </li>
              </ol>

              {hasPlayStoreUrl && (
                <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <a
                    href={PLAY_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>
                      {isBn ? 'Google Play থেকে ডাউনলোড করুন' : 'Download on Google Play'}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}

          {selectedTab === 'ios' && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                {isBn ? 'আইফোন / আইপ্যাড (Safari)' : 'iOS (Safari)'}
              </p>
              <ol className="mt-3 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    1
                  </span>
                  <span>
                    {isBn ? (
                      <>
                        Safari ব্রাউজারের নিচে থাকা{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Share (⎙)
                        </strong>{' '}
                        আইকনে ট্যাপ করুন।
                      </>
                    ) : (
                      <>
                        Tap the{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Share (⎙)
                        </strong>{' '}
                        icon at the bottom of Safari.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    2
                  </span>
                  <span>
                    {isBn ? (
                      <>
                        নিচে স্ক্রল করে{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Add to Home Screen
                        </strong>{' '}
                        অপশনে ট্যাপ করুন।
                      </>
                    ) : (
                      <>
                        Scroll down and tap{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          Add to Home Screen
                        </strong>
                        .
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white dark:bg-teal-600">
                    3
                  </span>
                  <span>
                    {isBn
                      ? 'উপরের ডান কোণায় "Add" ট্যাপ করলেই আপনার হোম স্ক্রিনে অ্যাপ আইকন যুক্ত হবে।'
                      : 'Tap "Add" in the top-right corner to place the app on your home screen.'}
                  </span>
                </li>
              </ol>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>
              {isBn ? 'ফ্রি · কম স্টোরেজ · অটো আপডেট' : 'Free · Lightweight · Auto-updates'}
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            {isBn ? 'বুঝেছি' : 'Got it'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => earlyDeferredPrompt,
  );
  const [isStandalone, setIsStandalone] = useState<boolean>(
    () => earlyAppInstalled || detectIsStandalone(),
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(
    () => earlyAppInstalled || detectIsStandalone(),
  );
  const [platform] = useState<DevicePlatform>(() => detectDevicePlatform());
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    initEarlyPWAListeners();

    // Sync any event that arrived before mount
    if (earlyDeferredPrompt) {
      setDeferredPrompt(earlyDeferredPrompt);
    }
    if (earlyAppInstalled || detectIsStandalone()) {
      setIsStandalone(true);
      setIsInstalled(true);
    }

    const handlePromptChange: PromptListener = (event) => {
      setDeferredPrompt(event);
    };

    const handleInstalled: InstalledListener = () => {
      setIsInstalled(true);
      setIsStandalone(true);
      setDeferredPrompt(null);
      setIsModalOpen(false);
    };

    promptListeners.add(handlePromptChange);
    installedListeners.add(handleInstalled);

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsStandalone(true);
        setIsInstalled(true);
        setIsModalOpen(false);
      }
    };
    mediaQuery.addEventListener('change', handleDisplayModeChange);

    return () => {
      promptListeners.delete(handlePromptChange);
      installedListeners.delete(handleInstalled);
      mediaQuery.removeEventListener('change', handleDisplayModeChange);
    };
  }, []);

  const openInstallModal = useCallback(() => setIsModalOpen(true), []);
  const closeInstallModal = useCallback(() => setIsModalOpen(false), []);

  const triggerInstall = useCallback(async () => {
    const promptEvent = deferredPrompt ?? earlyDeferredPrompt;

    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        earlyDeferredPrompt = null;
        setDeferredPrompt(null);

        if (choice.outcome === 'accepted') {
          earlyAppInstalled = true;
          setIsInstalled(true);
          setIsStandalone(true);
        }
      } catch {
        // Fallback to manual instructions modal if native prompt fails or was already consumed
        earlyDeferredPrompt = null;
        setDeferredPrompt(null);
        setIsModalOpen(true);
      }
      return;
    }

    setIsModalOpen(true);
  }, [deferredPrompt]);

  const isMobile = platform === 'android' || platform === 'ios';

  return (
    <PWAContext.Provider
      value={{
        isStandalone,
        isInstalled,
        canTriggerNativePrompt: Boolean(deferredPrompt),
        platform,
        isMobile,
        isModalOpen,
        openInstallModal,
        closeInstallModal,
        triggerInstall,
      }}
    >
      {children}
      <PWAInstallModal
        open={isModalOpen}
        detectedPlatform={platform}
        onClose={closeInstallModal}
      />
    </PWAContext.Provider>
  );
}

export function usePWAContext(): PWAContextValue {
  const ctx = useContext(PWAContext);
  if (!ctx) {
    throw new Error('usePWAContext must be used inside PWAProvider');
  }
  return ctx;
}
