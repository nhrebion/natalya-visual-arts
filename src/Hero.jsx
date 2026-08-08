import { useTranslation } from "react-i18next";
import ShareButton from "../layout/ShareButton";
import { useSiteSettings } from "../../data/siteSettings";
import "../../styles/home.css";

export default function Hero() {
  const { t } = useTranslation();
  const settings = useSiteSettings();

  return (
    <section className="home">
      <ShareButton className="home__share" title="Natalya Hrebionka — Visual Arts" />
      <div className="home__inner">
        <div className="home__content">
          <h1 className="home__name">
            <span>Natalya</span>
            <span>Hrebionka</span>
          </h1>

          <p className="home__profession">
            {t("home.profession")}
          </p>

          <p className="home__tagline">
            {t("home.tagline")}
          </p>
        </div>

        <div className="home__visual" aria-hidden="true">
  <img
    src={settings.home.image}
    alt=""
    className="home__hero-image"
    style={{ objectPosition: settings.home.imagePosition }}
  />
</div>
      </div>
    </section>
  );
}
