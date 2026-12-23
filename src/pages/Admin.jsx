import { useLayoutEffect, useRef, useState } from 'react';
import { clearAuth } from '../api/authStorage';
import MonitoringPanel from './admin/MonitoringPanel';
import GoldenSignalsPanel from './admin/GoldenSignalsPanel';
import StatsPanel from './admin/StatsPanel';
import EventsPanel from './admin/EventsPanel';
import BlogPanel from './admin/BlogPanel';
import UsersPanel from './admin/UsersPanel';
import Brand from '../components/Brand';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useTranslation } from 'react-i18next';
import { Activity, CalendarDays, FileText, Gauge, LayoutDashboard, LogOut, UsersRound } from 'lucide-react';
import { confirmAdminAction } from './admin/dialog';
import { onViewChange } from '../appUpdates';

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', subtitle: 'How people are using ePriTracker', Icon: LayoutDashboard },
  { id: 'monitoring', label: 'Scraper Monitoring', subtitle: 'Health of the scrapers and background jobs', Icon: Activity },
  { id: 'golden', label: 'Golden Signals', subtitle: 'Latency, traffic, errors and saturation of the last 60 minutes', Icon: Gauge },
  { id: 'events', label: 'Event Management', subtitle: 'Tiki events you publish and events the other platforms publish automatically', Icon: CalendarDays },
  { id: 'blog', label: 'Blog Management', subtitle: 'Manage articles, categories, and publishing', Icon: FileText },
  { id: 'users', label: 'User Management', subtitle: 'Find and manage user accounts', Icon: UsersRound },
];

const MENU_KEY = 'admin.activeMenu';

export default function Admin() {
  const { t } = useTranslation();
  // The open section survives a reload of this browser tab (F5, or the automatic switch to a new version)
  const [activeMenu, setActiveMenu] = useState(() => {
    try {
      const saved = sessionStorage.getItem(MENU_KEY);
      return MENU_ITEMS.some((m) => m.id === saved) ? saved : 'events';
    } catch {
      return 'events';
    }
  });
  const mainRef = useRef(null);

  useLayoutEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [activeMenu]);

  // Opening a section is also a safe moment to move to a new deploy (appUpdates.js): the section is stored first,
  // so the reload opens it again
  const openSection = (id) => {
    try { sessionStorage.setItem(MENU_KEY, id); } catch { /* storage unavailable */ }
    setActiveMenu(id);
    onViewChange();
  };

  const current = MENU_ITEMS.find(m => m.id === activeMenu);

  // label / subtitle are English sentences (translation keys) – translated at render time with t(...)
  // Sign out: clear the session in localStorage (like the Logout button on user pages) and go to the sign-in page
  const handleLogout = async () => {
    if (!await confirmAdminAction({ title: t('Log out'), message: t('Log out of the admin panel?'), confirmLabel: t('Log out') })) return;
    clearAuth();
    window.location.href = '/login';
  };

  return (
    <>
      <div className="flex flex-col md:flex-row min-h-screen md:h-screen bg-[#F5F8FC] font-sans text-slate-800">
        <aside className="w-full shrink-0 border-b border-slate-200 bg-white font-inter md:flex md:h-screen md:w-72 md:flex-col md:border-b-0 md:border-r">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <Brand imageClassName="h-10 w-40 sm:h-10 sm:w-40" />
              <button type="button" onClick={handleLogout} aria-label={t('Log out')} title={t('Log out')}
                className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 md:hidden">
                <LogOut size={19} aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">{t("Admin Panel")}</p>
              <LanguageSwitcher />
            </div>
          </div>
          <nav aria-label={t('Admin navigation')} className="flex gap-2 overflow-x-auto p-3 md:flex-1 md:flex-col md:gap-1.5 md:overflow-x-hidden md:overflow-y-auto md:p-4">
            {MENU_ITEMS.map((item) => {
              const active = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 md:w-full ${active
                    ? 'border-blue-200 bg-blue-50 text-blue-800'
                    : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                >
                  <item.Icon size={18} className={active ? 'text-blue-600' : 'text-slate-400'} aria-hidden="true" />
                  <span className="whitespace-nowrap">{t(item.label)}</span>
                </button>
              );
            })}
          </nav>
          <div className="hidden border-t border-slate-100 p-4 md:block">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              <LogOut size={18} aria-hidden="true" />
              {t("Log out")}
            </button>
          </div>
        </aside>

        <main ref={mainRef} className={`flex-1 min-w-0 p-4 md:p-8 overflow-y-auto ${activeMenu === 'dashboard' ? '' : 'font-inter'}`}>
          <header className="mb-8">
            <h2 className="text-3xl font-urbanist font-bold text-slate-900">{current && t(current.label)}</h2>
            {current?.subtitle && <p className="mt-1 text-sm text-slate-500">{t(current.subtitle)}</p>}
          </header>

          {activeMenu === 'dashboard' && <StatsPanel />}
          {activeMenu === 'monitoring' && <MonitoringPanel />}
          {activeMenu === 'golden' && <GoldenSignalsPanel />}
          {activeMenu === 'blog' && <BlogPanel />}
          {activeMenu === 'users' && <UsersPanel />}

          {/* Keep the events panel in the tree (only hidden) so scanned lists are not lost when switching tabs */}
          <div className={activeMenu === 'events' ? '' : 'hidden'}>
            <EventsPanel />
          </div>

        </main>
      </div>
    </>
  );
}
