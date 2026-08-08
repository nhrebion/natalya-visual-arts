import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import Wall from "../components/gallery/Wall";
import ShareButton from "../components/layout/ShareButton";
import { localizeExhibition } from "../data/exhibitionTranslations";
import { useGalleryData } from "../data/galleryStorage";
import { createPhotoWallItems } from "../data/photoWall";

import "../styles/exhibition.css";

export default function Exhibition() {
  const { exhibitionId } = useParams();
  const exhibitions = useGalleryData();
  const { i18n, t } = useTranslation();
  const [activePhoto, setActivePhoto] = useState(null);
  const [photoStripOpen, setPhotoStripOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSlideshow, setIsSlideshow] = useState(false);
  const [slideshowControlsVisible, setSlideshowControlsVisible] = useState(true);
  const photoStripRef = useRef(null);
  const photoViewerRef = useRef(null);

  const exhibition = exhibitions.find(
    (item) => item.id === exhibitionId && !item.hidden
  );
  const localizedExhibition = exhibition
    ? localizeExhibition(exhibition, i18n.resolvedLanguage ?? i18n.language)
    : null;

  const photos = useMemo(
    () =>
      createPhotoWallItems(
        exhibition?.photos ?? [],
        (i18n.resolvedLanguage ?? i18n.language ?? "en").split("-")[0]
      ),
    [exhibition, i18n.language, i18n.resolvedLanguage]
  );

  const activePhotoIndex = activePhoto
    ? photos.findIndex((photo) => photo.id === activePhoto.id)
    : -1;

  const nextPhoto =
    activePhotoIndex >= 0 && photos.length > 1
      ? photos[(activePhotoIndex + 1) % photos.length]
      : null;

  async function closePhoto() {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen?.();
      } catch {
        // The viewer can safely close even if the browser has already exited fullscreen.
      }
    }

    setActivePhoto(null);
    setPhotoStripOpen(false);
    setIsSlideshow(false);
    setIsFullscreen(false);
    setSlideshowControlsVisible(true);
  }

  function openPhoto(photo) {
    setActivePhoto(photo);
    setPhotoStripOpen(false);
    setIsSlideshow(false);
    setIsFullscreen(false);
    setSlideshowControlsVisible(true);
  }

  function startSlideshow(photo = activePhoto ?? photos[0]) {
    if (!photo || photos.length < 2) return;
    setActivePhoto(photo);
    setPhotoStripOpen(false);
    setIsSlideshow(true);
    setSlideshowControlsVisible(true);
  }

  useEffect(() => {
    if (!activePhoto) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        if (isSlideshow) setIsSlideshow(false);
        else closePhoto();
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
  }, [activePhoto, isSlideshow, photos]);

  useEffect(() => {
    if (!isSlideshow || photos.length < 2) return undefined;
    const timer = window.setInterval(() => showSiblingPhoto(1), 5000);
    return () => window.clearInterval(timer);
  }, [isSlideshow, photos]);

  useEffect(() => {
    if (!isSlideshow && !isFullscreen) return undefined;
    const timer = window.setTimeout(() => setSlideshowControlsVisible(false), 1800);
    return () => window.clearTimeout(timer);
  }, [activePhoto, isFullscreen, isSlideshow]);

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

  useEffect(() => {
    function syncFullscreenState() {
      const fullscreen = document.fullscreenElement === photoViewerRef.current;
      setIsFullscreen(fullscreen);
      setSlideshowControlsVisible(true);
    }

    document.addEventListener("fullscreenchange", syncFullscreenState);
    return () => document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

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

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      await photoViewerRef.current?.requestFullscreen();
    } catch (error) {
      console.error("Не удалось открыть полноэкранный просмотр:", error);
    }
  }

  if (!exhibition) {
    return (
      <main className="exhibition-page exhibition-page--not-found">
        <h1>{t("common.exhibitionNotFound")}</h1>
        <Link to="/gallery">← {t("common.photoExhibitions")}</Link>
      </main>
    );
  }

  return (
    <main className="exhibition-page">
      <header className="exhibition-page__header">
        <ShareButton
          className="exhibition-page__share"
          title={`${localizedExhibition.localizedTitle} — Natalya Hrebionka`}
        />
        {photos.length > 1 && (
          <button
            type="button"
            className="exhibition-page__slideshow"
            onClick={() => startSlideshow(photos[0])}
          >
            ▷ {t("common.slideshow")}
          </button>
        )}
        <Link className="exhibition-page__back" to="/gallery">
          <span aria-hidden="true">←</span>
          {t("common.photoExhibitions")}
        </Link>

        <h1>{localizedExhibition.localizedTitle}</h1>
      </header>

      {photos.length === 0 ? (
        <p className="exhibition-page__empty">
          {t("common.photosPreparing")}
        </p>
      ) : (
        <section
          className="exhibition-page__wall"
          aria-label={localizedExhibition.localizedTitle}
        >
          <Wall
            items={photos}
            onItemClick={openPhoto}
            showText={false}
            showItemInfo
            storageKey={`gallery-exhibition-${exhibition.id}-photo-layout-v1`}
            useStoredLayout={false}
          />
        </section>
      )}

      {activePhoto && (
        <div
          ref={photoViewerRef}
          className={`photo-viewer ${photoStripOpen ? "photo-viewer--strip-open" : ""} ${isFullscreen ? "photo-viewer--fullscreen" : ""} ${isFullscreen || isSlideshow ? "photo-viewer--auto-controls" : ""} ${slideshowControlsVisible ? "photo-viewer--controls-visible" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={(event) => {
            if (event.target === event.currentTarget) closePhoto();
          }}
          onMouseMove={() => {
            if (!isSlideshow && !isFullscreen) return;
            setSlideshowControlsVisible(true);
            window.clearTimeout(photoViewerRef.current?.hideControlsTimer);
            photoViewerRef.current.hideControlsTimer = window.setTimeout(() => setSlideshowControlsVisible(false), 1800);
          }}
        >
          <button
            type="button"
            className="photo-viewer__close"
            onClick={closePhoto}
            aria-label={t("common.closePhoto")}
          >
            ×
          </button>

          <ShareButton
            className="photo-viewer__share"
            title={`${localizedExhibition.localizedTitle} — ${
              activePhoto.title ?? t("common.photograph")
            }`}
          />

          {photos.length > 1 && (
            <button type="button" className="photo-viewer__slideshow" onClick={() => setIsSlideshow((running) => !running)} aria-label={t(isSlideshow ? "common.stopSlideshow" : "common.slideshow")} title={t(isSlideshow ? "common.stopSlideshow" : "common.slideshow")}>
              {isSlideshow ? "Ⅱ" : "▷"}
            </button>
          )}

          <button
            type="button"
            className="photo-viewer__fullscreen"
            onClick={toggleFullscreen}
            aria-label={t(
              isFullscreen ? "common.exitFullscreen" : "common.openFullscreen"
            )}
            title={t(
              isFullscreen ? "common.exitFullscreen" : "common.openFullscreen"
            )}
          >
            ⛶
          </button>

          <div className="photo-viewer__information">
            <button
              type="button"
              className="photo-viewer__exhibition-link"
              onClick={closePhoto}
              aria-label={`${t("common.photoExhibitions")}: ${
                localizedExhibition.localizedTitle
              }`}
              title={t("common.openExhibition")}
            >
              {localizedExhibition.localizedTitle}
            </button>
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
                  ? t("common.hidePhotos")
                  : t("common.showPhotos")
              }
              aria-expanded={photoStripOpen}
              title={
                photoStripOpen
                  ? t("common.hidePhotos")
                  : t("common.showPhotos")
              }
            >
              <span>{t("common.otherPhotos")}</span>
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
                aria-label={t("common.previousPhoto")}
              >
                ‹
              </button>
              <button
                type="button"
                className="photo-viewer__navigation photo-viewer__navigation--next"
                onClick={() => showSiblingPhoto(1)}
                aria-label={t("common.nextPhoto")}
              >
                ›
              </button>
            </>
          )}

          <figure className="photo-viewer__figure">
            <img className="photo-viewer__image" src={activePhoto.src} alt={activePhoto.alt ?? ""} />

            {(activePhoto.displayTitle ||
              activePhoto.description ||
              activePhoto.year ||
              activePhoto.location) && (
              <figcaption className="photo-viewer__caption">
                {activePhoto.description && (
                  <div className="photo-viewer__author-note">
                    <span>{t("common.authorNote")}</span>
                    <p>{activePhoto.description}</p>
                  </div>
                )}

                <div className="photo-viewer__details">
                  {activePhoto.displayTitle && (
                    <strong>{activePhoto.displayTitle}</strong>
                  )}
                  {(activePhoto.year || activePhoto.location) && (
                    <span>
                      {[activePhoto.year, activePhoto.location]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </div>
              </figcaption>
            )}
          </figure>

          {photoStripOpen && photos.length > 1 && (
            <div className="photo-viewer__strip" aria-label={t("common.photoCollection")}>
              <button
                type="button"
                className="photo-viewer__strip-close"
                onClick={() => setPhotoStripOpen(false)}
                aria-label={t("common.hidePhotos")}
                title={t("common.hidePhotos")}
              >
                <span aria-hidden="true">×</span>
              </button>

              <button
                type="button"
                className="photo-viewer__strip-scroll"
                onClick={() => scrollPhotoStrip(-1)}
                aria-label={t("common.scrollPhotosLeft")}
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
                    aria-label={t("common.openPhoto", { number: index + 1 })}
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
                aria-label={t("common.scrollPhotosRight")}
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
