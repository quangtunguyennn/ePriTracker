import axios from "axios";
import { clearAuth, getToken } from "./authStorage";
import { getLanguage } from "../i18n";

// Backend address from environment variables (.env.development / .env.production),
// falling back to the default IIS Express address used when running from Visual Studio
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://localhost:44338";

const api = axios.create({ baseURL: API_BASE_URL });

// Attach the JWT to every request (when signed in)
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && !config.skipAuth && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // The backend returns error messages in the user's selected language
  config.headers["Accept-Language"] = getLanguage();
  return config;
});

// Expired / invalid token → clear the session and go to the Login page.
// Only for requests that SENT a token: a wrong password at sign-in (no token) still lets the page show its own error.
// Requests that handle 401 themselves pass { skipAuthRedirect: true }.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = !!error.config?.headers?.Authorization;
    if (sentToken) delete error.config.headers.Authorization;
    if (error.response?.status === 401 && sentToken && !error.config?.skipAuthRedirect) {
      clearAuth();
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  },
);

/** Gets the error message returned by the backend ({ message }), or the default sentence if there is none. */
export const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || fallback;

export default api;
