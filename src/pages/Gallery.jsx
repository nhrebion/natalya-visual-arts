import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Wall from "../components/gallery/Wall";
import ShareButton from "../components/layout/ShareButton";
import { localizeExhibition } from "../data/exhibitionTranslations";
import { useGalleryData } from "../data/galleryStorage";
import "../styles/gallery.css";

export default function Gallery() {
  const navigate = useNavigate();
  const exhibitions = useGalleryData();
  const { i18n } = useTranslation();
  const localizedExhibitions = exhibitions.map((exhibition) =>
    localizeExhibition(exhibition, i18n.resolvedLanguage ?? i18n.language)
  );

  function handleOpenExhibition(exhibition) {
    navigate(`/gallery/${exhibition.id}`);
  }

  return (
    <main className="gallery-page">
      <ShareButton className="gallery-page__share" title="Natalya Hrebionka — Photo Exhibitions" />
      <Wall
        items={localizedExhibitions}
        onItemClick={handleOpenExhibition}
        useStoredLayout={false}
      />
    </main>
  );
}
