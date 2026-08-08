import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useSiteSettings } from "../../data/siteSettings";

export default function SiteSettings() {
  const settings = useSiteSettings();
  const { i18n } = useTranslation();
  const initialized = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--site-background", settings.appearance.background);
    root.style.setProperty("--site-accent", settings.appearance.accent);
    root.style.setProperty("--site-text", settings.appearance.text);

    const currentLanguage =
      i18n.resolvedLanguage?.split("-")[0] ||
      i18n.language?.split("-")[0];

    if (!initialized.current) {
      initialized.current = true;
      i18n.changeLanguage(settings.languages.default);
    } else if (!settings.languages.enabled.includes(currentLanguage)) {
      i18n.changeLanguage(settings.languages.default);
    }
  }, [i18n, settings]);

  return null;
}
