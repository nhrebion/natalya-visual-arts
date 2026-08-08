import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  getAutomaticSeo,
  loadSeoData,
  SEO_PAGES,
} from "../../data/seoStorage";

function pageIdFromPath(pathname) {
  if (pathname === "/") return "home";
  if (pathname === "/gallery") return "gallery";
  if (pathname === "/video") return "films";
  if (pathname === "/cooperation") return "cooperation";

  return SEO_PAGES.some(([, , path]) => path === pathname)
    ? pathname.replace("/video/", "")
    : "home";
}

function setMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector);

  if (!element) {
    element = document.createElement("meta");
    const [name, key] = attribute;
    element.setAttribute(name, key);
    document.head.appendChild(element);
  }

  element.setAttribute("content", value);
}

export default function SeoMeta() {
  const location = useLocation();
  const { i18n } = useTranslation();

  useEffect(() => {
    const language =
      i18n.resolvedLanguage?.split("-")[0] ||
      i18n.language?.split("-")[0] ||
      "en";
    const pageId = pageIdFromPath(location.pathname);

    function applySeo() {
      const data = loadSeoData();
      const entry = data.pages[pageId];
      const automatic = getAutomaticSeo(pageId, language);
      const title = entry.title[language]?.trim() || automatic.title;
      const description =
        entry.description[language]?.trim() || automatic.description;
      const keywords = entry.keywords[language]?.trim() || automatic.keywords;
      const domain = data.site.domain.replace(/\/$/, "");
      const canonical = entry.canonical.trim() ||
        (domain ? `${domain}${location.pathname}` : "");
      const image = entry.image.trim() || data.site.defaultImage.trim();

      document.title = title;
      document.documentElement.lang = language;

      setMeta('meta[name="description"]', ["name", "description"], description);
      setMeta('meta[name="keywords"]', ["name", "keywords"], keywords);
      setMeta('meta[name="robots"]', ["name", "robots"], entry.robots || "index, follow");
      setMeta('meta[property="og:title"]', ["property", "og:title"], title);
      setMeta('meta[property="og:description"]', ["property", "og:description"], description);
      setMeta('meta[property="og:type"]', ["property", "og:type"], "website");
      setMeta('meta[property="og:url"]', ["property", "og:url"], canonical || window.location.href);
      setMeta('meta[name="twitter:card"]', ["name", "twitter:card"], "summary_large_image");
      setMeta('meta[name="twitter:title"]', ["name", "twitter:title"], title);
      setMeta('meta[name="twitter:description"]', ["name", "twitter:description"], description);

      if (image) {
        setMeta('meta[property="og:image"]', ["property", "og:image"], image);
        setMeta('meta[name="twitter:image"]', ["name", "twitter:image"], image);
      }

      let canonicalLink = document.head.querySelector('link[rel="canonical"]');
      if (!canonicalLink) {
        canonicalLink = document.createElement("link");
        canonicalLink.setAttribute("rel", "canonical");
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute("href", canonical || window.location.href);
    }

    applySeo();
    window.addEventListener("gallery-seo-updated", applySeo);

    return () => window.removeEventListener("gallery-seo-updated", applySeo);
  }, [i18n.language, i18n.resolvedLanguage, location.pathname]);

  return null;
}
