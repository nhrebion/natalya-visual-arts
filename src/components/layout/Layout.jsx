import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import SiteSettings from "./SiteSettings";
import SeoMeta from "../seo/SeoMeta";

export default function Layout() {
  return (
    <>
      <SiteSettings />
      <SeoMeta />
      <Header />

      <main>
        <Outlet />
      </main>

      <Footer />
    </>
  );
}
