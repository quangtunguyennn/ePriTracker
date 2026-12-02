// src/App.jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomeLayout from "./layouts/HomeLayout";
import ProductLayout from "./layouts/ProductLayout";
import DetailLayout from "./layouts/DetailLayout";
import AuthLayout from "./layouts/AuthLayout";
import Home from "./pages/Home";
import Product from "./pages/Product";
import Admin from "./pages/Admin";
import Login from "./pages/Login";
import Detail from "./pages/Detail";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import EventList from "./pages/EventList";
import EventDetail from "./pages/EventDetail";
import AccountSettings from "./pages/AccountSettings";
import { BlogList, BlogDetail } from "./pages/Blog";
import About from "./pages/About";
import Contact from "./pages/Contact";
import CustomScrollRestoration from "./components/CustomScrollRestoration";
import "./layouts/UserTypography.css";
export default function App() {
  return (
    <BrowserRouter>
      <CustomScrollRestoration />
      <Routes>
        <Route path="/" element={<HomeLayout />}>
          <Route index element={<Home />} />
        </Route>

        <Route path="/events" element={<HomeLayout />}>
          <Route index element={<EventList />} />
          <Route path=":eventId" element={<EventDetail />} />
        </Route>

        <Route path="/products" element={<ProductLayout />}>
          <Route index element={<Product />} />
        </Route>

        <Route path="/about" element={<HomeLayout />}>
          <Route index element={<About />} />
        </Route>

        <Route path="/contact" element={<HomeLayout />}>
          <Route index element={<Contact />} />
        </Route>

        <Route path="/settings" element={<HomeLayout />}>
          <Route index element={<AccountSettings />} />
        </Route>

        <Route path="/blog" element={<HomeLayout />}>
          <Route index element={<BlogList />} />
          <Route path=":slug" element={<BlogDetail />} />
        </Route>

        <Route path="/admin" element={<Admin />} />
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route path="/verify-email" element={<VerifyEmail />} />

        <Route path="/product/:id" element={<DetailLayout />}>
          <Route index element={<Detail />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
