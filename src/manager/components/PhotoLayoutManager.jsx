import { useEffect, useMemo, useState } from "react";

import Wall from "../../components/gallery/Wall";
import {
  publishGalleryData,
  useGalleryData,
} from "../../data/galleryStorage";
import {
  createPhotoPoster,
  createPhotoWallItems,
} from "../../data/photoWall";

export default function PhotoLayoutManager({ onOpenDistribution }) {
  const savedExhibitions = useGalleryData();
  const [exhibitions, setExhibitions] = useState(savedExhibitions);
  const [selectedId, setSelectedId] = useState(
    savedExhibitions[0]?.id ?? ""
  );
  const [status, setStatus] = useState("saved");

  useEffect(() => {
    if (status === "saved") {
      setExhibitions(savedExhibitions);
    }

    setSelectedId((currentId) =>
      savedExhibitions.some((exhibition) => exhibition.id === currentId)
        ? currentId
        : savedExhibitions[0]?.id ?? ""
    );
  }, [savedExhibitions, status]);

  const selectedExhibition = exhibitions.find(
    (exhibition) => exhibition.id === selectedId
  );

  const photoItems = useMemo(
    () => createPhotoWallItems(selectedExhibition?.photos ?? []),
    [selectedExhibition]
  );

  function updatePhotoLayout(layout) {
    if (!selectedId) return;

    setExhibitions((currentExhibitions) =>
      currentExhibitions.map((exhibition) => {
        if (exhibition.id !== selectedId) return exhibition;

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
      })
    );
    setStatus("unsaved");
  }

  async function saveLayout() {
    try {
      setStatus("saving");
      const response = await fetch("/api/gallery-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exhibitions),
      });

      if (!response.ok) {
        throw new Error("Не удалось сохранить расположение фотографий.");
      }

      publishGalleryData(exhibitions);
      setStatus("saved");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  return (
    <div className="photo-layout-manager">
      <header className="photo-layout-manager__header">
        <div>
          <h1>Расположение фотографий</h1>
          <p>
            Выберите выставку и расположите её фотографии так, как они будут показаны посетителю.
          </p>
        </div>

        <div className="photo-layout-manager__save">
          <span className={`photo-layout-manager__status is-${status}`}>
            {status === "saved" && "● Сохранено"}
            {status === "unsaved" && "● Есть изменения"}
            {status === "saving" && "● Сохранение…"}
            {status === "error" && "● Не удалось сохранить"}
          </span>
          <button
            type="button"
            onClick={saveLayout}
            disabled={status === "saved" || status === "saving"}
          >
            Сохранить
          </button>
        </div>
      </header>

      <div className="photo-layout-manager__toolbar">
        <label>
          Выставка
          <select
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {exhibitions.map((exhibition) => (
              <option key={exhibition.id} value={exhibition.id}>
                {exhibition.title}
              </option>
            ))}
          </select>
        </label>

        <button type="button" onClick={onOpenDistribution}>
          Добавить или распределить фотографии
        </button>
      </div>

      {!selectedExhibition?.photos?.length ? (
        <div className="photo-layout-manager__empty">
          <p>В этой выставке пока нет фотографий.</p>
          <button type="button" onClick={onOpenDistribution}>
            Добавить фотографии
          </button>
        </div>
      ) : (
        <div className="photo-layout-manager__workspace">
          <section className="photo-layout-manager__wall">
            <Wall
              key={selectedExhibition.id}
              items={photoItems}
              editable
              showText={false}
              storageKey={`gallery-exhibition-${selectedExhibition.id}-photo-layout-v1`}
              labelControlsTargetId="photo-layout-manager-label-controls"
              useStoredLayout={false}
              onLayoutChange={updatePhotoLayout}
            />
          </section>

          <aside className="photo-layout-manager__properties">
            <h2>Свойства</h2>
            <p>
              Можно выделить несколько фотографий рамкой и переместить их вместе.
            </p>
            <div id="photo-layout-manager-label-controls" />
          </aside>
        </div>
      )}
    </div>
  );
}
