import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Logo from "./Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import { useSiteSettings } from "../../data/siteSettings";

export default function Header() {
  const settings = useSiteSettings();
  const { t } = useTranslation();

  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo />

        <nav className="main-navigation" aria-label={t("navigation.main") }>
          {settings.navigation.gallery && <NavLink to="/gallery">{t("navigation.gallery")}</NavLink>}
          {settings.navigation.films && <NavLink to="/video">{t("navigation.films")}</NavLink>}
          {settings.navigation.cooperation && <NavLink to="/cooperation">{t("navigation.cooperation")}</NavLink>}
        </nav>

        <LanguageSwitcher />
      </div>
    </header>
  );
}
