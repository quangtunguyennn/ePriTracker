import api from "./client";

// ===== Admin page (Admin accounts only) =====

/** Usage statistics: users, products, notifications, top products. */
export const getAdminStats = () =>
  api.get("/api/admin/stats").then((res) => res.data);

/** Scraping monitor: per-platform figures, Hangfire jobs, data health, recent errors. */
export const getAdminMonitoring = () =>
  api.get("/api/admin/monitoring").then((res) => res.data);

/** Four golden signals of the last 60 minutes (latency, traffic, errors, saturation) – measured in the backend, kept in memory. */
export const getGoldenSignals = () =>
  api.get("/api/admin/monitoring/golden-signals").then((res) => res.data);

/** Events of auto-publishing platforms (CellphoneS, HACOM, GearVN) + latest sync result. */
export const getAutoEvents = () =>
  api.get("/api/admin/events/auto").then((res) => res.data);

/** Sync one platform's events now (may take from a few to a few dozen seconds). */
export const syncAutoEvents = (platform) =>
  api
    .post(`/api/admin/events/auto/${encodeURIComponent(platform)}/sync`)
    .then((res) => res.data);

/** Hide (hidden = true) / show an auto-published event. */
export const setAutoEventHidden = (eventId, hidden) =>
  api
    .put(`/api/admin/events/auto/${eventId}/hidden`, { hidden })
    .then((res) => res.data);

/** Search all accounts, including inactive accounts. */
export const getAdminUsers = (search, page, signal) =>
  api.get("/api/admin/users", { params: { search: search || undefined, page }, signal }).then((res) => res.data);

/** Deactivate a non-admin account without deleting its data. */
export const deactivateAdminUser = (id) =>
  api.post(`/api/admin/users/${encodeURIComponent(id)}/deactivate`);
