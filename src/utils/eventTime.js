import i18n, { getLocale } from "../i18n";

// Event end time – only when the platform publishes a real time (e.g. CellphoneS flash sale slots).
// endsAtIsExact = false: a temporary deadline extended by the system → not shown.
export const getEventEndLabel = (event) => {
  if (!event?.endsAt || !event.endsAtIsExact) return null;

  const end = new Date(event.endsAt);
  const time = end.toLocaleTimeString(getLocale(), { hour: "2-digit", minute: "2-digit" });
  const isToday = end.toDateString() === new Date().toDateString();
  const day = end.toLocaleDateString(getLocale(), { month: "short", day: "numeric" });

  return isToday ? i18n.t("Ends at {{time}} today", { time }) : i18n.t("Ends at {{time}}, {{day}}", { time, day });
};
