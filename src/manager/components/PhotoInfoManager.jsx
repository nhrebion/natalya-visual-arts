import { useEffect, useMemo, useState } from "react";

import {
  publishGalleryData,
  useGalleryData,
} from "../../data/galleryStorage";
import { CONTENT_LANGUAGES } from "../../data/contentLanguages";

const PHOTO_FIELDS = [
  ["title", "Название"],
  ["description", "Описание"],
  ["year", "Год"],
  ["location", "Место"],
  ["alt", "SEO"],
];

function getPhotoName(photo, index) {
  return photo.title?.trim() || photo.alt?.trim() || `Фотография ${index + 1}`;
}

function getCompletedFields(photo) {
  return PHOTO_FIELDS.filter(([field]) => photo[field]?.trim()).length;
}

export default function PhotoInfoManager({ exhibitionId = null, embedded = false }) {
  const savedExhibitions = useGalleryData();
  const [exhibitions, setExhibitions] = useState(savedExhibitions);
  const [selectedExhibitionId, setSelectedExhibitionId] = useState(
    savedExhibitions[0]?.id ?? ""
  );
  const [editingPhotoId, setEditingPhotoId] = useState("");
  const [textLanguage, setTextLanguage] = useState("en");
  const [status, setStatus] = useState("saved");

  useEffect(() => {
    if (status !== "unsaved" && status !== "saving") {
      setExhibitions(savedExhibitions);
    }

    setSelectedExhibitionId((currentId) =>
      savedExhibitions.some((exhibition) => exhibition.id === currentId)
        ? currentId
        : savedExhibitions[0]?.id ?? ""
    );
  }, [savedExhibitions, status]);

  useEffect(() => {
    if (exhibitionId && savedExhibitions.some((exhibition) => exhibition.id === exhibitionId)) {
      setSelectedExhibitionId(exhibitionId);
      setEditingPhotoId("");
    }
  }, [exhibitionId, savedExhibitions]);

  const selectedExhibition = exhibitions.find(
    (exhibition) => exhibition.id === selectedExhibitionId
  );
  const photos = selectedExhibition?.photos ?? [];

  const editingPhoto = useMemo(
    () => photos.find((photo) => photo.id === editingPhotoId) ?? null,
    [editingPhotoId, photos]
  );

  const editingPhotoIndex = photos.findIndex(
    (photo) => photo.id === editingPhotoId
  );

  useEffect(() => {
    if (!photos.some((photo) => photo.id === editingPhotoId)) {
      setEditingPhotoId("");
    }
  }, [editingPhotoId, photos]);

  function selectExhibition(id) {
    setSelectedExhibitionId(id);
    setEditingPhotoId("");
    setTextLanguage("en");
  }

  function openPhotoAt(index) {
    const photo = photos[index];
    if (!photo) return;

    setEditingPhotoId(photo.id);
    setTextLanguage("en");
  }

  function updatePhoto(changes) {
    if (!selectedExhibitionId || !editingPhotoId) return;

    setExhibitions((currentExhibitions) =>
      currentExhibitions.map((exhibition) => {
        if (exhibition.id !== selectedExhibitionId) return exhibition;

        return {
          ...exhibition,
          photos: (exhibition.photos ?? []).map((photo) =>
            photo.id === editingPhotoId ? { ...photo, ...changes } : photo
          ),
        };
      })
    );
    setStatus("unsaved");
  }

  function getLocalizedPhotoValue(photo, field) {
    return (
      photo.translations?.[textLanguage]?.[field] ??
      (textLanguage === "en" ? photo[field] ?? "" : "")
    );
  }

  function updateLocalizedPhoto(field, value) {
    if (!editingPhoto) return;

    updatePhoto({
      ...(textLanguage === "en" ? { [field]: value } : {}),
      translations: {
        ...editingPhoto.translations,
        [textLanguage]: {
          ...editingPhoto.translations?.[textLanguage],
          [field]: value,
        },
      },
    });
  }

  async function save() {
    try {
      setStatus("saving");

      const response = await fetch("/api/gallery-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exhibitions),
      });

      if (!response.ok) {
        throw new Error("Не удалось сохранить информацию о фотографиях.");
      }

      publishGalleryData(exhibitions);
      setStatus("saved");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  async function handlePhotoUpload(event) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length || !selectedExhibitionId) return;

    try {
      setStatus("saving");
      let nextExhibitions = exhibitions;

      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        const photoId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const image = await createWebpDataUrl(file);
        const response = await fetch("/api/gallery-photo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ exhibitionId: selectedExhibitionId, photoId, image }),
        });
        const result = await response.json();
        if (!response.ok || !result.saved) throw new Error(result.message ?? "Не удалось добавить фотографию.");
        nextExhibitions = nextExhibitions.map((exhibition) => exhibition.id === selectedExhibitionId
          ? { ...exhibition, photos: [...(exhibition.photos ?? []), { id: photoId, src: result.src, alt: "" }] }
          : exhibition);
      }

      setExhibitions(nextExhibitions);
      const response = await fetch("/api/gallery-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextExhibitions),
      });
      if (!response.ok) throw new Error("Не удалось сохранить фотографии.");
      publishGalleryData(nextExhibitions);
      setStatus("saved");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  async function handlePhotoReplace(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !editingPhoto || !selectedExhibitionId || !file.type.startsWith("image/")) return;

    try {
      setStatus("saving");
      const image = await createWebpDataUrl(file);
      const uploadResponse = await fetch("/api/gallery-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exhibitionId: selectedExhibitionId, photoId: editingPhoto.id, image }),
      });
      const uploadResult = await uploadResponse.json();
      if (!uploadResponse.ok || !uploadResult.saved) {
        throw new Error(uploadResult.message ?? "Не удалось заменить фотографию.");
      }

      const nextExhibitions = exhibitions.map((exhibition) => exhibition.id !== selectedExhibitionId
        ? exhibition
        : {
            ...exhibition,
            photos: (exhibition.photos ?? []).map((photo) =>
              photo.id === editingPhoto.id ? { ...photo, src: uploadResult.src } : photo
            ),
          });
      const saveResponse = await fetch("/api/gallery-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextExhibitions),
      });
      if (!saveResponse.ok) throw new Error("Не удалось сохранить замену фотографии.");
      setExhibitions(nextExhibitions);
      publishGalleryData(nextExhibitions);
      setStatus("saved");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  async function deletePhoto(photo) {
    if (!selectedExhibitionId || !window.confirm("Удалить эту фотографию из выставки?")) return;

    try {
      setStatus("saving");
      const nextExhibitions = exhibitions.map((exhibition) => exhibition.id !== selectedExhibitionId
        ? exhibition
        : { ...exhibition, photos: (exhibition.photos ?? []).filter((item) => item.id !== photo.id) });
      const response = await fetch("/api/gallery-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextExhibitions),
      });
      if (!response.ok) throw new Error("Не удалось удалить фотографию.");
      setExhibitions(nextExhibitions);
      publishGalleryData(nextExhibitions);
      setStatus("saved");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  return (
    <div className="photo-info-manager">
      {!embedded && <header className="photo-info-manager__header">
        <div>
          <h1>Информация о фотографиях</h1>
          <p>
            Выберите выставку, затем дважды щёлкните по фотографии, чтобы
            заполнить её данные.
          </p>
        </div>

        <div className="photo-info-manager__save">
          <span className={`photo-info-manager__status is-${status}`}>
            {status === "saved" && "● Сохранено"}
            {status === "unsaved" && "● Есть изменения"}
            {status === "saving" && "● Сохранение…"}
            {status === "error" && "● Не удалось сохранить"}
          </span>
          <button
            type="button"
            onClick={save}
            disabled={status === "saved" || status === "saving"}
          >
            Сохранить
          </button>
        </div>
      </header>}

      <div className="photo-info-manager__toolbar">
        {!embedded && <label>
          Выставка
          <select
            value={selectedExhibitionId}
            onChange={(event) => selectExhibition(event.target.value)}
          >
            {exhibitions.map((exhibition) => (
              <option key={exhibition.id} value={exhibition.id}>
                {exhibition.title}
              </option>
            ))}
          </select>
        </label>}

        <label className="photo-info-manager__upload">
          Добавить фотографию
          <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} />
        </label>

        {embedded && (
          <button
            type="button"
            className="photo-info-manager__embedded-save"
            onClick={save}
            disabled={status === "saved" || status === "saving"}
          >
            {status === "saving" ? "Сохранение…" : "Сохранить фотографии"}
          </button>
        )}

        <div className="photo-info-manager__legend" aria-label="Статус полей">
          <span><i className="is-complete" />Заполнено</span>
          <span><i className="is-empty" />Не заполнено</span>
          <small>Название · описание · год · место · SEO</small>
        </div>
      </div>

      {!photos.length ? (
        <div className="photo-info-manager__empty">
          В выбранной выставке пока нет фотографий.
        </div>
      ) : editingPhoto ? (
        <section className="photo-info-manager__editor">
          <div className="photo-info-manager__editor-heading">
            <button
              type="button"
              className="photo-info-manager__back"
              onClick={() => setEditingPhotoId("")}
            >
              ← Все фотографии
            </button>
            <div className="photo-info-manager__editor-navigation">
              <button
                type="button"
                onClick={() => openPhotoAt(editingPhotoIndex - 1)}
                disabled={editingPhotoIndex <= 0}
              >
                ← Предыдущая
              </button>
              <span>{editingPhotoIndex + 1} / {photos.length}</span>
              <button
                type="button"
                onClick={() => openPhotoAt(editingPhotoIndex + 1)}
                disabled={editingPhotoIndex >= photos.length - 1}
              >
                Следующая →
              </button>
            </div>
            <p>{getPhotoName(editingPhoto, editingPhotoIndex)}</p>
          </div>

          <div className="photo-info-manager__workspace">
            <figure className="photo-info-manager__preview">
              <img src={editingPhoto.src} alt="" />
              <label className="photo-info-manager__replace-photo">
                Заменить фотографию
                <input type="file" accept="image/*" onChange={handlePhotoReplace} />
              </label>
              <figcaption>Так снимок будет показан в выставке.</figcaption>
            </figure>

            <div className="photo-info-manager__fields">
              <label>
                Язык текста
                <select
                  value={textLanguage}
                  onChange={(event) => setTextLanguage(event.target.value)}
                >
                  {CONTENT_LANGUAGES.map(([code, name]) => (
                    <option key={code} value={code}>{name}</option>
                  ))}
                </select>
              </label>

              <label>
                Название фотографии
                <input
                  value={getLocalizedPhotoValue(editingPhoto, "title")}
                  onChange={(event) => updateLocalizedPhoto("title", event.target.value)}
                  placeholder="Например: Вечерний свет"
                />
              </label>

              <label>
                Краткое описание
                <textarea
                  rows="4"
                  value={getLocalizedPhotoValue(editingPhoto, "description")}
                  onChange={(event) =>
                    updateLocalizedPhoto("description", event.target.value)
                  }
                  placeholder="Несколько слов от автора о фотографии"
                />
              </label>

              <div className="photo-info-manager__details">
                <label>
                  Год
                  <input
                    value={editingPhoto.year ?? ""}
                    onChange={(event) => updatePhoto({ year: event.target.value })}
                    placeholder="2026"
                  />
                </label>

                <label>
                  Место съёмки
                  <input
                    value={editingPhoto.location ?? ""}
                    onChange={(event) =>
                      updatePhoto({ location: event.target.value })
                    }
                    placeholder="Брюссель, Бельгия"
                  />
                </label>
              </div>

              <label>
                Описание для поисковых систем
                <input
                  value={editingPhoto.alt ?? ""}
                  onChange={(event) => updatePhoto({ alt: event.target.value })}
                  placeholder="Коротко опишите, что изображено на фото"
                />
              </label>
            </div>
          </div>
        </section>
      ) : (
        <section className="photo-info-manager__overview">
          {photos.map((photo, index) => {
            const completed = getCompletedFields(photo);

            return (
              <article key={photo.id} className="photo-info-manager__card">
                <button
                  type="button"
                  className="photo-info-manager__card-open"
                  onDoubleClick={() => setEditingPhotoId(photo.id)}
                  title="Дважды щёлкните, чтобы открыть редактирование"
                >
                  <img src={photo.src} alt="" />
                  <span className="photo-info-manager__card-name">{getPhotoName(photo, index)}</span>
                  <span className="photo-info-manager__progress">
                    {PHOTO_FIELDS.map(([field, label]) => <i key={field} className={photo[field]?.trim() ? "is-complete" : "is-empty"} title={`${label}: ${photo[field]?.trim() ? "заполнено" : "не заполнено"}`} />)}
                    <b>{completed}/{PHOTO_FIELDS.length}</b>
                  </span>
                </button>
                <button type="button" className="photo-info-manager__delete-photo" onClick={() => deletePhoto(photo)} aria-label="Удалить фотографию" title="Удалить фотографию">×</button>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

async function createWebpDataUrl(file) {
  const image = await new Promise((resolve, reject) => {
    const source = new Image();
    const objectUrl = URL.createObjectURL(file);
    source.onload = () => { URL.revokeObjectURL(objectUrl); resolve(source); };
    source.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("Не удалось открыть фотографию.")); };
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
