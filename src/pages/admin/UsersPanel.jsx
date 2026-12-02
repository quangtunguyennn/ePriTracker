import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, UserRound } from 'lucide-react';
import { deactivateAdminUser, getAdminUsers } from '../../api/adminApi';
import { confirmAdminAction } from './dialog';

const pageButton = 'rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500';

export default function UsersPanel() {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAdminUsers(search, page, controller.signal).then(result => {
      setData(result);
      setLoading(false);
    }).catch(err => {
      if (controller.signal.aborted) return;
      setData(null);
      setError(err.response?.status === 403 ? 'Only administrators can manage users.' : 'Unable to load users.');
      setLoading(false);
    });
    return () => controller.abort();
  }, [search, page, version]);

  const submit = event => {
    event.preventDefault();
    setPage(1);
    setSearch(input.trim());
    setNotice('');
  };

  const deactivate = async user => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      if (!await confirmAdminAction({
        title: t('Deactivate'),
        message: t('Deactivate {{name}}? They will be signed out.', { name: `${user.firstName} ${user.lastName}` }),
        confirmLabel: t('Deactivate'),
        danger: true,
      })) return;
      setError('');
      setNotice('');
      await deactivateAdminUser(user.id);
      setNotice('Account deactivated.');
      setVersion(value => value + 1);
    } catch (err) {
      setError(err.response?.status === 409 ? 'Admin accounts cannot be deactivated.' : 'Unable to deactivate this account.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return <section className="space-y-5">
    <form onSubmit={submit} className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/40 sm:p-5">
      <div className="relative min-w-0 flex-1 basis-48">
        <label className="sr-only" htmlFor="user-search">{t('Search by name or email')}</label>
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input id="user-search" type="search" maxLength={200} value={input} onChange={event => setInput(event.target.value)}
          placeholder={t('Search by name or email')} className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-11 pr-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20" />
      </div>
      <button className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500" type="submit">{t('Search')}</button>
    </form>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{t(error)}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{t(notice)}</p>}
    {loading && <p role="status" className="py-6 text-center text-sm text-slate-500">{t('Loading users…')}</p>}
    {!loading && data && <div className="space-y-3">
      <p className="text-sm font-medium text-slate-500">{t('{{count}} accounts', { count: data.total })}</p>
      {data.items.length === 0 && <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">{t('No users found.')}</p>}
      {data.items.map(user => {
        const isAdmin = user.roles.includes('Admin');
        return <article key={user.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/40 sm:p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><UserRound size={19} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-sm font-semibold text-slate-900">{user.firstName} {user.lastName}</h3>
            <p className="mt-1 break-all text-sm text-slate-500">{user.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className={`rounded-full px-2 py-0.5 font-semibold ${user.isActive === true ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{user.isActive === true ? t('Active') : t('Inactive')}</span>
              <span className="text-slate-500">{user.emailVerified ? t('Email verified') : t('Email not verified')}</span>
              {user.roles.length > 0 && <span className="text-slate-500">· {user.roles.join(', ')}</span>}
            </div>
          </div>
          <button type="button" disabled={busy || isAdmin || user.isActive !== true}
            title={isAdmin ? t('Admin accounts cannot be deactivated.') : undefined}
            onClick={() => deactivate(user)}
            className="rounded-lg border border-rose-200 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500">
            {t('Deactivate')}
          </button>
        </article>;
      })}
      <div className="flex items-center gap-3 pt-1 text-sm text-slate-600">
        <button type="button" className={pageButton} disabled={page === 1 || busy} onClick={() => setPage(value => value - 1)}>{t('Previous')}</button>
        <span>{t('Page {{page}}', { page })}</span>
        <button type="button" className={pageButton} disabled={page * data.pageSize >= data.total || busy} onClick={() => setPage(value => value + 1)}>{t('Next')}</button>
      </div>
    </div>}
  </section>;
}
