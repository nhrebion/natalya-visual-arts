import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSiteSettings } from "../../data/siteSettings";

const languages = [
  { code: "cs", label: "CZ" },
  { code: "de", label: "DE" },
  { code: "en", label: "EN" },
  { code: "ru", label: "RU" },
  { code: "uk", label: "UA" },
];

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const settings = useSiteSettings();
  const [open, setOpen] = useState(false);
  const switcherRef = useRef(null);

  const currentCode =
    i18n.resolvedLanguage?.split("-")[0] ||
    i18n.language?.split("-")[0] ||
    "en";

  const enabledLanguages = languages.filter((language) =>
    settings.languages.enabled.includes(language.code)
  );

  const currentLanguage =
    enabledLanguages.find((language) => language.code === currentCode) ??
    enabledLanguages[0] ??
    languages[2];

  useEffect(() => {
    function handlePointerDown(event) {
      if (!switcherRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function selectLanguage(code) {
    i18n.changeLanguage(code);
    setOpen(false);
  }

  return (
    <div className="language-switcher" ref={switcherRef}>
      <button
        type="button"
        className="language-switcher__toggle"
        aria-label={t("common.language")}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{currentLanguage.label}</span>
        <span className="language-switcher__arrow" aria-hidden="true">
          {open ? "↑" : "↓"}
        </span>
      </button>

      {open && (
        <div className="language-switcher__menu" role="listbox">
          {enabledLanguages.map((language) => (
            <button
              key={language.code}
              type="button"
              role="option"
              aria-selected={language.code === currentCode}
              className={language.code === currentCode ? "is-active" : ""}
              onClick={() => selectLanguage(language.code)}
            >
              {language.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
