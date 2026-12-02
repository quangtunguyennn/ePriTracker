import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { updateProfile } from "../../api/authApi";
import { validName, validProfile } from "../../api/accountSettings";

const inputClass = "w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-60";

export default function ProfileSettings({ account, onUpdated, onSessionExpired }) {
  const { t } = useTranslation();
  const [firstName, setFirstName] = useState(account.firstName ?? "");
  const [lastName, setLastName] = useState(account.lastName ?? "");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(false);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    setFirstName(account.firstName ?? "");
    setLastName(account.lastName ?? "");
  }, [account.firstName, account.lastName]);

  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    if (!validName(firstName) || !validName(lastName)) {
      setError("First and last names must contain 1 to 50 characters.");
      return;
    }
    busy.current = true;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const updated = await updateProfile(firstName.trim(), lastName.trim());
      if (!mounted.current) return;
      if (!validProfile(updated)) {
        console.error("Unable to confirm profile update: invalid account response.");
        setError("Could not confirm the profile update. Reload to check your saved details.");
        return;
      }
      onUpdated(updated);
      setFirstName(updated.firstName);
      setLastName(updated.lastName);
      setMessage("Profile updated.");
    } catch (err) {
      if (!mounted.current) return;
      if (err.response?.status === 401) onSessionExpired();
      else if (err.response?.status === 404) setError("This account is unavailable. Please contact support.");
      else if (err.response?.status === 403) setError("Profile updates are not available for this account.");
      else if (err.response?.status === 400) setError("First and last names must contain 1 to 50 characters.");
      else setError("Could not confirm the profile update. Reload to check your saved details.");
    } finally {
      busy.current = false;
      if (mounted.current) setLoading(false);
    }
  }

  if (!validProfile(account)) return <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <h2 className="text-xl font-semibold text-slate-900">{t("Profile")}</h2>
    <p role="alert" className="mt-3 text-sm text-red-700">{t("Profile details are unavailable. Please try again later.")}</p>
  </section>;

  const admin = account.roles.includes("Admin");
  return <section className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <div>
      <h2 className="text-xl font-semibold text-slate-900">{t("Profile")}</h2>
      <p className="mt-1 text-sm text-slate-500">{account.userEmail}</p>
    </div>
    {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{t(message)}</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}
    {admin ? <p className="text-sm text-slate-600">{t("Profile updates are not available for this account.")}</p> :
      <form onSubmit={submit} className="space-y-4" aria-busy={loading}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="profile-first-name" className="block text-sm font-medium text-slate-700">{t("First name")}</label>
            <input id="profile-first-name" autoComplete="given-name" maxLength={50} required value={firstName} onChange={(e) => setFirstName(e.target.value)} disabled={loading} className={inputClass} />
          </div>
          <div className="space-y-1">
            <label htmlFor="profile-last-name" className="block text-sm font-medium text-slate-700">{t("Last name")}</label>
            <input id="profile-last-name" autoComplete="family-name" maxLength={50} required value={lastName} onChange={(e) => setLastName(e.target.value)} disabled={loading} className={inputClass} />
          </div>
        </div>
        <button type="submit" disabled={loading} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">{t(loading ? "Saving..." : "Save changes")}</button>
      </form>}
  </section>;
}
