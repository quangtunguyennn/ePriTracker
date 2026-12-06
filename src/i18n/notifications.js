// Builds notification sentences in the current language from the data (type + data) stored by the backend – old notifications switch language too.
// New language: add a block to MESSAGES. New notification type: add a key matching NotificationTypes in the backend.

import { DEFAULT_LANGUAGE, getLanguage } from "./index";

const LOCALES = { en: "en-US", vi: "vi-VN" };

const formatPrice = (value, lang) =>
  value == null ? null : `${Number(value).toLocaleString(LOCALES[lang] ?? LOCALES.en)} ₫`;

const MESSAGES = {
  en: {
    TargetReached: ({ productName, price, targetPrice }, lang) => ({
      title: "Price target reached",
      body: `${productName} dropped to ${formatPrice(price, lang)} (your target: ${formatPrice(targetPrice, lang)}).`,
    }),
    Delisted: ({ productName, lastPrice }, lang) => ({
      title: "Product no longer available",
      body: `${productName} was removed from the platform${lastPrice != null ? ` (last price: ${formatPrice(lastPrice, lang)})` : ""}. Price tracking has stopped.`,
    }),
    ProductAdded: ({ productName }) => ({
      title: "Product added",
      body: `${productName} was added to your tracking list.`,
    }),
    ProductAddFailed: ({ reason }) => ({
      title: "Could not add product",
      body: reason === "delisted"
        ? "This product is no longer sold on the platform."
        : "We could not read this product from the store. Please try again later.",
    }),
  },
  vi: {
    TargetReached: ({ productName, price, targetPrice }, lang) => ({
      title: "Đã chạm giá mục tiêu",
      body: `${productName} đã giảm còn ${formatPrice(price, lang)} (mục tiêu của bạn: ${formatPrice(targetPrice, lang)}).`,
    }),
    Delisted: ({ productName, lastPrice }, lang) => ({
      title: "Sản phẩm không còn trên sàn",
      body: `${productName} đã bị gỡ khỏi sàn${lastPrice != null ? ` (giá cuối cùng: ${formatPrice(lastPrice, lang)})` : ""}. Đã ngưng theo dõi giá.`,
    }),
    ProductAdded: ({ productName }) => ({
      title: "Đã thêm sản phẩm",
      body: `${productName} đã được thêm vào danh sách theo dõi.`,
    }),
    ProductAddFailed: ({ reason }) => ({
      title: "Không thêm được sản phẩm",
      body: reason === "delisted"
        ? "Sản phẩm không còn được bán trên sàn."
        : "Không đọc được sản phẩm từ sàn. Vui lòng thử lại sau.",
    }),
  },
};

/** { title, body } for a notification; unknown type / missing data → the English sentence stored by the backend. */
export function formatNotification(notification, lang = getLanguage()) {
  const build = (MESSAGES[lang] ?? MESSAGES[DEFAULT_LANGUAGE])[notification.type];
  if (build && notification.data) {
    try {
      return build(notification.data, lang);
    } catch {
      // malformed data → falls back to the stored sentence
    }
  }
  return { title: notification.title, body: notification.content };
}

const UI = {
  en: { title: "Notifications", markAll: "Mark all as read", empty: "You're all caught up", emptyHint: "Price alerts and product updates will show up here.", loadMore: "Load older", untracked: "You no longer track this product.", open: "Notifications", unread: "unread" },
  vi: { title: "Thông báo", markAll: "Đánh dấu đã đọc tất cả", empty: "Không có thông báo mới", emptyHint: "Cảnh báo giá và cập nhật sản phẩm sẽ hiện ở đây.", loadMore: "Xem cũ hơn", untracked: "Bạn không còn theo dõi sản phẩm này.", open: "Thông báo", unread: "chưa đọc" },
};

/** Bell panel labels (title, buttons…) per language. */
export const notificationUi = (lang = getLanguage()) => UI[lang] ?? UI[DEFAULT_LANGUAGE];

/** "5 minutes ago" / "5 phút trước". */
export function formatRelativeTime(date, lang = getLanguage()) {
  const seconds = Math.round((new Date(date).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(LOCALES[lang] ?? LOCALES.en, { numeric: "auto" });
  const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return rtf.format(0, "second");
}
