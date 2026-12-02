import {
  ArrowRight,
  BellRing,
  ChartNoAxesCombined,
  Check,
  Link2,
  Play,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import useMarketingMotion from "../hooks/useMarketingMotion";
import "./About.css";

const retailers = [
  { name: "Tiki", logo: "/tiki-logo.jpg" },
  { name: "CellphoneS", logo: "/cellphones-logo.jpg" },
  { name: "HACOM", logo: "/logo-hacom-compressed.png" },
  { name: "GearVN", logo: "/gearvn-logo.png" },
];

const benefits = [
  {
    Icon: BellRing,
    title: "Spend less time checking",
    description:
      "Keep products from supported stores together and get notified when a product reaches the target you set.",
  },
  {
    Icon: ChartNoAxesCombined,
    title: "See a price in context",
    description:
      "Review price history and changes alongside the latest price instead of relying on a single snapshot.",
  },
  {
    Icon: Play,
    title: "Research beyond the listing",
    description:
      "Explore YouTube video reviews and suggested products from product details when they are available.",
  },
];

const steps = [
  {
    Icon: Link2,
    number: "01",
    title: "Choose a supported store",
    description: "Start with a product you are already considering.",
  },
  {
    Icon: Target,
    number: "02",
    title: "Add it and set your terms",
    description: "Choose a target price if you want one; it is optional.",
  },
  {
    Icon: ChartNoAxesCombined,
    number: "03",
    title: "Review before you decide",
    description: "Follow price updates, history, and product research in one place.",
  },
];

export default function About() {
  const { t } = useTranslation();
  const pageRef = useMarketingMotion();

  return (
    <div ref={pageRef} className="about-page">
      <section className="about-hero">
        <div className="about-hero-glow about-hero-glow--one marketing-glow" aria-hidden="true" />
        <div className="about-hero-glow about-hero-glow--two marketing-glow" aria-hidden="true" />
        <div className="about-container about-hero-grid">
          <div className="about-hero-copy marketing-hero-copy">
            <p className="about-eyebrow about-eyebrow--light">
              <span className="about-eyebrow-mark" />
              {t("OUR PURPOSE")}
            </p>
            <h1>{t("Make your next tech purchase with a clearer point of view.")}</h1>
            <p className="about-hero-description">
              {t(
                "ePriTracker brings price history, your own target, and product research together—so you can spend less time checking and make a more informed choice.",
              )}
            </p>
            <div className="about-actions">
              <Link to="/products" className="about-button about-button--primary">
                {t("Explore the Price Tracker")}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/contact" className="about-button about-button--secondary">
                {t("Contact")}
              </Link>
            </div>
            <div className="about-value-line">
              <span><Check size={15} aria-hidden="true" />{t("Your target, your choice")}</span>
              <span><Check size={15} aria-hidden="true" />{t("Price context before purchase")}</span>
            </div>
          </div>

          <div className="about-showcase marketing-hero-feature" role="img" aria-label={t("Illustrative price tracking preview")}>
            <div className="about-showcase-orbit" aria-hidden="true" />
            <div className="about-showcase-card marketing-float">
              <div className="about-showcase-heading">
                <div>
                  <span>{t("A CLEARER VIEW")}</span>
                  <strong>{t("Your product, in context")}</strong>
                </div>
                <ChartNoAxesCombined size={20} aria-hidden="true" />
              </div>
              <div className="about-showcase-chart">
                <div className="about-showcase-chart-label">
                  <span>{t("PRICE HISTORY")}</span>
                  <span>{t("Illustrative preview")}</span>
                </div>
                <svg viewBox="0 0 360 112" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="about-chart-fill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#42c6e4" stopOpacity=".25" />
                      <stop offset="100%" stopColor="#42c6e4" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    className="about-chart-area"
                    d="M0 88 C30 83 42 57 70 66 S108 89 137 55 S174 70 204 45 S244 60 270 28 S320 44 360 13 V112 H0Z"
                  />
                  <path
                    className="about-chart-line"
                    d="M0 88 C30 83 42 57 70 66 S108 89 137 55 S174 70 204 45 S244 60 270 28 S320 44 360 13"
                  />
                  <circle cx="360" cy="13" r="4" className="about-chart-point" />
                </svg>
                <div className="about-chart-axis">
                  <span>{t("PAST")}</span>
                  <span>{t("LATEST")}</span>
                </div>
              </div>
              <div className="about-showcase-footer">
                <span><Target size={16} aria-hidden="true" />{t("Optional target price")}</span>
                <span><BellRing size={16} aria-hidden="true" />{t("Price alerts")}</span>
              </div>
            </div>
            <p className="about-showcase-caption">{t("Illustrative interface preview")}</p>
          </div>
        </div>
      </section>

      <section className="about-benefits-section" aria-labelledby="about-benefits-title">
        <div className="about-container">
          <div className="about-section-heading marketing-reveal">
            <p className="about-eyebrow">
              <span className="about-eyebrow-mark" />
              {t("WHY EPRITRACKER")}
            </p>
            <h2 id="about-benefits-title">
              {t("Useful context.")}
              <span>{t("Better-timed decisions.")}</span>
            </h2>
            <p>
              {t(
                "A technology purchase is more than a product page. We help bring together the price information and product research that can help you decide.",
              )}
            </p>
          </div>

          <div className="about-benefit-grid marketing-reveal">
            {benefits.map(({ Icon, title, description }, index) => (
              <article className="about-benefit-card" key={title}>
                <div className="about-benefit-top">
                  <span className="about-benefit-icon">
                    <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="about-benefit-number">0{index + 1}</span>
                </div>
                <h3>{t(title)}</h3>
                <p>{t(description)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-process-section" aria-labelledby="about-process-title">
        <div className="about-container">
          <div className="about-process-heading marketing-reveal">
            <div>
              <p className="about-eyebrow about-eyebrow--light">
                <span className="about-eyebrow-mark" />
                {t("HOW IT WORKS")}
              </p>
              <h2 id="about-process-title">{t("Simple by design. Yours by choice.")}</h2>
            </div>
            <p>
              {t(
                "ePriTracker gives you useful information without deciding what or when you should buy.",
              )}
            </p>
          </div>
          <div className="about-step-grid marketing-reveal">
            {steps.map(({ Icon, number, title, description }) => (
              <article className="about-step" key={number}>
                <div className="about-step-top">
                  <span className="about-step-icon"><Icon size={19} aria-hidden="true" /></span>
                  <span>{number}</span>
                </div>
                <h3>{t(title)}</h3>
                <p>{t(description)}</p>
              </article>
            ))}
          </div>
          <div className="about-principle marketing-reveal">
            <Target size={19} aria-hidden="true" />
            <p>
              <strong>{t("Your budget leads.")}</strong>
              <span>{t("Targets are optional, and the final decision is always yours.")}</span>
            </p>
          </div>
        </div>
      </section>

      <section className="about-retailers-section" aria-label={t("Supported stores")}>
        <div className="about-container about-retailers-layout marketing-reveal">
          <div>
            <p className="about-eyebrow">
              <span className="about-eyebrow-mark" />
              {t("SUPPORTED STORES")}
            </p>
            <h2>{t("Start with stores you know.")}</h2>
            <p>{t("These are the stores currently supported for product tracking.")}</p>
          </div>
          <div className="about-retailer-grid">
            {retailers.map(({ name, logo }) => (
              <div className="about-retailer" key={name}>
                <img src={logo} alt={name} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="about-cta-section">
        <div className="about-container">
          <div className="about-cta marketing-reveal">
            <div>
              <p className="about-eyebrow about-eyebrow--light">
                <span className="about-eyebrow-mark" />
                {t("A MORE INFORMED WAY TO SHOP")}
              </p>
              <h2>{t("Bring a little more clarity to your next purchase.")}</h2>
            </div>
            <Link to="/products" className="about-button about-button--primary">
              {t("Start tracking")}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
