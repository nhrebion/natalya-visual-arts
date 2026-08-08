import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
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

function createSearchText(film) {
  return [
    ...Object.values(film.title ?? {}),
    ...Object.values(film.description ?? {}),
    film.youtubeTitle,
    film.country,
    film.city,
    film.location,
    film.genre,
    film.mood,
    film.music,
    ...(film.tags ?? []),
    ...(film.keywords ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase();
}

function getFilmShareUrl(category, filmId) {
  const url = new URL(window.location.href);
  url.pathname = `/video/${category}`;
  url.search = "";
  url.searchParams.set("film", filmId);
  return url.toString();
}

export default function FilmCategory() {
  const { category } = useParams();
  const { i18n, t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeFilm, setActiveFilm] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [query, setQuery] = useState("");
  const [dataVersion, setDataVersion] = useState(0);
  const playerRef = useRef(null);

  const categoryTitle = categoryTitles[category];
  const language = (i18n.resolvedLanguage ?? i18n.language ?? "en").split("-")[0];

  useEffect(() => {
    const updateData = () => setDataVersion((current) => current + 1);
    window.addEventListener("gallery-film-data-updated", updateData);
    window.addEventListener("storage", updateData);

    return () => {
      window.removeEventListener("gallery-film-data-updated", updateData);
      window.removeEventListener("storage", updateData);
    };
  }, []);

  const allItems = useMemo(() => {
    return applyFilmEdits(films)
      .filter((film) => film.category === category && !film.hidden)
      .map((film, index) => ({
        ...film,
        localizedTitle:
          film.title?.[language]?.trim() ||
          film.title?.en?.trim() ||
          film.youtubeTitle?.trim() ||
          `Film ${index + 1}`,
        description:
          film.description?.[language]?.trim() ||
          film.description?.en?.trim() ||
          "",
      }));
  }, [category, dataVersion, language]);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const items = useMemo(
    () =>
      normalizedQuery
        ? allItems.filter((film) => createSearchText(film).includes(normalizedQuery))
        : allItems,
    [allItems, normalizedQuery]
  );

  useEffect(() => {
    const requestedFilmId = searchParams.get("film");
    if (!requestedFilmId) return;

    const requestedFilm = allItems.find((film) => film.id === requestedFilmId);
    if (requestedFilm) setActiveFilm(requestedFilm);
  }, [allItems, searchParams]);

  const activeFilmIndex = activeFilm
    ? items.findIndex((film) => film.id === activeFilm.id)
    : -1;

  function openFilm(film) {
    setActiveFilm(film);
    setSearchParams({ film: film.id });
  }

  function closeFilm() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setActiveFilm(null);
    setSearchParams({});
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
    const nextFilm = items[(currentIndex + direction + items.length) % items.length];
    setActiveFilm(nextFilm);
    setSearchParams({ film: nextFilm.id });
  }

  useEffect(() => {
    if (!activeFilm) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeFilm();
        return;
      }
      if (event.key === "ArrowLeft") showSiblingFilm(-1);
      if (event.key === "ArrowRight") showSiblingFilm(1);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeFilm, items]);

  useEffect(() => {
    const handleFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  if (!categoryTitle) {
    return <main className="film-category film-category--not-found"><h1>{t("common.categoryNotFound")}</h1></main>;
  }

  return (
    <main className="film-category">
      <header className="film-category__header">
        <ShareButton className="film-category__share" title={`${categoryTitle} — Natalya Hrebionka`} />
        <Link className="film-category__back" to="/video"><span aria-hidden="true">←</span>{t("navigation.films")}</Link>
        <h1 className="film-category__title">{categoryTitle}</h1>
        <div className="film-search-wrap">
          <label className="film-search" aria-label="Поиск фильмов">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск фильмов"
            />
          </label>

          {query.trim() && (
            <div className="film-search-suggestions">
              {items.slice(0, 5).map((film) => (
                <button key={film.id} type="button" onClick={() => openFilm(film)}>
                  <img src={film.cover} alt="" />
                  <span>{film.localizedTitle}</span>
                </button>
              ))}
              {items.length === 0 && <p>Ничего не найдено</p>}
            </div>
          )}
        </div>
      </header>

      {normalizedQuery && <p className="film-category__search-result">Найдено: {items.length}</p>}

      {items.length > 0 ? (
        <section className="film-category__wall" aria-label={`${categoryTitle} — ${t("common.films")}`}>
          <Wall
            items={items}
            onItemClick={openFilm}
            showText={false}
            showCaption
            showVideoPreview
            storageKey="gallery-film-wall-layout-v1"
            labelsStorageKey={`gallery-film-wall-labels-${category}-v1`}
            useStoredLayout={false}
          />
        </section>
      ) : (
        <p className="film-category__empty">По вашему запросу фильмы не найдены.</p>
      )}

      {activeFilm && (
        <div className="film-viewer" role="dialog" aria-modal="true" aria-label={activeFilm.localizedTitle} onClick={(event) => event.target === event.currentTarget && closeFilm()}>
          <button type="button" className="film-viewer__close" onClick={closeFilm} aria-label={t("common.closeFilm")}>×</button>
          <ShareButton className="film-viewer__share" title={`${activeFilm.localizedTitle} — Natalya Hrebionka`} url={getFilmShareUrl(category, activeFilm.id)} />

          <div className="film-viewer__information" aria-live="polite">
            <div className="film-viewer__heading">
              <strong>{activeFilm.localizedTitle}</strong>
              <span>{String(activeFilmIndex + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
            </div>
            {(activeFilm.year || activeFilm.duration) && <div className="film-viewer__details">{activeFilm.year && <span>{activeFilm.year}</span>}{activeFilm.duration && <span>{activeFilm.duration}</span>}</div>}
          </div>

          {items.length > 1 && <>
            <button type="button" className="film-viewer__navigation film-viewer__navigation--previous" onClick={() => showSiblingFilm(-1)} aria-label={t("common.previousFilm")}>‹</button>
            <button type="button" className="film-viewer__navigation film-viewer__navigation--next" onClick={() => showSiblingFilm(1)} aria-label={t("common.nextFilm")}>›</button>
          </>}

          <div ref={playerRef} className="film-viewer__player">
            <button type="button" className="film-viewer__fullscreen" onClick={toggleFullscreen} aria-label={fullscreen ? t("common.exitFullscreen") : t("common.openFullscreen")} title={fullscreen ? t("common.exitFullscreen") : t("common.openFullscreen")}>{fullscreen ? "↙" : "⛶"}</button>
            <iframe key={activeFilm.id} src={`https://www.youtube.com/embed/${activeFilm.youtubeId}?autoplay=1&rel=0`} title={activeFilm.localizedTitle} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          </div>

          {activeFilm.description && <p className="film-viewer__description">{activeFilm.description}</p>}
        </div>
      )}
    </main>
  );
}
