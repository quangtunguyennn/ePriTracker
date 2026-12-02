import { ArrowRight, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import useMarketingMotion from "../hooks/useMarketingMotion";
import "./Contact.css";

const questions = [
  {
    question: "Which stores can I track?",
    answer:
      "Product tracking currently supports Tiki, CellphoneS, HACOM, and GearVN. The supported stores are listed on this page so you can check before adding a product.",
  },
  {
    question: "Do I need to set a target price?",
    answer:
      "No. A target price is optional. You can add a product just to follow its price history, or set a target to receive an in-app notification when it is reached.",
  },
  {
    question: "Where can I see price history?",
    answer:
      "Open a tracked product to review its price history and latest details. History length depends on the data available for that product.",
  },
  {
    question: "Are product reviews included?",
    answer:
      "Relevant YouTube video reviews and suggested products may appear on a product detail page when available. They are additional research resources, not a guarantee or endorsement.",
  },
];

export default function Contact() {
  const { t } = useTranslation();
  const pageRef = useMarketingMotion();
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim();

  return (
    <div ref={pageRef} className="contact-page">
      <section className="contact-hero">
        <div className="contact-hero-glow marketing-glow" aria-hidden="true" />
        <div className="contact-container contact-hero-grid">
          <div className="contact-hero-copy marketing-hero-copy">
            <p className="contact-eyebrow contact-eyebrow--light">
              <span className="contact-eyebrow-mark" />
              {t("CONTACT & SUPPORT")}
            </p>
            <h1>{t("A clearer answer starts with a good question.")}</h1>
            <p>
              {t(
                "Find straightforward information about supported stores, price tracking, target prices, and product research.",
              )}
            </p>
            <a href="#contact-faq" className="contact-hero-link">
              {t("Browse common questions")}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>

          <section className="contact-channel-card marketing-hero-feature" aria-labelledby="contact-channel-title">
            <span className="contact-channel-icon marketing-float">
              <Mail size={21} aria-hidden="true" />
            </span>
            <p className="contact-channel-kicker">{t("DIRECT CONTACT")}</p>
            <h2 id="contact-channel-title">{t("Email support")}</h2>
            {contactEmail ? (
              <>
                <p className="contact-channel-description">
                  {t("For questions about using ePriTracker or suggestions for the service, email us here.")}
                </p>
                <a
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(t("ePriTracker support request"))}`}
                  className="contact-email-link"
                >
                  <span>{contactEmail}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              </>
            ) : (
              <div className="contact-unavailable" role="status">
                <strong>{t("Email support is not configured for this site yet.")}</strong>
                <p>
                  {t(
                    "We don't want to show an inactive address. The answers below can help you get started in the meantime.",
                  )}
                </p>
              </div>
            )}
          </section>
        </div>
      </section>

      <section id="contact-faq" className="contact-faq-section" aria-labelledby="contact-faq-title">
        <div className="contact-container">
          <div className="contact-section-heading marketing-reveal">
            <p className="contact-eyebrow">
              <span className="contact-eyebrow-mark" />
              {t("QUICK ANSWERS")}
            </p>
            <h2 id="contact-faq-title">{t("A few things worth knowing.")}</h2>
            <p>
              {t(
                "Clear information about what the tracker does—and what you can expect from it.",
              )}
            </p>
          </div>

          <div className="contact-faq-grid marketing-reveal">
            {questions.map(({ question, answer }, index) => (
              <details className="contact-faq-item" key={question}>
                <summary>
                  <span className="contact-faq-number">0{index + 1}</span>
                  <span className="contact-faq-question">{t(question)}</span>
                  <span className="contact-faq-toggle" aria-hidden="true" />
                </summary>
                <p>{t(answer)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="contact-next-step-section">
        <div className="contact-container">
          <div className="contact-next-step marketing-reveal">
            <div className="contact-next-step-icon">
              <Mail size={20} aria-hidden="true" />
            </div>
            <div>
              <p>{t("READY WHEN YOU ARE")}</p>
              <h2>{t("Start with a product you want to keep an eye on.")}</h2>
              <span>{t("You can explore the tracker and sign in when you are ready to add products.")}</span>
            </div>
            <Link to="/products" className="contact-button">
              {t("Explore the Price Tracker")}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
