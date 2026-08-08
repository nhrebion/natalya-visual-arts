import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import Wall from "../components/gallery/Wall";
import ShareButton from "../components/layout/ShareButton";
import films from "../data/films";
import { applyFilmEdits } from "../data/filmStorage";

import "../styles/film-category.css";

const categoryTitles = {
  art: "ART",
  beyond: "BEYOND",
  "in-focus": "IN FOCUS",
};

export default function FilmCategory() {
  const { category } = useParams();
  const { i18n, t } = useTranslation();

  const [activeFilm, setActiveFilm] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const playerRef = useRef(null);

  const categoryTitle = categoryTitles[category];

  const language =
    i18n.resolvedLanguage?.split("-")[0] ||
    i18n.language?.split("-")[0] ||
    "en";

  const items = useMemo(() => {
    return applyFilmEdits(films, { includeBrowser: false })
      .filter(
        (film) =>
          film.category === category &&
          !film.hidden
      )
      .map((film, index) => {
        const localizedTitle =
          film.title?.[language]?.trim() ||
          film.title?.en?.trim() ||
          `Film ${index + 1}`;

        const localizedDescription =
          film.description?.[language]?.trim() ||
          film.description?.en?.trim() ||
          "";

        return {
          ...film,
          title: localizedTitle,
          description: localizedDescription,
        };
      });
  }, [category, language]);

  const activeFilmIndex = activeFilm
    ? items.findIndex((film) => film.id === activeFilm.id)
    : -1;

  function openFilm(film) {
    setActiveFilm(film);
  }

  function closeFilm() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setActiveFilm(null);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await playerRef.current?.requestFullscreen();
      }
    } catch (error) {
      console.error("Не удалось изменить полноэкранный режим:", error);
    }
  }

  function showSiblingFilm(direction) {
    if (!activeFilm || items.length < 2) return;

    const currentIndex = items.findIndex((film) => film.id === activeFilm.id);
    const nextIndex = (currentIndex + direction + items.length) % items.length;

    setActiveFilm(items[nextIndex]);
  }

  useEffect(() => {
    if (!activeFilm) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setActiveFilm(null);
        return;
      }

      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

      const direction = event.key === "ArrowLeft" ? -1 : 1;

      setActiveFilm((currentFilm) => {
        if (!currentFilm || items.length < 2) return currentFilm;

        const currentIndex = items.findIndex(
          (film) => film.id === currentFilm.id
        );
        const nextIndex =
          (currentIndex + direction + items.length) % items.length;

        return items[nextIndex];
      });
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeFilm, items]);

  useEffect(() => {
    function handleFullscreenChange() {
      setFullscreen(Boolean(document.fullscreenElement));
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  if (!categoryTitle) {
    return (
      <main className="film-category film-category--not-found">
        <h1>Раздел не найден</h1>
      </main>
    );
  }

  function handleOverlayClick(event) {
    if (event.target === event.currentTarget) {
      closeFilm();
    }
  }

  return (
    <main className="film-category">
      <header className="film-category__header">
        <ShareButton
          className="film-category__share"
          title={`${categoryTitle} — Natalya Hrebionka`}
        />
        <Link className="film-category__back" to="/video">
          <span aria-hidden="true">←</span>
          {t("navigation.films")}
        </Link>

        <h1 className="film-category__title">
          {categoryTitle}
        </h1>
      </header>

      <section
        className="film-category__wall"
        aria-label={`${categoryTitle} films`}
      >
        <Wall
          items={items}
          onItemClick={openFilm}
          showText={false}
          storageKey="gallery-film-wall-layout-v1"
          labelsStorageKey={`gallery-film-wall-labels-${category}-v1`}
          useStoredLayout={false}
        />
      </section>

      {activeFilm && (
        <div
          className="film-viewer"
          role="dialog"
          aria-modal="true"
          aria-label={activeFilm.title}
          onClick={handleOverlayClick}
        >
          <button
            type="button"
            className="film-viewer__close"
            onClick={closeFilm}
            aria-label="Close film"
          >
            ×
          </button>

          <ShareButton
            className="film-viewer__share"
            title={`${activeFilm.title} — Natalya Hrebionka`}
          />

          <div className="film-viewer__information" aria-live="polite">
            <div className="film-viewer__heading">
              <strong>{activeFilm.title}</strong>
              <span>
                {String(activeFilmIndex + 1).padStart(2, "0")} /{" "}
                {String(items.length).padStart(2, "0")}
              </span>
            </div>

            {(activeFilm.year || activeFilm.duration) && (
              <div className="film-viewer__details">
                {activeFilm.year && <span>{activeFilm.year}</span>}
                {activeFilm.duration && <span>{activeFilm.duration}</span>}
              </div>
            )}
          </div>

          {items.length > 1 && (
            <>
              <button
                type="button"
                className="film-viewer__navigation film-viewer__navigation--previous"
                onClick={() => showSiblingFilm(-1)}
                aria-label="Previous film"
              >
                ‹
              </button>

              <button
                type="button"
                className="film-viewer__navigation film-viewer__navigation--next"
                onClick={() => showSiblingFilm(1)}
                aria-label="Next film"
              >
                ›
              </button>
            </>
          )}

          <div ref={playerRef} className="film-viewer__player">
            <button
              type="button"
              className="film-viewer__fullscreen"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? "Exit fullscreen" : "Open fullscreen"}
              title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {fullscreen ? "↙" : "⛶"}
            </button>

            <iframe
              key={activeFilm.id}
              src={`https://www.youtube.com/embed/${activeFilm.youtubeId}?autoplay=1&rel=0`}
              title={activeFilm.title}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>

          {activeFilm.description && (
            <p className="film-viewer__description">
              {activeFilm.description}
            </p>
          )}
        </div>
      )}
    </main>
  );
}
