import { useCallback, useEffect, useRef, useState } from "react";
import {
  NOTIFICATIONS_CHANGED,
  createNotificationConnection,
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notificationApi";

const PAGE_SIZE = 20;

/** Window event fired when the server says the notifications changed – pages listen to reload data (e.g. a queued product was added). */
export const NOTIFICATIONS_CHANGED_EVENT = "epri:notifications-changed";

/**
 * Notification bell state: the unread count is always current (SignalR pushes a signal → the API is called to recount),
 * the list only loads when the bell opens. Connection lost → SignalR reconnects; on reconnect / returning to the tab → resync.
 */
export default function useNotifications({ enabled, isOpen }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const refreshCount = useCallback(async () => {
    try {
      setUnreadCount(await getUnreadCount());
    } catch {
      // network error: keep the old count, the next signal / tab return retries
    }
  }, []);

  const loadFirstPage = useCallback(async () => {
    setLoading(true);
    try {
      const page = await getNotifications({ take: PAGE_SIZE });
      setItems(page.items);
      setHasMore(page.hasMore);
      setUnreadCount(page.unreadCount);
      setLoadedOnce(true);
    } catch {
      // keep the old list
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!items.length) return;
    setLoading(true);
    try {
      const page = await getNotifications({ take: PAGE_SIZE, before: items[items.length - 1].createdAt });
      setItems((prev) => [...prev, ...page.items.filter((n) => !prev.some((p) => p.notificationId === n.notificationId))]);
      setHasMore(page.hasMore);
    } finally {
      setLoading(false);
    }
  }, [items]);

  // Realtime connection while signed in
  useEffect(() => {
    if (!enabled) return undefined;
    refreshCount();

    const connection = createNotificationConnection();
    const onChanged = () => {
      refreshCount();
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
      if (isOpenRef.current) loadFirstPage();
    };
    connection.on(NOTIFICATIONS_CHANGED, onChanged);
    connection.onreconnected(onChanged);
    connection.start().catch(() => {
      // cannot connect (server down…): the bell still works, the unread count updates when the bell opens / the tab regains focus
    });

    const onVisible = () => {
      if (document.visibilityState === "visible") onChanged();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      connection.off(NOTIFICATIONS_CHANGED, onChanged);
      connection.stop();
    };
  }, [enabled, refreshCount, loadFirstPage]);

  // Bell opened → load the latest list
  useEffect(() => {
    if (enabled && isOpen) loadFirstPage();
  }, [enabled, isOpen, loadFirstPage]);

  const markRead = useCallback(async (id) => {
    let wasUnread = false;
    setItems((prev) => prev.map((n) => {
      if (n.notificationId !== id) return n;
      wasUnread = !n.isRead;
      return { ...n, isRead: true };
    }));
    if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await markNotificationRead(id);
    } catch {
      refreshCount();
    }
  }, [refreshCount]);

  const markAllRead = useCallback(async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      refreshCount();
    }
  }, [refreshCount]);

  return { unreadCount, items, hasMore, loading, loadedOnce, loadMore, markRead, markAllRead };
}
