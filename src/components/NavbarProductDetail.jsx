// src/components/NavbarProductDetail.jsx
import { Link } from "react-router-dom";
import NotificationBell from "./NotificationBell";
import LanguageSwitcher from "./LanguageSwitcher";
import { useTranslation } from "react-i18next";
import { isLoggedIn } from "../api/authStorage";
export default function NavbarProductDetail() {
  const { t } = useTranslation();
  // Smooth scroll to a section
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      // Subtract the navbar height (offset) so the heading is not hidden
      const y = element.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  // Shared class for the menu items
  const navItemClass =
    "relative shrink-0 cursor-pointer whitespace-nowrap text-gray-600 hover:text-yellow-600 transition-colors duration-300 text-sm font-medium font-urbanist group bg-transparent border-none p-0 sm:text-base";

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/90 px-4 py-2 shadow-sm backdrop-blur-md transition-all md:py-4">
      {/* Notification bell on the right (wide screens); the section menu stays centred */}
      <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 items-center gap-3 lg:flex">
        <NotificationBell enabled={isLoggedIn()} />
        <LanguageSwitcher />
      </div>
      {/* Width-limited, centred container */}
      <div className="mx-auto flex w-full max-w-6xl min-w-0 items-center justify-center">
        
        {/* Menu items (centred) */}
        <div className="flex w-full min-w-0 max-w-full items-center gap-6 overflow-x-auto py-1 md:justify-center md:gap-8 md:overflow-visible lg:gap-10">
          
          {/* Products button uses the same structure as the others */}
          <Link to="/products" className={navItemClass}>
            {t("Products")}
            <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-yellow-600 transition-all duration-300 group-hover:w-full"></span>
          </Link>

          {/* A button instead of a span for proper semantics */}
          <button
            onClick={() => scrollToSection("detail")}
            className={navItemClass}
          >
            {t("Detail")}
            <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-yellow-600 transition-all duration-300 group-hover:w-full"></span>
          </button>

           <button
            onClick={() => scrollToSection("pricechart")}
            className={navItemClass}
          >
            {t("Price Chart")}
            <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-yellow-600 transition-all duration-300 group-hover:w-full"></span>
          </button>

          <button
            onClick={() => scrollToSection("description")}
            className={navItemClass}
          >
            {t("Product Description")}
            <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-yellow-600 transition-all duration-300 group-hover:w-full"></span>
          </button>

          
          <button
            onClick={() => scrollToSection("video-reviews")}
            className={navItemClass}
          >
            {t("Video Reviews")}
            <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-yellow-600 transition-all duration-300 group-hover:w-full"></span>
          </button>

          <button
            onClick={() => scrollToSection("suggestion")}
            className={navItemClass}
          >
            {t("Suggested Products")}
            <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-yellow-600 transition-all duration-300 group-hover:w-full"></span>
          </button>
        </div>
      </div>
    </nav>
  );
}