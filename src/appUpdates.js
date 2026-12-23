// Keeps an open tab on the newest deploy, without a manual refresh.
//
// index.html names the current bundle (/assets/index-<hash>.js, a new name on every build). The tab knows which bundle
// it runs; about once a minute while it is visible, and whenever it comes back into view, it reads index.html again.
// When the name differs, a new version is live and the tab switches to it at a moment nobody notices:
//   - right away when the tab goes to the background or comes back into view,
//   - otherwise on the next move to another page.
// It never reloads under someone who has typed something since the last page change (a half-written post, a form):
// then UpdateNotice offers the reload instead.

const CHECK_EVERY_MS = 60_000;
const MIN_GAP_MS = 15_000; // coming back into view does not check more often than this
const GUARD_KEY = 'app-update:reloaded-for';
const CHUNK_GUARD_KEY = 'app-update:chunk-reload';

let running = null; // bundle this tab runs
let latest = null; // newest bundle seen on the server
let blocked = null; // a bundle an automatic reload did not reach (a cache in between): no second automatic try
let typed = false; // something typed since the last page change
let lastPath = '';
let lastCheck = 0;
let checking = null;
let state = { available: false, dismissed: false };
const listeners = new Set();

function setState(next) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSnapshot = () => state;
export const dismissUpdate = () => setState({ dismissed: true });
export const reloadNow = () => window.location.reload();

const bundlePath = (src) => (src ? new URL(src, window.location.href).pathname : null);

function runningBundle() {
  return bundlePath(document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src'));
}

async function latestBundle() {
  const res = await fetch('/index.html', { cache: 'no-cache', credentials: 'same-origin' });
  if (!res.ok) return null;
  return bundlePath((await res.text()).match(/<script[^>]*\ssrc="([^"]*\/assets\/[^"]+\.js)"/)?.[1]);
}

function check() {
  if (checking) return checking;
  if (Date.now() - lastCheck < MIN_GAP_MS) return Promise.resolve(state.available);
  lastCheck = Date.now();
  checking = latestBundle()
    .then((newest) => {
      if (newest && newest !== running && newest !== latest) {
        latest = newest;
        setState({ available: true, dismissed: false });
      }
      return state.available;
    })
    .catch(() => state.available) // offline, or the server is restarting: the next check tries again
    .finally(() => { checking = null; });
  return checking;
}

// Automatic switch, once per new bundle: if the reload still brings the old page, stop and leave the notice
function switchNow() {
  if (!latest || latest === blocked) return;
  try { sessionStorage.setItem(GUARD_KEY, latest); } catch { /* storage unavailable: reload all the same */ }
  window.location.reload();
}

const switchIfIdle = (available) => { if (available && !typed) switchNow(); };

function onPageChange() {
  if (window.location.pathname === lastPath) return; // same page; only the query or hash changed (filters, tabs)
  lastPath = window.location.pathname;
  typed = false;
  if (state.available) switchNow();
}

export function startAppUpdates() {
  running = runningBundle();
  if (!running) return; // dev server: nothing to compare

  try {
    const reloadedFor = sessionStorage.getItem(GUARD_KEY);
    sessionStorage.removeItem(GUARD_KEY);
    if (reloadedFor && reloadedFor !== running) blocked = reloadedFor;
  } catch { /* storage unavailable */ }

  lastPath = window.location.pathname;
  document.addEventListener('input', () => { typed = true; }, true);

  // A real move to another page is a safe moment to switch (React Router navigates with pushState, back and forward)
  const { pushState, replaceState } = window.history;
  window.history.pushState = function pushStateThenCheck(...args) {
    const result = pushState.apply(this, args);
    onPageChange();
    return result;
  };
  window.history.replaceState = function replaceStateThenTrack(...args) {
    const result = replaceState.apply(this, args);
    lastPath = window.location.pathname; // redirects: follow them, but they are no moment to reload
    return result;
  };
  window.addEventListener('popstate', onPageChange);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') switchIfIdle(state.available); // nobody is looking
    else check().then(switchIfIdle); // coming back into view
  });
  window.addEventListener('pageshow', (event) => { // restored from the back/forward cache: may be an old page
    if (event.persisted) check().then(switchIfIdle);
  });
  setInterval(() => { if (document.visibilityState === 'visible') check(); }, CHECK_EVERY_MS);

  // A code chunk of the old build no longer exists after a deploy: load the new build instead of failing (once)
  window.addEventListener('vite:preloadError', (event) => {
    try {
      if (Date.now() - Number(sessionStorage.getItem(CHUNK_GUARD_KEY) || 0) < 30_000) return;
      sessionStorage.setItem(CHUNK_GUARD_KEY, String(Date.now()));
    } catch { return; }
    event.preventDefault();
    window.location.reload();
  });
}
