import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSiteSettings } from "../../data/siteSettings";

export default function Logo() {
  const settings = useSiteSettings();
  const { t } = useTranslation();

  return (
    <Link to="/" className="logo" aria-label={`${settings.identity.author} — ${t("common.home")}`}>
      {settings.identity.logo}
    </Link>
  );
}
