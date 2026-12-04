// The only place that reads/writes sign-in data in localStorage
const TOKEN_KEY = "token";
const ROLES_KEY = "userRoles";

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const isLoggedIn = () => !!getToken();

export const saveAuth = (token, userRoles) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ROLES_KEY, JSON.stringify(userRoles ?? []));
};

export const clearAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLES_KEY);
};

// UI language chosen by the user (kept after sign-out). If the browser blocks localStorage → treated as not chosen.
const LANGUAGE_KEY = "language";

export const getLanguagePreference = () => {
  try {
    return localStorage.getItem(LANGUAGE_KEY);
  } catch {
    return null;
  }
};

export const saveLanguagePreference = (language) => {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // if it cannot be saved, the browser language is used next time
  }
};
