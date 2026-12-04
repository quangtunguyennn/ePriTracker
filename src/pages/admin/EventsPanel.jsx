import { useState } from 'react';
import AutoEventsPanel from './AutoEventsPanel';
import TikiEventsPanel from './TikiEventsPanel';
import { useTranslation } from 'react-i18next';

const TABS = [
  { id: 'tiki', label: 'Tiki (manual review)' },
  { id: 'auto', label: 'Auto-published platforms' },
];

// "Event Management" tab: Tiki reviewed by the Admin (as before) + auto-publishing platforms
export default function EventsPanel() {
  const { t } = useTranslation();
  const [tab, setTab] = useState('tiki');
  const [autoOpened, setAutoOpened] = useState(false); // only load auto-published events the first time the tab opens

  const select = (id) => {
    setTab(id);
    if (id === 'auto') setAutoOpened(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex w-full max-w-max overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {TABS.map(item => (
          <button
            key={item.id}
            aria-pressed={tab === item.id}
            onClick={() => select(item.id)}
            className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 ${tab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      {/* Both stay in the tree (only hidden) so the lists are not lost when switching */}
      <div className={tab === 'tiki' ? '' : 'hidden'}><TikiEventsPanel /></div>
      {autoOpened && <div className={tab === 'auto' ? '' : 'hidden'}><AutoEventsPanel /></div>}
    </div>
  );
}
