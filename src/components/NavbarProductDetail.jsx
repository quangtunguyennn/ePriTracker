// src/components/NavbarProductDetail.jsx
import { Link } from "react-router-dom";
import NotificationBell from "./NotificationBell";
import LanguageSwitcher from "./LanguageSwitcher";
import { useTranslation } from "react-i18next";
import { isLoggedIn } from "../api/authStorage";
export default function NavbarProductDetail() {
  const { t } = useTranslation();
  // Hàm xử lý cuộn trang mượt mà
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      // Trừ đi khoảng cách của navbar (offset) để không bị che mất tiêu đề
      const y = element.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  // Class dùng chung cho các item trong menu để code gọn gàng hơn
  const navItemClass =
    "relative shrink-0 cursor-pointer whitespace-nowrap text-gray-600 hover:text-yellow-600 transition-colors duration-300 text-sm font-medium font-urbanist group bg-transparent border-none p-0 sm:text-base";

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/90 px-4 py-2 shadow-sm backdrop-blur-md transition-all md:py-4">
      {/* Chuông thông báo ở góc phải (màn hình rộng); menu mục lục vẫn căn giữa */}
      <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 items-center gap-3 lg:flex">
        <NotificationBell enabled={isLoggedIn()} />
        <LanguageSwitcher />
      </div>
      {/* Container giới hạn độ rộng và căn giữa */}
      <div className="mx-auto flex w-full max-w-6xl min-w-0 items-center justify-center">
        
        {/* Các mục menu (Được căn giữa) */}
        <div className="flex w-full min-w-0 max-w-full items-center gap-6 overflow-x-auto py-1 md:justify-center md:gap-8 md:overflow-visible lg:gap-10">
          
          {/* Đã sửa lại cấu trúc nút Products giống các nút khác */}
          <Link to="/products" className={navItemClass}>
            {t("Products")}
            <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-yellow-600 transition-all duration-300 group-hover:w-full"></span>
          </Link>

          {/* Thay span bằng button để chuẩn semantic web */}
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