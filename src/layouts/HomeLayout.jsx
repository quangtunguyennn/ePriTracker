// src/layouts/HomeLayout.jsx
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
export default function HomeLayout() {
  // On every navigation the content fades in (Navbar/Footer stay put) – see .anim-page in index.css
  const { pathname } = useLocation();
  return (
    <div className="user-ui flex flex-col min-h-screen bg-gray-50">
      {/* The navbar is always at the top of every page using this layout */}
      <Navbar />

      {/* This <Outlet /> renders the current child page */}
      <main className="flex-grow">
        <div key={pathname} className="anim-page">
          <Outlet />
        </div>
      </main>


      <Footer />
    </div>
  );
}
