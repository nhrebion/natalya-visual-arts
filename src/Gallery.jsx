import { useNavigate } from "react-router-dom";
import Wall from "../components/gallery/Wall";
import ShareButton from "../components/layout/ShareButton";
import { useGalleryData } from "../data/galleryStorage";
import "../styles/gallery.css";

export default function Gallery() {
  const navigate = useNavigate();
  const exhibitions = useGalleryData();

  function handleOpenExhibition(exhibition) {
    navigate(`/gallery/${exhibition.id}`);
  }

  return (
    <main className="gallery-page">
      <ShareButton className="gallery-page__share" title="Natalya Hrebionka — Photo Exhibitions" />
      <Wall
        items={exhibitions}
        onItemClick={handleOpenExhibition}
      />
    </main>
  );
}
