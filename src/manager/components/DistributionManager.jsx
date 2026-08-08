import { useEffect, useMemo, useState } from "react";

import Wall from "../../components/gallery/Wall";
import films from "../../data/films";
import {
  loadGalleryData,
  publishGalleryData,
  GALLERY_DATA_UPDATED_EVENT,
} from "../../data/galleryStorage";
import {
  createPhotoPoster,
  createPhotoWallItems,
} from "../../data/photoWall";

const categories = [
  ["art", "ART"],
  ["beyond", "BEYOND"],
  ["in-focus", "IN FOCUS"],
];

function createFilm(category, youtubeId, filmsList) {
  const categoryFilms = filmsList.filter((film) => film.category === category);
  const column = categoryFilms.length % 3;
  const row = Math.floor(categoryFilms.length / 3);

  return {
    id: `film-${Date.now()}`,
    category,
    youtubeId,
    cover: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
    title: { en: "", cs: "", de: "", ru: "", uk: "" },
    description: { en: "", cs: "", de: "", ru: "", uk: "" },
    author: "Natalya Hrebionka",
    year: "",
    duration: "",
    genre: "",
    location: "",
    music: "",
    language: "",
    tags: [],
    featured: false,
    hidden: false,
    thumbnailTime: 0,
    poster: {
      x: 5 + column * 32.5,
      y: 5 + row * 33,
      width: 25,
      rotation: 0,
      zIndex: categoryFilms.length + 1,
    },
    seo: {
      title: { en: "", cs: "", de: "", ru: "", uk: "" },
      description: { en: "", cs: "", de: "", ru: "", uk: "" },
      keywords: { en: [], cs: [], de: [], ru: [], uk: [] },
    },
  };
}

function getFilmLabel(film, index) {
  return film.title?.en?.trim() || `Фильм ${index + 1}`;
}

export default function DistributionManager() {
  const [activeTab, setActiveTab] = useState("photos");
  const [exhibitions, setExhibitions] = useState(loadGalleryData);
  const [filmsData, setFilmsData] = useState(films);
  const [targetExhibitionId, setTargetExhibitionId] = useState(
    () => loadGalleryData()[0]?.id ?? ""
  );
  const [newYoutubeId, setNewYoutubeId] = useState("");
  const [newFilmCategory, setNewFilmCategory] = useState("art");
  const [photoStatus, setPhotoStatus] = useState("idle");
  const [filmStatus, setFilmStatus] = useState("saved");
  const [photoLayoutOpen, setPhotoLayoutOpen] = useState(false);
  const [photoFilter, setPhotoFilter] = useState("all");

  useEffect(() => {
    function refreshExhibitions(event) {
      const nextExhibitions = event.detail ?? loadGalleryData();
      setExhibitions(nextExhibitions);
      setTargetExhibitionId((currentId) =>
        nextExhibitions.some((exhibition) => exhibition.id === currentId)
          ? currentId
          : nextExhibitions[0]?.id ?? ""
      );
    }

    window.addEventListener(GALLERY_DATA_UPDATED_EVENT, refreshExhibitions);
    return () =>
      window.removeEventListener(
        GALLERY_DATA_UPDATED_EVENT,
        refreshExhibitions
      );
  }, []);

  const photos = useMemo(
    () => exhibitions.flatMap((exhibition) =>
      (exhibition.photos ?? []).map((photo) => ({
        ...photo,
        exhibitionId: exhibition.id,
      }))
    ),
    [exhibitions]
  );

  const targetExhibition = exhibitions.find(
    (exhibition) => exhibition.id === targetExhibitionId
  );

  const visiblePhotos = useMemo(
    () =>
      photoFilter === "exhibition"
        ? photos.filter((photo) => photo.exhibitionId === targetExhibitionId)
        : photos,
    [photoFilter, photos, targetExhibitionId]
  );

  const photoWallItems = useMemo(
    () => createPhotoWallItems(targetExhibition?.photos ?? []),
    [targetExhibition]
  );

  function updateExhibitions(nextExhibitions) {
    setExhibitions(nextExhibitions);
    setPhotoStatus("unsaved");
  }

  async function savePhotos(nextExhibitions = exhibitions) {
    try {
      setPhotoStatus("saving");
      const response = await fetch("/api/gallery-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextExhibitions),
      });

      if (!response.ok) throw new Error("Не удалось сохранить фотографии.");

      publishGalleryData(nextExhibitions);
      setPhotoStatus("saved");
    } catch (error) {
      console.error(error);
      setPhotoStatus("error");
    }
  }

  async function handlePhotoUpload(event) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length || !targetExhibitionId) return;

    try {
      setPhotoStatus("uploading");
      let nextExhibitions = exhibitions;

      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;

        const photoId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const image = await createWebpDataUrl(file);
        const response = await fetch("/api/gallery-photo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            exhibitionId: targetExhibitionId,
            photoId,
            image,
          }),
        });
        const result = await response.json();

        if (!response.ok || !result.saved) {
          throw new Error(result.message ?? "Не удалось загрузить фотографию.");
        }

        nextExhibitions = nextExhibitions.map((exhibition) =>
          exhibition.id === targetExhibitionId
            ? {
                ...exhibition,
                photos: [
                  ...(exhibition.photos ?? []),
                  { id: photoId, src: result.src, alt: "" },
                ],
              }
            : exhibition
        );
      }

      setExhibitions(nextExhibitions);
      await savePhotos(nextExhibitions);
    } catch (error) {
      console.error(error);
      setPhotoStatus("error");
    }
  }

  function movePhoto(photoId, fromExhibitionId, toExhibitionId) {
    if (fromExhibitionId === toExhibitionId) return;

    const sourceExhibition = exhibitions.find(
      (exhibition) => exhibition.id === fromExhibitionId
    );
    const photo = sourceExhibition?.photos?.find((item) => item.id === photoId);
    if (!photo) return;

    updateExhibitions(
      exhibitions.map((exhibition) => {
        if (exhibition.id === fromExhibitionId) {
          return {
            ...exhibition,
            photos: exhibition.photos.filter((item) => item.id !== photoId),
          };
        }
        if (exhibition.id === toExhibitionId) {
          return { ...exhibition, photos: [...(exhibition.photos ?? []), photo] };
        }
        return exhibition;
      })
    );
  }

  function removePhoto(photoId, exhibitionId) {
    if (!window.confirm("Убрать фотографию с сайта? Сам файл на компьютере останется.")) return;

    updateExhibitions(
      exhibitions.map((exhibition) =>
        exhibition.id === exhibitionId
          ? {
              ...exhibition,
              photos: (exhibition.photos ?? []).filter((photo) => photo.id !== photoId),
            }
          : exhibition
      )
    );
  }

  function updatePhotoLayout(layout) {
    if (!targetExhibitionId) return;

    const nextExhibitions = exhibitions.map((exhibition) => {
      if (exhibition.id !== targetExhibitionId) return exhibition;

      return {
        ...exhibition,
        photos: (exhibition.photos ?? []).map((photo, index) => ({
          ...photo,
          poster: {
            ...createPhotoPoster(index),
            ...photo.poster,
            ...layout[photo.id],
          },
        })),
      };
    });

    updateExhibitions(nextExhibitions);
  }

  function updateFilmCategory(filmId, category) {
    setFilmsData((current) =>
      current.map((film) =>
        film.id === filmId ? { ...film, category } : film
      )
    );
    setFilmStatus("unsaved");
  }

  function addFilm() {
    const youtubeId = getYoutubeId(newYoutubeId);
    if (!youtubeId) return;

    setFilmsData((current) => [
      ...current,
      createFilm(newFilmCategory, youtubeId, current),
    ]);
    setNewYoutubeId("");
    setFilmStatus("unsaved");
  }

  function removeFilm(filmId) {
    if (!window.confirm("Удалить видео из сайта? Ролик на YouTube не будет затронут.")) return;

    setFilmsData((current) => current.filter((film) => film.id !== filmId));
    setFilmStatus("unsaved");
  }

  async function saveFilms() {
    try {
      setFilmStatus("saving");
      const response = await fetch("/api/films-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(filmsData),
      });

      if (!response.ok) throw new Error("Не удалось сохранить фильмы.");

      setFilmStatus("saved");
    } catch (error) {
      console.error(error);
      setFilmStatus("error");
    }
  }

  return (
    <div className="distribution-manager">
      <header className="distribution-manager__header">
        <div>
          <h1>Распределение материалов</h1>
          <p>Добавляйте фотографии в выставки и видео — в нужную категорию.</p>
        </div>

        <div className="distribution-manager__tabs">
          <button type="button" className={activeTab === "photos" ? "is-active" : ""} onClick={() => setActiveTab("photos")}>
            Фотографии
          </button>
          <button type="button" className={activeTab === "films" ? "is-active" : ""} onClick={() => setActiveTab("films")}>
            Видео
          </button>
        </div>
      </header>

      {activeTab === "photos" && (
        <section className="distribution-manager__panel">
          <div className="distribution-manager__panel-header">
            <div>
              <h2>Фотографии</h2>
              <p>Файлы автоматически сохраняются как WebP с максимальной стороной 2000 px.</p>
            </div>
            <div className="distribution-manager__save">
              <span className={`distribution-manager__status is-${photoStatus}`}>
                {photoStatus === "saved" && "● Сохранено"}
                {photoStatus === "unsaved" && "● Есть изменения"}
                {photoStatus === "uploading" && "● Загрузка…"}
                {photoStatus === "saving" && "● Сохранение…"}
                {photoStatus === "error" && "● Не удалось сохранить"}
              </span>
              <button type="button" onClick={() => savePhotos()} disabled={photoStatus === "saved" || photoStatus === "uploading" || photoStatus === "saving"}>
                Сохранить
              </button>
            </div>
          </div>

          <div className="distribution-manager__upload-row">
            <label>
              Выставка
              <select value={targetExhibitionId} onChange={(event) => setTargetExhibitionId(event.target.value)}>
                {exhibitions.map((exhibition) => <option key={exhibition.id} value={exhibition.id}>{exhibition.title}</option>)}
              </select>
            </label>
            <label className="distribution-manager__upload-button">
              Добавить фотографии
              <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} />
            </label>
          </div>

          <label className="distribution-manager__photo-filter">
            Показать фотографии
            <select
              value={photoFilter}
              onChange={(event) => setPhotoFilter(event.target.value)}
            >
              <option value="all">Все фотографии</option>
              <option value="exhibition">Только выбранной выставки</option>
            </select>
          </label>

          {targetExhibition?.photos?.length > 0 && (
            <div className="distribution-manager__photo-layout-action">
              <button
                type="button"
                onClick={() => setPhotoLayoutOpen((open) => !open)}
              >
                {photoLayoutOpen
                  ? "Вернуться к списку фотографий"
                  : "Расположить фотографии на стене"}
              </button>
              <p>
                Перетаскивайте, меняйте размер и порядок слоёв — как у афиш и фильмов.
              </p>
            </div>
          )}

          {photoLayoutOpen && targetExhibition ? (
            <section className="distribution-manager__photo-wall">
              <h3>{targetExhibition.title}</h3>
              <Wall
                key={targetExhibition.id}
                items={photoWallItems}
                editable
                showText={false}
                showLabels={false}
                storageKey={`gallery-exhibition-${targetExhibition.id}-photo-layout-v1`}
                useStoredLayout={false}
                onLayoutChange={updatePhotoLayout}
              />
            </section>
          ) : photos.length === 0 ? (
            <p className="distribution-manager__empty">Фотографий ещё нет. Выберите выставку и добавьте первые файлы.</p>
          ) : visiblePhotos.length === 0 ? (
            <p className="distribution-manager__empty">В выбранной выставке пока нет фотографий.</p>
          ) : (
            <div className="distribution-manager__photo-grid">
              {visiblePhotos.map((photo) => (
                <article key={photo.id} className="distribution-manager__photo-card">
                  <img src={photo.src} alt="" />
                  <div>
                    <select value={photo.exhibitionId} onChange={(event) => movePhoto(photo.id, photo.exhibitionId, event.target.value)}>
                      {exhibitions.map((exhibition) => <option key={exhibition.id} value={exhibition.id}>{exhibition.title}</option>)}
                    </select>
                    <button type="button" onClick={() => removePhoto(photo.id, photo.exhibitionId)}>Убрать</button>
                  </div>
                </article>
              ))}
            </div>
          )}

        </section>
      )}

      {activeTab === "films" && (
        <section className="distribution-manager__panel">
          <div className="distribution-manager__panel-header">
            <div>
              <h2>Видео</h2>
              <p>Вставьте ссылку или YouTube ID — обложка создастся автоматически.</p>
            </div>
            <div className="distribution-manager__save">
              <span className={`distribution-manager__status is-${filmStatus}`}>
                {filmStatus === "saved" && "● Сохранено"}
                {filmStatus === "unsaved" && "● Есть изменения"}
                {filmStatus === "saving" && "● Сохранение…"}
                {filmStatus === "error" && "● Не удалось сохранить"}
              </span>
              <button type="button" onClick={saveFilms} disabled={filmStatus === "saved" || filmStatus === "saving"}>Сохранить</button>
            </div>
          </div>

          <div className="distribution-manager__new-film">
            <input value={newYoutubeId} placeholder="Ссылка на YouTube или YouTube ID" onChange={(event) => setNewYoutubeId(event.target.value)} />
            <select value={newFilmCategory} onChange={(event) => setNewFilmCategory(event.target.value)}>
              {categories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            <button type="button" onClick={addFilm} disabled={!getYoutubeId(newYoutubeId)}>Добавить видео</button>
          </div>

          <div className="distribution-manager__film-list">
            {filmsData.map((film, index) => (
              <article key={film.id} className="distribution-manager__film-row">
                <img src={film.cover} alt="" />
                <div>
                  <strong>{getFilmLabel(film, index)}</strong>
                  <small>{film.youtubeId}</small>
                </div>
                <select value={film.category} onChange={(event) => updateFilmCategory(film.id, event.target.value)}>
                  {categories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
                <button type="button" onClick={() => removeFilm(film.id)}>Убрать</button>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function getYoutubeId(value) {
  const text = value.trim();
  if (/^[\w-]{11}$/.test(text)) return text;

  try {
    const url = new URL(text);
    if (url.hostname.includes("youtu.be")) return url.pathname.slice(1);
    return url.searchParams.get("v") ?? "";
  } catch {
    return "";
  }
}

async function createWebpDataUrl(file) {
  const image = await new Promise((resolve, reject) => {
    const source = new Image();
    const objectUrl = URL.createObjectURL(file);
    source.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(source);
    };
    source.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Не удалось открыть фотографию."));
    };
    source.src = objectUrl;
  });

  const scale = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob) throw new Error("Не удалось подготовить WebP-копию.");

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Не удалось подготовить файл."));
    reader.readAsDataURL(blob);
  });
}
