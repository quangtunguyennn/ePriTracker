import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import { dismissUpdate, getSnapshot, reloadNow, subscribe } from '../appUpdates';

const SHOW_AFTER_MS = 1500; // an automatic switch reloads the page sooner than this: the notice would only flash

// Shown only while a new version is live and the tab could not switch to it on its own yet
// (something was typed on this page, or the tab stayed in view without moving to another page) – see appUpdates.js
export default function UpdateNotice() {
  const { t } = useTranslation();
  const { available, dismissed } = useSyncExternalStore(subscribe, getSnapshot);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (!available) return undefined;
    const timer = setTimeout(() => setWaited(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [available]);
  if (!available || !waited || dismissed) return null;

  return (
    <div role="status" aria-live="polite"
      className="fixed inset-x-0 bottom-4 z-[1000] mx-auto flex w-fit max-w-[calc(100%-2rem)] flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 font-inter text-sm text-slate-700 shadow-lg">
      <RefreshCw size={16} className="shrink-0 text-orange-700" aria-hidden="true" />
      <span>{t('A new version of the site is available.')}</span>
      <span className="flex items-center gap-2">
        <button type="button" onClick={reloadNow}
          className="rounded-lg bg-orange-700 px-3 py-1.5 font-semibold text-white hover:bg-orange-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">
          {t('Reload')}
        </button>
        <button type="button" onClick={dismissUpdate}
          className="rounded-lg px-2.5 py-1.5 font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">
          {t('Not now')}
        </button>
      </span>
    </div>
  );
}
