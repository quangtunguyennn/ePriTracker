// E-commerce platform badge (Tiki, CellphoneS...) – renders nothing when the platform is unknown
const PLATFORMS = {
  Tiki: { style: "bg-sky-50 text-sky-700 border-sky-200", logo: "/tiki-logo.jpg" },
  CellphoneS: { style: "bg-rose-50 text-rose-700 border-rose-200", logo: "/cellphones-logo.jpg", crop: true },
  HACOM: { style: "bg-blue-50 text-blue-700 border-blue-200", logo: "/logo-hacom-compressed.png" },
  GearVN: { style: "bg-red-50 text-red-700 border-red-200", logo: "/gearvn-logo.png", crop: true },
};

export default function PlatformBadge({ platform, className = "" }) {
  if (!platform) return null;

  const platformInfo = PLATFORMS[platform];

  return (
    <span
      title={platform}
      className={`inline-flex items-center justify-center whitespace-nowrap px-1.5 py-1 rounded-full border text-[11px] leading-none font-bold font-syne tracking-wide ${
        platformInfo?.style ?? "bg-slate-50 text-slate-700 border-slate-200"
      } ${className}`}
    >
      {platformInfo?.logo ? (
        <span className="flex h-6 w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-md bg-white">
          <img
            src={platformInfo.logo}
            alt={platform}
            className={platformInfo.crop ? "h-auto w-full max-w-none" : "h-full w-full object-contain"}
          />
        </span>
      ) : platform}
    </span>
  );
}
