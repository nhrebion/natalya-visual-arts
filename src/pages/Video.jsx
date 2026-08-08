import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ShareButton from "../components/layout/ShareButton";
import films from "../data/films";
import { applyFilmEdits } from "../data/filmStorage";
import { useSiteSettings } from "../data/siteSettings";
import "../styles/video.css";

const filmSections = [
  {
    id: "beyond",
    title: "BEYOND",
    descriptionKey: "filmsBeyond",
    cover: "https://i.ytimg.com/vi/VBHIly3X08U/hqdefault.jpg",
    className: "films-page__card--beyond",
  },
  {
    id: "art",
    title: "ART",
    descriptionKey: "filmsArt",
    cover: "https://i.ytimg.com/vi/gKNPDW3PuTA/hqdefault.jpg",
    className: "films-page__card--art",
  },
  {
    id: "in-focus",
    title: "IN FOCUS",
    descriptionKey: "filmsInFocus",
    cover: "https://i.ytimg.com/vi/bLozM59pfbE/hqdefault.jpg",
    className: "films-page__card--in-focus",
  },
];

export default function Video() {
  const { t, i18n } = useTranslation();
  const siteSettings = useSiteSettings();
  const [query, setQuery] = useState("");
  const [hoveredSectionId, setHoveredSectionId] = useState(null);
  const [dataVersion, setDataVersion] = useState(0);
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

  const searchResults = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    if (!search) return [];

    return applyFilmEdits(films)
      .filter((film) => !film.hidden)
      .filter((film) => {
        const searchText = [
          ...Object.values(film.title ?? {}),
          ...Object.values(film.description ?? {}),
          film.youtubeTitle,
          film.country,
          film.city,
          film.location,
          film.genre,
          film.mood,
          ...(film.tags ?? []),
          ...(film.keywords ?? []),
        ].filter(Boolean).join(" ").toLocaleLowerCase();

        return searchText.includes(search);
      })
      .map((film, index) => ({
        ...film,
        displayTitle:
          film.title?.[language]?.trim() ||
          film.title?.en?.trim() ||
          film.youtubeTitle?.trim() ||
          `Film ${index + 1}`,
      }));
  }, [dataVersion, language, query]);

  const sections = useMemo(
    () =>
      filmSections.map((section) => ({
        ...section,
        cover: siteSettings.films?.covers?.[section.id] || section.cover,
        poster: siteSettings.films?.posters?.[section.id],
      })),
    [siteSettings.films]
  );

  const hoveredSection = sections.find(
    (section) => section.id === hoveredSectionId?.id
  );

  const previewFilms = useMemo(() => {
    if (!hoveredSectionId) return [];

    return applyFilmEdits(films)
      .filter(
        (film) =>
          film.category === hoveredSectionId.id &&
          !film.hidden
      )
      .slice(0, 8)
      .map((film, index) => ({
        ...film,
        displayTitle:
          film.title?.[language]?.trim() ||
          film.title?.en?.trim() ||
          film.youtubeTitle?.trim() ||
          `Film ${index + 1}`,
      }));
  }, [dataVersion, hoveredSectionId, language]);

  function showCategoryPreview(section, event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const previewWidth = Math.min(360, window.innerWidth * 0.29);
    const gap = 32;
    const fitsOnRight = rect.right + gap + previewWidth < window.innerWidth - 20;
    const left = fitsOnRight
      ? rect.right + gap
      : Math.max(20, rect.left - gap - previewWidth);
    const top = Math.max(
      120,
      Math.min(rect.top + rect.height * 0.12, window.innerHeight - 260)
    );

    setHoveredSectionId({ id: section.id, top, left });
  }

  return (
    <main className="films-page">
      <header className="films-page__header">
        <h1 className="films-page__title">{t("common.films")}</h1>
        <ShareButton className="films-page__share" title="Natalya Hrebionka — Films" />
        <div className="films-page__search-wrap">
          <label className="films-page__search" aria-label="Поиск фильмов">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск фильмов"
            />
          </label>

          {query.trim() && (
            <div className="films-page__search-suggestions">
              {searchResults.slice(0, 5).map((film) => (
                <Link key={film.id} to={`/video/${film.category}?film=${film.id}`}>
                  <img src={film.cover} alt="" />
                  <span>{film.displayTitle}</span>
                </Link>
              ))}
              {searchResults.length === 0 && <p>Ничего не найдено</p>}
            </div>
          )}
        </div>
      </header>

      {query.trim() && (
        <section className="films-page__search-results" aria-label="Результаты поиска">
          <p>Найдено: {searchResults.length}</p>
          {searchResults.map((film) => (
            <Link key={film.id} to={`/video/${film.category}?film=${film.id}`} className="films-page__search-result">
              <img src={film.cover} alt="" />
              <span>{film.displayTitle}</span>
            </Link>
          ))}
        </section>
      )}

      {!query.trim() && <section
        className="films-page__wall"
        aria-label={t("common.filmCollections")}
      >
        {sections.map((section) => (
          <Link
            key={section.id}
            to={`/video/${section.id}`}
            className={`films-page__card ${section.className} ${
              hoveredSectionId?.id === section.id ? "films-page__card--previewed" : ""
            }`}
            aria-label={t("common.openCategory", { title: section.title })}
            onMouseEnter={(event) => showCategoryPreview(section, event)}
            onMouseLeave={() => setHoveredSectionId(null)}
            onFocus={(event) => showCategoryPreview(section, event)}
            onBlur={() => setHoveredSectionId(null)}
            style={{
              "--card-x": `${section.poster.x}%`,
              "--card-y": `${section.poster.y}px`,
              "--card-width": `${section.poster.width}%`,
              "--card-height": `${section.poster.height}px`,
              "--card-rotation": `${section.poster.rotation}deg`,
            }}
          >
            <img
              className="films-page__image"
              src={section.cover}
              alt=""
            />

            <div className="films-page__shade" />

            <div className="films-page__content">
              <h2 className="films-page__card-title">
                {section.title}
              </h2>

              <p className="films-page__description">
                {t(`common.${section.descriptionKey}`)}
              </p>
            </div>
          </Link>
        ))}
      </section>}

      {hoveredSection && (
        <>
          <div className="films-page__preview-dim" aria-hidden="true" />

          <aside
            className="films-page__category-preview"
            aria-live="polite"
            style={{
              "--preview-top": `${hoveredSectionId.top}px`,
              "--preview-left": `${hoveredSectionId.left}px`,
            }}
          >
            <p key={hoveredSection.id} className="films-page__category-note">
              {t(`common.${hoveredSection.descriptionKey}`)}
            </p>

            {previewFilms.length > 0 && (
              <div className="films-page__filmstrip" aria-label={`${hoveredSection.title} films`}>
                <div className="films-page__filmstrip-track">
                  {[...previewFilms, ...previewFilms].map((film, index) => (
                    <img
                      key={`${film.id}-${index}`}
                      src={film.cover}
                      alt={film.displayTitle}
                    />
                  ))}
                </div>
              </div>
            )}
          </aside>
        </>
      )}
    </main>
  );
}
