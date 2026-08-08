import { useEffect, useMemo, useRef, useState } from "react";

import Wall from "../../components/gallery/Wall";
import films from "../../data/films";
import {
  applyFilmEdits,
  loadFilmEdits,
  saveFilmEdits,
} from "../../data/filmStorage";
import {
  saveSiteSettings,
  useSiteSettings,
} from "../../data/siteSettings";

const categories = [
  { id: "art", title: "ART" },
  { id: "beyond", title: "BEYOND" },
  { id: "in-focus", title: "IN FOCUS" },
];

const defaultCategoryPosters = {
  beyond: { x: 6, y: 190, width: 35, height: 244, rotation: -0.7 },
  art: { x: 45, y: 0, width: 50, height: 385, rotation: 0.45 },
  "in-focus": { x: 25, y: 490, width: 46, height: 250, rotation: -0.25 },
};

const languages = [
  ["en", "English"],
  ["cs", "Čeština"],
  ["ru", "Русский"],
  ["uk", "Українська"],
  ["de", "Deutsch"],
];

const LEGACY_LABELS_KEY = "gallery-film-wall-layout-v1-wall-labels-v1";

function getCategoryLabelsKey(category) {
  return `gallery-film-wall-labels-${category}-v1`;
}

function migrateLegacyLabels() {
  try {
    const legacyLabels = localStorage.getItem(LEGACY_LABELS_KEY);
    const inFocusKey = getCategoryLabelsKey("in-focus");

    if (legacyLabels && !localStorage.getItem(inFocusKey)) {
      localStorage.setItem(inFocusKey, legacyLabels);
    }
  } catch (error) {
    console.error("Не удалось перенести подписи по категориям:", error);
  }
}

function getFilmLabel(film, index) {
  return (
    film.title?.en?.trim() ||
    film.youtubeTitle?.trim() ||
    `Фильм ${index + 1}`
  );
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Не удалось открыть изображение."));
    };
    image.src = url;
  });
}

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export default function FilmManager() {
  useState(() => migrateLegacyLabels());

  const siteSettings = useSiteSettings();
  const [activeCategory, setActiveCategory] = useState("art");
  const [filmData, setFilmData] = useState(() => applyFilmEdits(films));
  const [selectedId, setSelectedId] = useState(null);
  const [textLanguage, setTextLanguage] = useState("en");
  const [saved, setSaved] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [labelSelected, setLabelSelected] = useState(false);
  const [importingIds, setImportingIds] = useState([]);
  const importedIds = useRef(new Set());
  const categoryCoverInputRef = useRef(null);
  const [categoryCoverSaving, setCategoryCoverSaving] = useState(false);
  const [categoryCoverError, setCategoryCoverError] = useState("");
  const [posterDraft, setPosterDraft] = useState(defaultCategoryPosters.art);
  const [posterDirty, setPosterDirty] = useState(false);
  const [posterSaving, setPosterSaving] = useState(false);
  const [posterError, setPosterError] = useState("");
  const posterDragRef = useRef(null);

  useEffect(() => {
    setPosterDraft({
      ...defaultCategoryPosters[activeCategory],
      ...siteSettings.films?.posters?.[activeCategory],
    });
    setPosterDirty(false);
    setPosterError("");
  }, [activeCategory, siteSettings.films?.posters]);

  const categoryFilms = useMemo(
    () =>
      filmData
        .filter((film) => film.category === activeCategory && !film.hidden)
        .map((film, index) => ({
          ...film,
          title: getFilmLabel(film, index),
        })),
    [activeCategory, filmData]
  );

  const selectedFilm = filmData.find((film) => film.id === selectedId) ?? null;

  async function importYouTubeTitle(film, { force = false } = {}) {
    if (!film?.youtubeId || importingIds.includes(film.id)) return;

    setImportingIds((current) => [...current, film.id]);
    setSaveError("");

    try {
      const response = await fetch(
        `/api/youtube-title?videoId=${encodeURIComponent(film.youtubeId)}`
      );
      const result = await response.json();
      const title = String(result.title ?? "").trim();

      if (!response.ok || !title) {
        throw new Error(result.message || "Название не получено.");
      }

      setFilmData((current) =>
        current.map((item) => {
          if (item.id !== film.id) return item;

          const currentTitle = item.title?.en?.trim() || "";

          return {
            ...item,
            youtubeTitle: title,
            title: {
              ...item.title,
              en: force || !currentTitle ? title : currentTitle,
            },
          };
        })
      );
      setSaved(false);
    } catch (error) {
      console.error(error);
      setSaveError("Не удалось получить название с YouTube. Попробуйте ещё раз.");
    } finally {
      importedIds.current.add(film.id);
      setImportingIds((current) => current.filter((id) => id !== film.id));
    }
  }

  useEffect(() => {
    const filmsWithoutSourceTitle = filmData.filter(
      (film) =>
        film.category === activeCategory &&
        !film.youtubeTitle?.trim() &&
        !importedIds.current.has(film.id)
    );

    filmsWithoutSourceTitle.forEach((film) => {
      importYouTubeTitle(film);
    });
  }, [activeCategory]); // Import happens once when a category is opened.

  function selectCategory(category) {
    setActiveCategory(category);
    setSelectedId(null);
    setLabelSelected(false);
  }

  async function handleCategoryCoverUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setCategoryCoverError("Выберите файл изображения.");
      return;
    }

    setCategoryCoverSaving(true);
    setCategoryCoverError("");

    try {
      const image = await loadImage(file);
      const scale = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.85)
      );

      if (!blob) throw new Error("Не удалось подготовить WebP-копию.");

      const response = await fetch("/api/film-category-cover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: activeCategory,
          image: await readAsDataUrl(blob),
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.saved) {
        throw new Error(result.message || "Не удалось сохранить заставку.");
      }

      await saveSiteSettings({
        ...siteSettings,
        films: {
          ...siteSettings.films,
          covers: {
            ...siteSettings.films?.covers,
            [activeCategory]: result.cover,
          },
        },
      });
    } catch (error) {
      console.error(error);
      setCategoryCoverError(error.message || "Не удалось заменить заставку.");
    } finally {
      setCategoryCoverSaving(false);
    }
  }

  function updatePoster(changes) {
    setPosterDraft((current) => ({ ...current, ...changes }));
    setPosterDirty(true);
  }

  function beginPosterDrag(event) {
    if (event.button !== 0) return;

    const stage = event.currentTarget.parentElement;
    const bounds = stage.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    posterDragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: posterDraft.x,
      startY: posterDraft.y,
      width: bounds.width,
      height: bounds.height,
      mode: "move",
    };
  }

  function beginPosterResize(event) {
    event.preventDefault();
    event.stopPropagation();

    const stage = event.currentTarget.parentElement.parentElement;
    const bounds = stage.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    posterDragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startWidth: posterDraft.width,
      width: bounds.width,
      height: bounds.height,
      mode: "resize",
    };
  }

  function movePosterDrag(event) {
    const drag = posterDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (drag.mode === "resize") {
      const base = defaultCategoryPosters[activeCategory];
      const maxWidth = Math.max(12, 100 - posterDraft.x);
      const nextWidth = Math.max(
        12,
        Math.min(maxWidth, drag.startWidth + ((event.clientX - drag.startClientX) / drag.width) * 100)
      );
      const scale = nextWidth / base.width;
      const nextHeight = Math.round(base.height * scale);

      updatePoster({
        width: Math.round(nextWidth * 10) / 10,
        height: Math.min(nextHeight, Math.max(60, 720 - posterDraft.y)),
      });
      return;
    }

    const maxX = Math.max(0, 100 - posterDraft.width);
    const maxY = Math.max(0, 720 - posterDraft.height);
    const x = drag.startX + ((event.clientX - drag.startClientX) / drag.width) * 100;
    const y = drag.startY + ((event.clientY - drag.startClientY) / drag.height) * 720;
    updatePoster({
      x: Math.round(Math.max(0, Math.min(maxX, x)) * 10) / 10,
      y: Math.round(Math.max(0, Math.min(maxY, y))),
    });
  }

  function endPosterDrag(event) {
    if (posterDragRef.current?.pointerId === event.pointerId) {
      posterDragRef.current = null;
    }
  }

  function changePosterScale(event) {
    const scale = Number(event.target.value) / 100;
    const base = defaultCategoryPosters[activeCategory];
    const width = Math.round(base.width * scale * 10) / 10;
    const height = Math.round(base.height * scale);
    updatePoster({
      width,
      height,
      x: Math.min(posterDraft.x, Math.max(0, 100 - width)),
      y: Math.min(posterDraft.y, Math.max(0, 720 - height)),
    });
  }

  async function savePosterLayout() {
    setPosterSaving(true);
    setPosterError("");

    try {
      await saveSiteSettings({
        ...siteSettings,
        films: {
          ...siteSettings.films,
          posters: {
            ...siteSettings.films?.posters,
            [activeCategory]: posterDraft,
          },
        },
      });
      setPosterDirty(false);
    } catch (error) {
      console.error(error);
      setPosterError("Не удалось сохранить положение заставки.");
    } finally {
      setPosterSaving(false);
    }
  }

  function updateFilm(changes) {
    if (!selectedId) return;

    setFilmData((current) =>
      current.map((film) =>
        film.id === selectedId ? { ...film, ...changes } : film
      )
    );
    setSaved(false);
  }

  function updateLocalizedField(field, value) {
    if (!selectedFilm) return;

    updateFilm({
      [field]: {
        ...selectedFilm[field],
        [textLanguage]: value,
      },
    });
  }

  function handleCategoryAssignment(category) {
    updateFilm({ category });
    setActiveCategory(category);
  }

  function handleLayoutChange(layout) {
    setFilmData((current) =>
      current.map((film) =>
        layout[film.id]
          ? {
              ...film,
              poster: {
                ...film.poster,
                ...layout[film.id],
              },
            }
          : film
      )
    );
    setSaved(false);
    setSaveError("");
  }

  async function handleSave() {
    const originalById = Object.fromEntries(films.map((film) => [film.id, film]));
    const previousEdits = loadFilmEdits();
    const nextEdits = { ...previousEdits };

    filmData.forEach((film) => {
      if (!originalById[film.id]) return;

      nextEdits[film.id] = {
        category: film.category,
        youtubeId: film.youtubeId,
        youtubeTitle: film.youtubeTitle ?? "",
        cover: film.cover,
        title: film.title,
        description: film.description,
        year: film.year,
        duration: film.duration,
        genre: film.genre,
        country: film.country ?? "",
        city: film.city ?? "",
        mood: film.mood ?? "",
        location: film.location,
        music: film.music,
        language: film.language,
        tags: film.tags,
        keywords: film.keywords ?? [],
        featured: film.featured,
        hidden: film.hidden,
        poster: film.poster,
      };
    });

    setSaving(true);
    setSaveError("");

    try {
      await saveFilmEdits(nextEdits);
      setSaved(true);
    } catch (error) {
      console.error(error);
      setSaveError("Файл не сохранён. Запустите сайт через npm run dev.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="film-manager">
      <header className="film-manager__header">
        <div>
          <h1>Фильмы</h1>
          <p>Выберите категорию, затем фильм на стене.</p>
        </div>

        <div className="film-manager__save-area">
          <span className={saved ? "is-saved" : "is-unsaved"}>
            ● {saving ? "Сохранение…" : saved ? "Сохранено в проект" : "Не сохранено"}
          </span>
          <button type="button" onClick={handleSave} disabled={saved || saving}>
            {saving ? "Сохраняю…" : "Сохранить"}
          </button>
          {saveError && <small className="film-manager__save-error">{saveError}</small>}
        </div>
      </header>

      <nav className="film-manager__categories" aria-label="Категории фильмов">
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className={activeCategory === category.id ? "is-active" : ""}
            onClick={() => selectCategory(category.id)}
          >
            {category.title}
          </button>
        ))}

        <label className="film-manager__film-picker">
          Фильм
          <select
            value={selectedId ?? ""}
            onChange={(event) => setSelectedId(event.target.value || null)}
          >
            <option value="">Выберите фильм</option>
            {filmData
              .filter((film) => film.category === activeCategory)
              .map((film, index) => (
                <option key={film.id} value={film.id}>
                  {getFilmLabel(film, index)}
                  {film.hidden ? " (скрыт)" : ""}
                </option>
              ))}
          </select>
        </label>
      </nav>

      <section className="film-manager__category-cover">
        <img
          src={siteSettings.films?.covers?.[activeCategory]}
          alt=""
        />
        <div>
          <h2>Заставка раздела {categories.find((category) => category.id === activeCategory)?.title}</h2>
          <p>Это изображение показывается на странице «Фильмы», а не является кадром YouTube.</p>
          <button
            type="button"
            onClick={() => categoryCoverInputRef.current?.click()}
            disabled={categoryCoverSaving}
          >
            {categoryCoverSaving ? "Сохраняю…" : "Заменить заставку"}
          </button>
          <input
            ref={categoryCoverInputRef}
            type="file"
            accept="image/*"
            onChange={handleCategoryCoverUpload}
            hidden
          />
          {categoryCoverError && <small>{categoryCoverError}</small>}
        </div>
      </section>

      <section className="film-manager__poster-layout">
        <div className="film-manager__poster-layout-header">
          <div>
            <h2>Расположение заставки</h2>
            <p>На макете видны все разделы. Перетащите выбранную карточку; размер меняется круглым маркером в её правом нижнем углу.</p>
          </div>
          <button
            type="button"
            onClick={savePosterLayout}
            disabled={!posterDirty || posterSaving}
          >
            {posterSaving ? "Сохраняю…" : "Сохранить расположение"}
          </button>
        </div>

        <div className="film-manager__poster-stage">
          {categories.map((category) => {
            const isSelected = category.id === activeCategory;
            const poster = isSelected
              ? posterDraft
              : {
                  ...defaultCategoryPosters[category.id],
                  ...siteSettings.films?.posters?.[category.id],
                };

            return (
              <div
                key={category.id}
                className={`film-manager__poster-card film-manager__poster-card--${category.id} ${isSelected ? "is-selected" : ""}`}
                role={isSelected ? "button" : undefined}
                tabIndex={isSelected ? 0 : undefined}
                aria-label={isSelected ? "Переместить заставку" : undefined}
                onPointerDown={isSelected ? beginPosterDrag : undefined}
                onPointerMove={isSelected ? movePosterDrag : undefined}
                onPointerUp={isSelected ? endPosterDrag : undefined}
                onPointerCancel={isSelected ? endPosterDrag : undefined}
                style={{
                  left: `${poster.x}%`,
                  top: `${(poster.y / 720) * 100}%`,
                  width: `${poster.width}%`,
                  height: `${(poster.height / 720) * 100}%`,
                  transform: `rotate(${poster.rotation}deg)`,
                }}
              >
                <img src={siteSettings.films?.covers?.[category.id]} alt="" draggable="false" />
                <span>{category.title}</span>
                {isSelected && (
                  <button
                    type="button"
                    className="film-manager__poster-resize"
                    aria-label="Изменить размер заставки"
                    onPointerDown={beginPosterResize}
                  />
                )}
              </div>
            );
          })}
        </div>

        <label className="film-manager__poster-scale">
          Размер: {Math.round((posterDraft.width / defaultCategoryPosters[activeCategory].width) * 100)}%
          <input
            type="range"
            min="50"
            max="160"
            value={Math.round((posterDraft.width / defaultCategoryPosters[activeCategory].width) * 100)}
            onChange={changePosterScale}
          />
        </label>

        {posterError && <small className="film-manager__poster-error">{posterError}</small>}
      </section>

      <div className="film-manager__workspace">
        <section className="film-manager__wall">
          <Wall
            key={activeCategory}
            items={categoryFilms}
            editable
            showText={false}
            storageKey="gallery-film-wall-layout-v1"
            labelsStorageKey={getCategoryLabelsKey(activeCategory)}
            labelControlsTargetId="film-manager-label-controls"
            onSelectItem={(film) => {
              setSelectedId(film?.id ?? null);
              setLabelSelected(false);
            }}
            onSelectLabel={(label) => setLabelSelected(Boolean(label))}
            onLayoutChange={handleLayoutChange}
          />
        </section>

        <aside className="film-manager__properties">
          <h2>Свойства</h2>

          <div id="film-manager-label-controls" className="film-manager__label-controls" />

          {!labelSelected && !selectedFilm && (
            <p>Выберите фильм или надпись на стене.</p>
          )}

          {!labelSelected && selectedFilm && (
            <div className="film-manager__form">
              <label>
                Категория
                <select
                  value={selectedFilm.category}
                  onChange={(event) => handleCategoryAssignment(event.target.value)}
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.title}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                YouTube ID
                <input
                  value={selectedFilm.youtubeId}
                  onChange={(event) => updateFilm({ youtubeId: event.target.value })}
                />
              </label>

              <div className="film-manager__youtube-title">
                <span>
                  YouTube: {selectedFilm.youtubeTitle || "название ещё не загружено"}
                </span>
                <button
                  type="button"
                  onClick={() => importYouTubeTitle(selectedFilm, { force: false })}
                  disabled={importingIds.includes(selectedFilm.id)}
                >
                  {importingIds.includes(selectedFilm.id)
                    ? "Загружаю…"
                    : "Получить название с YouTube"}
                </button>
              </div>

              <label>
                Обложка
                <input
                  value={selectedFilm.cover}
                  onChange={(event) => updateFilm({ cover: event.target.value })}
                />
              </label>

              <section className="film-manager__localized-fields">
                <div className="film-manager__localized-header">
                  <h3>Текст для сайта</h3>
                  <label>
                    Язык
                    <select
                      value={textLanguage}
                      onChange={(event) => setTextLanguage(event.target.value)}
                    >
                      {languages.map(([code, label]) => (
                        <option key={code} value={code}>{label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label>
                  Название фильма
                  <input
                    value={selectedFilm.title?.[textLanguage] ?? ""}
                    placeholder={textLanguage === "en" ? selectedFilm.youtubeTitle || "Название фильма" : "Перевод названия"}
                    onChange={(event) => updateLocalizedField("title", event.target.value)}
                  />
                </label>

                <label>
                  Описание
                  <textarea
                    rows="4"
                    value={selectedFilm.description?.[textLanguage] ?? ""}
                    placeholder="Краткое описание фильма"
                    onChange={(event) => updateLocalizedField("description", event.target.value)}
                  />
                </label>
              </section>

              <div className="film-manager__two-columns">
                <label>
                  Год
                  <input value={selectedFilm.year} onChange={(event) => updateFilm({ year: event.target.value })} />
                </label>
                <label>
                  Длительность
                  <input value={selectedFilm.duration} onChange={(event) => updateFilm({ duration: event.target.value })} />
                </label>
              </div>

              <div className="film-manager__two-columns">
                <label>
                  Страна
                  <input value={selectedFilm.country ?? ""} onChange={(event) => updateFilm({ country: event.target.value })} />
                </label>
                <label>
                  Город
                  <input value={selectedFilm.city ?? ""} onChange={(event) => updateFilm({ city: event.target.value })} />
                </label>
              </div>

              <div className="film-manager__two-columns">
                <label>
                  Жанр
                  <input value={selectedFilm.genre} onChange={(event) => updateFilm({ genre: event.target.value })} />
                </label>
                <label>
                  Настроение
                  <input value={selectedFilm.mood ?? ""} onChange={(event) => updateFilm({ mood: event.target.value })} />
                </label>
              </div>

              <label>
                Место
                <input value={selectedFilm.location} onChange={(event) => updateFilm({ location: event.target.value })} />
              </label>

              <label>
                Музыка
                <input value={selectedFilm.music} onChange={(event) => updateFilm({ music: event.target.value })} />
              </label>

              <label>
                Теги через запятую
                <input
                  value={(selectedFilm.tags ?? []).join(", ")}
                  onChange={(event) => updateFilm({ tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) })}
                />
              </label>

              <label>
                Поисковые слова через запятую
                <input
                  value={(selectedFilm.keywords ?? []).join(", ")}
                  onChange={(event) => updateFilm({ keywords: event.target.value.split(",").map((word) => word.trim()).filter(Boolean) })}
                />
              </label>

              <label className="film-manager__checkbox">
                <input type="checkbox" checked={selectedFilm.featured} onChange={(event) => updateFilm({ featured: event.target.checked })} />
                Избранный фильм
              </label>

              <label className="film-manager__checkbox">
                <input type="checkbox" checked={selectedFilm.hidden} onChange={(event) => updateFilm({ hidden: event.target.checked })} />
                Скрыть фильм
              </label>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
