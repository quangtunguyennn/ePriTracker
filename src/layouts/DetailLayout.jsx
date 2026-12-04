// src/layouts/DetailLayout.jsx
import { Outlet, useLocation } from "react-router-dom";
import NavbarProductDetail from "../components/NavbarProductDetail";
import Footer from "../components/Footer";

export default function DetailLayout() {
  // On every navigation the content fades in (Navbar/Footer stay put) – see .anim-page in index.css
  const { pathname } = useLocation();
  return (
    <div className="user-ui flex flex-col min-h-screen bg-gray-50">
  
      {/* The navbar is always at the top of every page using this layout */}
      <NavbarProductDetail />

      {/* This <Outlet /> renders the current child page */}
      <main className="flex-grow container mx-auto px-4 py-8">
        <div key={pathname} className="anim-page">
          <Outlet />
        </div>
      </main>


      <Footer />
    </div>
  );
}
