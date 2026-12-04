import { HubConnectionBuilder, HttpTransportType, LogLevel } from "@microsoft/signalr";
import api, { API_BASE_URL } from "./client";
import { getToken } from "./authStorage";

// ===== Notification bell (only the signed-in user's notifications) =====

/** { items, unreadCount, hasMore } – before: createdAt of the last row to load the next page. */
export const getNotifications = ({ take = 20, before } = {}) =>
  api
    .get("/api/notifications", { params: { take, before } })
    .then((res) => res.data);

export const getUnreadCount = () =>
  api.get("/api/notifications/unread-count").then((res) => res.data.count);

export const markNotificationRead = (id) =>
  api.put(`/api/notifications/${id}/read`);

export const markAllNotificationsRead = () =>
  api.put("/api/notifications/read-all");

/**
 * SignalR connection: the server only sends the "notificationsChanged" signal (no content) → the caller reloads through the API.
 * Long Polling sends the JWT in a header instead of the URL as WebSocket/SSE do in browsers.
 */
export const createNotificationConnection = () =>
  new HubConnectionBuilder()
    .withUrl(`${API_BASE_URL}/hubs/notifications`, {
      accessTokenFactory: () => getToken() ?? "",
      transport: HttpTransportType.LongPolling,
      withCredentials: false,
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(LogLevel.Warning)
    .build();

export const NOTIFICATIONS_CHANGED = "notificationsChanged";
