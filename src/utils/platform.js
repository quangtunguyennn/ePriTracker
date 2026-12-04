// Detects the e-commerce platform from a product link (matches the backend strategies: TikiScraper, CellphoneSScraper, HacomScraper, GearvnScraper)
const PLATFORMS = [
  { name: "Tiki", hosts: ["tiki.vn"] },
  { name: "CellphoneS", hosts: ["cellphones.com.vn"] },
  { name: "HACOM", hosts: ["hacom.vn"] },
  { name: "GearVN", hosts: ["gearvn.com"] },
];

/** @returns {string|null} Platform name, e.g. "Tiki"; null if not recognised. */
export const getPlatformFromUrl = (url) => {
  if (!url) return null;
  try {
    const host = new URL(url.includes("://") ? url : `https://${url}`).hostname.toLowerCase();
    const match = PLATFORMS.find((p) =>
      p.hosts.some((h) => host === h || host.endsWith(`.${h}`)),
    );
    return match?.name ?? null;
  } catch {
    return null;
  }
};
