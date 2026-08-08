import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import Wall from "../components/gallery/Wall";
import ShareButton from "../components/layout/ShareButton";
import { useGalleryData } from "../data/galleryStorage";
import { createPhotoWallItems } from "../data/photoWall";

import "../styles/exhibition.css";

export default function Exhibition() {
  const { exhibitionId } = useParams();
  const exhibitions = useGalleryData();
  const [activePhoto, setActivePhoto] = useState(null);
  const [photoStripOpen, setPhotoStripOpen] = useState(false);
  const photoStripRef = useRef(null);

  const exhibition = exhibitions.find(
    (item) => item.id === exhibitionId && !item.hidden
  );

  const photos = useMemo(
    () => createPhotoWallItems(exhibition?.photos ?? []),
    [exhibition]
  );

  const activePhotoIndex = activePhoto
    ? photos.findIndex((photo) => photo.id === activePhoto.id)
    : -1;

  const nextPhoto =
    activePhotoIndex >= 0 && photos.length > 1
      ? photos[(activePhotoIndex + 1) % photos.length]
      : null;

  function closePhoto() {
    setActivePhoto(null);
    setPhotoStripOpen(false);
  }

  function openPhoto(photo) {
    setActivePhoto(photo);
    setPhotoStripOpen(false);
  }

  useEffect(() => {
    if (!activePhoto) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closePhoto();
        return;
      }

      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

      const direction = event.key === "ArrowLeft" ? -1 : 1;
      setActivePhoto((currentPhoto) => {
        if (!currentPhoto || photos.length < 2) return currentPhoto;

        const currentIndex = photos.findIndex(
          (photo) => photo.id === currentPhoto.id
        );
        const nextIndex =
          (currentIndex + direction + photos.length) % photos.length;

        return photos[nextIndex];
      });
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePhoto, photos]);

  useEffect(() => {
    if (!photoStripOpen || !activePhoto) return;

    const activeThumbnail = photoStripRef.current?.querySelector(
      '[data-active-thumbnail="true"]'
    );

    activeThumbnail?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [activePhoto, photoStripOpen]);

  function showSiblingPhoto(direction) {
    setActivePhoto((currentPhoto) => {
      if (!currentPhoto || photos.length < 2) return currentPhoto;

      const currentIndex = photos.findIndex(
        (photo) => photo.id === currentPhoto.id
      );
      const nextIndex =
        (currentIndex + direction + photos.length) % photos.length;

      return photos[nextIndex];
    });
  }

  function scrollPhotoStrip(direction) {
    photoStripRef.current?.scrollBy({
      left: direction * 280,
      behavior: "smooth",
    });
  }

  if (!exhibition) {
    return (
      <main className="exhibition-page exhibition-page--not-found">
        <h1>Выставка не найдена</h1>
        <Link to="/gallery">← К фотовыставкам</Link>
      </main>
    );
  }

  return (
    <main className="exhibition-page">
      <header className="exhibition-page__header">
        <ShareButton
          className="exhibition-page__share"
          title={`${exhibition.title} — Natalya Hrebionka`}
        />
        <Link className="exhibition-page__back" to="/gallery">
          <span aria-hidden="true">←</span>
          Фотовыставки
        </Link>

        <h1>{exhibition.title}</h1>
        {exhibition.year && <p>{exhibition.year}</p>}
      </header>

      {photos.length === 0 ? (
        <p className="exhibition-page__empty">
          Фотографии этой выставки ещё готовятся.
        </p>
      ) : (
        <section className="exhibition-page__wall" aria-label={exhibition.title}>
          <Wall
            items={photos}
            onItemClick={openPhoto}
            showText={false}
            storageKey={`gallery-exhibition-${exhibition.id}-photo-layout-v1`}
            useStoredLayout={false}
          />
        </section>
      )}

      {activePhoto && (
        <div
          className={`photo-viewer ${
            photoStripOpen ? "photo-viewer--strip-open" : ""
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={(event) => {
            if (event.target === event.currentTarget) closePhoto();
          }}
        >
          <button
            type="button"
            className="photo-viewer__close"
            onClick={closePhoto}
            aria-label="Закрыть фотографию"
          >
            ×
          </button>

          <ShareButton
            className="photo-viewer__share"
            title={`${exhibition.title} — ${activePhoto.title ?? "Photograph"}`}
          />

          <div className="photo-viewer__information">
            <strong>{exhibition.title}</strong>
            <span>
              {String(activePhotoIndex + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
            </span>
          </div>

          {photos.length > 1 && !photoStripOpen && (
            <button
              type="button"
              className="photo-viewer__more-photos"
              onClick={() => setPhotoStripOpen((isOpen) => !isOpen)}
              aria-label={
                photoStripOpen
                  ? "Скрыть ленту фотографий"
                  : "Показать ленту фотографий"
              }
              aria-expanded={photoStripOpen}
              title={
                photoStripOpen
                  ? "Скрыть ленту фотографий"
                  : "Показать ленту фотографий"
              }
            >
              <span>Другие фото</span>
              {nextPhoto && (
                <img
                  src={nextPhoto.src}
                  alt=""
                  aria-hidden="true"
                />
              )}
            </button>
          )}

          {photos.length > 1 && (
            <>
              <button
                type="button"
                className="photo-viewer__navigation photo-viewer__navigation--previous"
                onClick={() => showSiblingPhoto(-1)}
                aria-label="Предыдущая фотография"
              >
                ‹
              </button>
              <button
                type="button"
                className="photo-viewer__navigation photo-viewer__navigation--next"
                onClick={() => showSiblingPhoto(1)}
                aria-label="Следующая фотография"
              >
                ›
              </button>
            </>
          )}

          <img className="photo-viewer__image" src={activePhoto.src} alt={activePhoto.alt ?? ""} />

          {photoStripOpen && photos.length > 1 && (
            <div className="photo-viewer__strip" aria-label="Фотографии выставки">
              <button
                type="button"
                className="photo-viewer__strip-scroll"
                onClick={() => scrollPhotoStrip(-1)}
                aria-label="Прокрутить фотографии влево"
              >
                ‹
              </button>

              <div className="photo-viewer__thumbnails" ref={photoStripRef}>
                {photos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    className={`photo-viewer__thumbnail ${
                      photo.id === activePhoto.id
                        ? "photo-viewer__thumbnail--active"
                        : ""
                    }`}
                    onClick={() => setActivePhoto(photo)}
                    aria-label={`Открыть фотографию ${index + 1}`}
                    data-active-thumbnail={photo.id === activePhoto.id}
                  >
                    <img src={photo.src} alt="" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="photo-viewer__strip-scroll"
                onClick={() => scrollPhotoStrip(1)}
                aria-label="Прокрутить фотографии вправо"
              >
                ›
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
