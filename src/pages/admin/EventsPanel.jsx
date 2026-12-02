import { useState } from 'react';
import AutoEventsPanel from './AutoEventsPanel';
import TikiEventsPanel from './TikiEventsPanel';
import { useTranslation } from 'react-i18next';

const TABS = [
  { id: 'tiki', label: 'Tiki (manual review)' },
  { id: 'auto', label: 'Auto-published platforms' },
];

// Tab "Event Management": Tiki do Admin duyệt (như cũ) + sàn tự đăng sự kiện
export default function EventsPanel() {
  const { t } = useTranslation();
  const [tab, setTab] = useState('tiki');
  const [autoOpened, setAutoOpened] = useState(false); // chỉ tải sự kiện tự đăng khi mở tab lần đầu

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

      {/* Cả hai giữ trong cây (chỉ ẩn) để không mất danh sách khi chuyển qua lại */}
      <div className={tab === 'tiki' ? '' : 'hidden'}><TikiEventsPanel /></div>
      {autoOpened && <div className={tab === 'auto' ? '' : 'hidden'}><AutoEventsPanel /></div>}
    </div>
  );
}
