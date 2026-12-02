import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { clearAuth, isLoggedIn as hasToken } from "../api/authStorage";
import { getMe } from "../api/authApi";
import Brand from "./Brand";
import LanguageSwitcher from "./LanguageSwitcher";
import NotificationBell from "./NotificationBell";
import UserIcon from "./UserIcon";

function getInitials(name) {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  return words.slice(-2).map((word) => [...word][0].toLocaleUpperCase()).join("") || "U";
}

const links = [
  { to: "/", key: "Home", end: true },
  { to: "/about", key: "About Us" },
  { to: "/products", key: "Price Tracker" },
  { to: "/events", key: "Events" },
  { to: "/blog", key: "Blogs" },
  { to: "/contact", key: "Contact" },
];

export default function Navbar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(() => hasToken());
  const [initials, setInitials] = useState("U");
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(null);
  const [navVisible, setNavVisible] = useState(true);
  const [pointerOverNav, setPointerOverNav] = useState(false);
  const navRef = useRef(null);
  const desktopUserRef = useRef(null);
  const mobileUserRef = useRef(null);
  const previousScrollY = useRef(0);

  useEffect(() => {
    setUserMenuOpen(null);
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const root = userMenuOpen === "desktop" ? desktopUserRef : mobileUserRef;
    const onPointer = (event) => {
      if (root.current && !root.current.contains(event.target)) setUserMenuOpen(null);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setUserMenuOpen(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (!isLoggedIn) return undefined;
    let active = true;
    let profileUpdated = false;
    const handleProfileUpdated = (event) => {
      profileUpdated = true;
      setInitials(getInitials(event.detail.userName));
    };
    window.addEventListener("account-profile-updated", handleProfileUpdated);
    getMe()
      .then((me) => {
        if (active && !profileUpdated) setInitials(getInitials(me.userName));
      })
      .catch((error) => {
        if (!active || profileUpdated) return;
        if (error.response?.status === 401) {
          clearAuth();
          setIsLoggedIn(false);
        } else {
          console.error("Failed to load user initials:", error);
        }
      });
    return () => {
      active = false;
      window.removeEventListener("account-profile-updated", handleProfileUpdated);
    };
  }, [isLoggedIn]);

  useEffect(() => {
    previousScrollY.current = window.scrollY;
    let frameId = 0;

    const handleScroll = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        const scrollDelta = currentScrollY - previousScrollY.current;
        const hasFocusedContent = navRef.current?.contains(document.activeElement);

        if (menuOpen || pointerOverNav || hasFocusedContent || currentScrollY <= 24) {
          setNavVisible(true);
        } else if (scrollDelta > 6) {
          setNavVisible(false);
        } else if (scrollDelta < -6) {
          setNavVisible(true);
        }

        previousScrollY.current = currentScrollY;
        frameId = 0;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [menuOpen, pointerOverNav]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  const closeMenu = () => { setMenuOpen(false); setUserMenuOpen(null); };
  const openMenu = () => {
    setNavVisible(true);
    setMenuOpen(true);
  };
  const linkClass = ({ isActive }) =>
    `flex items-center rounded-xl px-4 text-sm font-gg text-[15px] font-semibold transition-colors ${
      isActive ? "bg-orange-50 text-orange-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
    }`;

  return (
    <>
    <nav
      ref={navRef}
      onMouseEnter={() => {
        setPointerOverNav(true);
        setNavVisible(true);
      }}
      onMouseLeave={() => setPointerOverNav(false)}
      onFocusCapture={() => setNavVisible(true)}
      style={{ transform: navVisible || menuOpen ? "translateY(0)" : "translateY(calc(-100% + 12px))" }}
      className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.04] transition-transform duration-300 ease-in-out will-change-transform"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-[4.5rem] items-center justify-between gap-4">
          <Brand imageClassName="h-10 w-44 sm:h-12 sm:w-48" />

          <div className="hidden items-center gap-0.5 xl:flex">
            {links.map(({ to, key, end }) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                {t(key)}
              </NavLink>
            ))}
          </div>

          <div className="hidden items-center gap-3 xl:flex">
            <LanguageSwitcher />
            {isLoggedIn ? (
              <>
                <NotificationBell enabled />
                <div ref={desktopUserRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((open) => open === "desktop" ? null : "desktop")}
                    aria-label={t("User menu")}
                    aria-expanded={userMenuOpen === "desktop"}
                    aria-haspopup="true"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-sm font-bold tracking-wide text-white transition hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
                  >
                    {initials}
                  </button>
                  {userMenuOpen === "desktop" && <UserIcon onClose={() => setUserMenuOpen(null)} />}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                  {t("Log in")}
                </Link>
                <Link to="/register" className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">
                  {t("Register")}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={openMenu}
            aria-label={t("Open menu")}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 xl:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
    <div
      className={`fixed inset-0 z-50 overflow-hidden transition-[visibility] duration-300 xl:hidden ${
          menuOpen ? "visible" : "invisible delay-300"
        }`}
        aria-hidden={!menuOpen}
      >
        <button
          type="button"
          tabIndex={menuOpen ? 0 : -1}
          aria-label={t("Close menu")}
          onClick={closeMenu}
          className={`absolute inset-0 h-full w-full bg-slate-950/45 transition-opacity duration-300 ${
            menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />
        <aside
          role="dialog"
          aria-modal={menuOpen}
          aria-label={t("Navigation menu")}
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          className={`absolute inset-y-0 right-0 flex w-80 max-w-[88vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
            menuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex h-[5.5rem] items-center justify-between border-b border-slate-100 px-5">
            <Brand />
            <button
              type="button"
              onClick={closeMenu}
              aria-label={t("Close menu")}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label={t("Navigation menu")} className="flex-1 space-y-1 overflow-y-auto p-4">
            {links.map(({ to, key, end }) => (
              <NavLink key={to} to={to} end={end} onClick={closeMenu} className={linkClass}>
                {t(key)}
              </NavLink>
            ))}
          </nav>

          <div className="space-y-4 border-t border-slate-100 p-5">
            <div className="flex items-center justify-between">
              <LanguageSwitcher />
              {isLoggedIn && <NotificationBell enabled />}
            </div>
            {isLoggedIn ? (
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <div ref={mobileUserRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((open) => open === "mobile" ? null : "mobile")}
                    aria-label={t("User menu")}
                    aria-expanded={userMenuOpen === "mobile"}
                    aria-haspopup="true"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white"
                  >
                    {initials}
                  </button>
                  {userMenuOpen === "mobile" && <UserIcon className="bottom-14 left-0" onClose={closeMenu} />}
                </div>
                <p className="min-w-0 flex-1 text-sm font-medium text-slate-600">{t("Signed in")}</p>
                <Link to="/settings" onClick={closeMenu} className="text-sm font-semibold text-orange-700">
                  {t("Settings")}
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={closeMenu} className="rounded-xl border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-slate-700">
                  {t("Log in")}
                </Link>
                <Link to="/register" onClick={closeMenu} className="rounded-xl bg-orange-600 px-3 py-2.5 text-center text-sm font-semibold text-white">
                  {t("Register")}
                </Link>
              </div>
            )}
          </div>
        </aside>
    </div>
    </>
  );
}
