import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowDown,
  ArrowRight,
  BellRing,
  ChartNoAxesCombined,
  Check,
  Link2,
  Play,
  Sparkles,
  Target,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./Home.css";

gsap.registerPlugin(ScrollTrigger);

const retailers = [
  { name: "Tiki", logo: "/tiki-logo.jpg" },
  { name: "CellphoneS", logo: "/cellphones-logo.jpg" },
  { name: "HACOM", logo: "/logo-hacom-compressed.png" },
  { name: "GearVN", logo: "/gearvn-logo.png" },
];

const highlights = [
  {
    Icon: ChartNoAxesCombined,
    label: "PRICE HISTORY",
    visual: "history",
    title: "See beyond today's price",
    description:
      "Review price history alongside the latest price to understand changes before you decide.",
  },
  {
    Icon: Target,
    label: "A PLAN THAT'S YOURS",
    visual: "target",
    title: "Set a target that fits your budget",
    description:
      "Choose the price you are comfortable with. Targets are optional, so you can also track without one.",
  },
  {
    Icon: BellRing,
    label: "LESS MANUAL CHECKING",
    visual: "alerts",
    title: "Spend less time checking every store",
    description:
      "Keep tracked products together and get notified when a product reaches your target.",
  },
  {
    Icon: Play,
    label: "MORE PRODUCT CONTEXT",
    visual: "reviews",
    title: "Hear more perspectives before buying",
    description:
      "Open YouTube video reviews and explore suggested products from the product detail page, when available.",
  },
];

const steps = [
  {
    Icon: Link2,
    number: "01",
    title: "Add a product link",
    description:
      "Start with a product from one of the supported stores listed above.",
  },
  {
    Icon: Target,
    number: "02",
    title: "Choose a target, if you like",
    description:
      "Pick a price that works for you, or skip the target and just follow the product.",
  },
  {
    Icon: BellRing,
    number: "03",
    title: "Follow the price over time",
    description:
      "Review price history and get notified when your target is reached.",
  },
];

export default function Home() {
  const { t } = useTranslation();
  const pageRef = useRef(null);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;

    const context = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(".home-hero-copy > *", {
          y: 24,
          opacity: 0,
          duration: 0.8,
          stagger: 0.12,
        })
        .from(
          ".home-preview",
          { y: 32, opacity: 0, scale: 0.97, duration: 1 },
          "-=0.65",
        );

      const ambientMotion = gsap.timeline({ repeat: -1, yoyo: true });
      ambientMotion
        .to(".home-orb--cyan", {
          x: 18,
          y: -16,
          scale: 1.08,
          duration: 4.5,
          ease: "sine.inOut",
        })
        .to(
          ".home-orb--blue",
          { x: -18, y: 14, scale: 0.94, duration: 5.5, ease: "sine.inOut" },
          0,
        )
        .to(
          ".home-preview",
          { y: -7, duration: 3.2, ease: "sine.inOut" },
          0,
        );

      gsap.to(".home-orbit", {
        rotation: 360,
        duration: 32,
        ease: "none",
        repeat: -1,
        transformOrigin: "50% 50%",
      });
      gsap.to(".home-live-dot", {
        opacity: 0.35,
        scale: 0.78,
        duration: 1.25,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
      gsap.to(".home-chart-point", {
        scale: 1.45,
        opacity: 0.65,
        transformOrigin: "50% 50%",
        duration: 1.3,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });

      gsap.utils.toArray(".home-reveal").forEach((element) => {
        gsap.fromTo(
          element,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              once: true,
            },
          },
        );
      });
    }, page);

    return () => context.revert();
  }, []);

  return (
    <div ref={pageRef} className="home-page">
      <section className="home-hero">
        <video className="home-hero-video" autoPlay muted loop playsInline aria-hidden="true">
          <source src="/theme.mp4" type="video/mp4" />
        </video>
        <div className="home-hero-shade" aria-hidden="true" />
        <div className="home-orb home-orb--cyan" aria-hidden="true" />
        <div className="home-orb home-orb--blue" aria-hidden="true" />

        <div className="home-container home-hero-grid">
          <div className="home-hero-copy">
            <p className="home-eyebrow home-eyebrow--light">
              <Sparkles size={15} aria-hidden="true" />
              {t("A clearer way to shop online")}
            </p>
            <h1>
              {t("Smarter shopping starts with")}
              <span>{t("the right price.")}</span>
            </h1>
            <p className="home-hero-description">
              {t(
                "Follow the products you love, choose a price that works for you, and make your next move with confidence.",
              )}
            </p>

            <div className="home-hero-actions">
              <Link to="/products" className="home-button home-button--primary">
                {t("Start tracking")}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a href="#how-it-works" className="home-button home-button--quiet">
                {t("See how it works")}
                <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>

            <div className="home-value-notes">
              <span>
                <Check size={15} aria-hidden="true" />
                {t("Your products, all in one place")}
              </span>
              <span>
                <Check size={15} aria-hidden="true" />
                {t("Your target, your choice")}
              </span>
            </div>
          </div>

          <div className="home-visual" aria-label={t("Price tracking preview")}>
            <div className="home-orbit" aria-hidden="true">
              <span className="home-orbit-dot home-orbit-dot--one" />
              <span className="home-orbit-dot home-orbit-dot--two" />
            </div>
            <div className="home-preview">
              <div className="home-preview-top">
                <div>
                  <span className="home-preview-overline">{t("YOUR PRICE WATCH")}</span>
                  <h2>{t("A little more clarity.")}</h2>
                </div>
                <span className="home-preview-icon">
                  <ChartNoAxesCombined size={19} aria-hidden="true" />
                </span>
              </div>

              <div className="home-chart-panel">
                <div className="home-chart-heading">
                  <div>
                    <span>{t("PRICE HISTORY")}</span>
                    <strong>{t("See the bigger picture")}</strong>
                  </div>
                  <span className="home-chart-tag">
                    <span className="home-live-dot" />
                    {t("PREVIEW")}
                  </span>
                </div>
                <svg
                  className="home-chart"
                  viewBox="0 0 440 150"
                  role="img"
                  aria-label={t("Illustrative price history chart")}
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id="home-chart-fill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#36bce9" stopOpacity=".24" />
                      <stop offset="100%" stopColor="#36bce9" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    className="home-chart-fill"
                    d="M0 119 C32 111 42 100 70 106 S110 122 138 88 S179 96 205 79 S245 91 275 59 S317 72 346 49 S386 61 410 29 L440 37 V150 H0Z"
                  />
                  <path
                    className="home-chart-line"
                    d="M0 119 C32 111 42 100 70 106 S110 122 138 88 S179 96 205 79 S245 91 275 59 S317 72 346 49 S386 61 410 29 L440 37"
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset="0"
                  />
                  <circle cx="410" cy="29" r="5" className="home-chart-point" />
                </svg>
                <div className="home-chart-axis">
                  <span>{t("THEN")}</span>
                  <span>{t("OVER TIME")}</span>
                  <span>{t("NOW")}</span>
                </div>
              </div>

              <div className="home-preview-footer">
                <span className="home-target-icon">
                  <Target size={17} aria-hidden="true" />
                </span>
                <span>
                  <strong>{t("Your target price")}</strong>
                  <small>{t("Set a number that feels right for you")}</small>
                </span>
                <ArrowRight size={17} className="home-preview-arrow" aria-hidden="true" />
              </div>
            </div>
            <div className="home-float-card home-float-card--top">
              <span className="home-float-icon">
                <ChartNoAxesCombined size={16} aria-hidden="true" />
              </span>
              <span>
                <strong>{t("Price history")}</strong>
                <small>{t("A clearer view")}</small>
              </span>
            </div>
            <div className="home-float-card home-float-card--bottom">
              <span className="home-float-icon home-float-icon--target">
                <Target size={16} aria-hidden="true" />
              </span>
              <span>
                <strong>{t("Your price, your pace")}</strong>
                <small>{t("Shop with intention")}</small>
              </span>
            </div>
            <span className="home-visual-caption">{t("An illustrative product preview")}</span>
          </div>
        </div>
        <div className="home-hero-bottom" aria-hidden="true">
          <span />
        </div>
      </section>

      <section className="home-retailers" aria-label={t("Supported stores")}>
        <div className="home-container home-retailers-inner">
          <p>{t("Keep an eye on products from")}</p>
          <div className="home-retailer-logos">
            {retailers.map(({ name, logo }) => (
              <div className="home-retailer" key={name}>
                <img src={logo} alt={name} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-highlights-section" aria-labelledby="home-highlights-title">
        <div className="home-container">
          <div className="home-highlights-heading home-reveal">
            <div>
              <p className="home-eyebrow">
                <span className="home-eyebrow-line" />
                {t("REAL BENEFITS FOR YOUR NEXT TECH PURCHASE")}
              </p>
              <h2 id="home-highlights-title">
                {t("Less time checking.")}
                <span>{t("More context to decide.")}</span>
              </h2>
            </div>
            <p>
              {t(
                "Bring price changes, your target, product videos, and suggestions into one simple shopping workflow.",
              )}
            </p>
          </div>

          <div className="home-highlights-grid">
            {highlights.map(({ Icon, label, visual, title, description }) => (
              <article className="home-highlight-card home-reveal" key={visual}>
                <div className={`home-highlight-visual home-highlight-visual--${visual}`} aria-hidden="true">
                  {visual === "history" && (
                    <div className="home-history-preview">
                      <div className="home-mini-label">
                        <span>{t("PRICE HISTORY")}</span>
                        <ChartNoAxesCombined size={16} />
                      </div>
                      <svg viewBox="0 0 300 92" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="home-mini-chart-fill" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#36bce9" stopOpacity=".22" />
                            <stop offset="100%" stopColor="#36bce9" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <path
                          className="home-mini-chart-fill"
                          d="M0 68 C25 62 35 44 58 54 S87 70 111 42 S146 57 170 36 S204 48 226 23 S267 40 300 12 V92 H0Z"
                        />
                        <path
                          className="home-mini-chart-line"
                          d="M0 68 C25 62 35 44 58 54 S87 70 111 42 S146 57 170 36 S204 48 226 23 S267 40 300 12"
                        />
                      </svg>
                      <div className="home-mini-axis">
                        <span>{t("PAST")}</span>
                        <span>{t("LATEST")}</span>
                      </div>
                    </div>
                  )}
                  {visual === "target" && (
                    <div className="home-target-preview">
                      <div className="home-mini-label">
                        <span>{t("YOUR PRICE TARGET")}</span>
                        <Target size={16} />
                      </div>
                      <div className="home-target-track">
                        <span />
                      </div>
                      <div className="home-target-preview-footer">
                        <span>{t("SET BY YOU")}</span>
                        <span className="home-optional-tag">{t("OPTIONAL")}</span>
                      </div>
                    </div>
                  )}
                  {visual === "alerts" && (
                    <div className="home-alert-preview">
                      <span className="home-alert-icon">
                        <BellRing size={20} />
                      </span>
                      <span className="home-alert-copy">
                        <span>{t("PRICE ALERT")}</span>
                        <strong>{t("Your target has been reached")}</strong>
                        <small>{t("For a product on your list")}</small>
                      </span>
                      <Check size={17} className="home-alert-check" />
                    </div>
                  )}
                  {visual === "reviews" && (
                    <div className="home-review-preview">
                      <div className="home-review-row">
                        <span className="home-review-play"><Play size={15} fill="currentColor" /></span>
                        <span>
                          <small>{t("PRODUCT DETAILS")}</small>
                          <strong>{t("YouTube video reviews")}</strong>
                        </span>
                        <span className="home-review-youtube">YouTube</span>
                      </div>
                      <div className="home-review-divider" />
                      <div className="home-review-row home-review-row--suggestions">
                        <span className="home-review-suggestion-icon">
                          <ChartNoAxesCombined size={15} />
                        </span>
                        <span>
                          <small>{t("EXPLORE OTHER OPTIONS")}</small>
                          <strong>{t("Suggested products")}</strong>
                        </span>
                        <ArrowRight size={15} className="home-review-arrow" />
                      </div>
                    </div>
                  )}
                </div>

                <p className="home-highlight-label">{t(label)}</p>
                <div className="home-highlight-title">
                  <span className="home-highlight-icon">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <h3>{t(title)}</h3>
                </div>
                <p className="home-highlight-description">{t(description)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="home-how-section">
        <div className="home-container">
          <div className="home-section-heading home-reveal">
            <p className="home-eyebrow">
              <span className="home-eyebrow-line" />
              {t("HOW IT WORKS")}
            </p>
            <h2>
              {t("Three steps.")}
              <span>{t("A clearer way to shop.")}</span>
            </h2>
            <p>
              {t(
                "From the first product link to your next informed decision, keep the process simple and on your terms.",
              )}
            </p>
          </div>

          <div className="home-feature-grid">
            {steps.map(({ Icon, number, title, description }) => (
              <article className="home-feature-card home-reveal" key={number}>
                <div className="home-feature-top">
                  <span className="home-feature-icon">
                    <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="home-feature-number">{number}</span>
                </div>
                <h3>{t(title)}</h3>
                <p>{t(description)}</p>
                <span className="home-feature-rule" />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-trust-section" aria-labelledby="home-trust-title">
        <div className="home-container">
          <div className="home-trust-panel home-reveal">
            <div className="home-trust-copy">
              <p className="home-eyebrow">
                <span className="home-eyebrow-line" />
                {t("BUILT AROUND CLARITY")}
              </p>
              <h2 id="home-trust-title">{t("Know what to expect.")}</h2>
              <p>
                {t(
                  "We believe a useful price tracker should make its scope clear and leave the shopping decisions to you.",
                )}
              </p>
            </div>
            <ul className="home-trust-list">
              <li>
                <span className="home-trust-check"><Check size={16} aria-hidden="true" /></span>
                <span>
                  <strong>{t("Supported stores, named up front")}</strong>
                  <small>{t("See exactly which stores you can track.")}</small>
                </span>
              </li>
              <li>
                <span className="home-trust-check"><Check size={16} aria-hidden="true" /></span>
                <span>
                  <strong>{t("Price targets are optional")}</strong>
                  <small>{t("Choose your own target, or track without one.")}</small>
                </span>
              </li>
              <li>
                <span className="home-trust-check"><Check size={16} aria-hidden="true" /></span>
                <span>
                  <strong>{t("Price history you can review")}</strong>
                  <small>{t("See a product's price changes before you decide.")}</small>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="home-cta-section">
        <div className="home-container">
          <div className="home-cta-card home-reveal">
            <div className="home-cta-glow" aria-hidden="true" />
            <div className="home-cta-copy">
              <p className="home-eyebrow home-eyebrow--light">
                <Sparkles size={15} aria-hidden="true" />
                {t("A smarter shopping habit starts here")}
              </p>
              <h2>{t("Ready to shop with a clearer view?")}</h2>
              <p>{t("Start with a product you have your eye on.")}</p>
            </div>
            <Link to="/products" className="home-button home-button--primary home-cta-button">
              {t("Explore the tracker")}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
