import { useMemo, useRef, useState } from "react";
import {
  loadGalleryData,
  publishGalleryData,
} from "../../data/galleryStorage";
import ExhibitionList from "./poster/ExhibitionList";
import PosterCanvas from "./poster/PosterCanvas";
import PosterProperties from "./poster/PosterProperties";
import {
  createInitialPosterData,
  getPosterObject,
  STORAGE_KEY,
} from "./poster/posterEditorData";

export default function PosterEditor({ initialSelectedId = null }) {
  const posterRef = useRef(null);
  const dragRef = useRef(null);

  const initialExhibitions = useMemo(
    () => loadGalleryData().filter((exhibition) => !exhibition.hidden),
    []
  );
  const [exhibitions, setExhibitions] = useState(initialExhibitions);

  const [selectedId, setSelectedId] = useState(
    initialSelectedId ?? initialExhibitions[0]?.id ?? null
  );
  const [selectedObjectId, setSelectedObjectId] = useState(null);
  const [textLanguage, setTextLanguage] = useState("en");
  const [posterData, setPosterData] = useState(() =>
    createInitialPosterData(initialExhibitions)
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState("saved");

  const selectedExhibition = exhibitions.find(
    (exhibition) => exhibition.id === selectedId
  );

  const selectedPoster = selectedId ? posterData[selectedId] : null;

  const selectedObject = getPosterObject(
    selectedPoster,
    selectedObjectId
  );

  function markUnsaved() {
    setHasUnsavedChanges(true);
    setSaveStatus("unsaved");
  }

  function handleSelectExhibition(id) {
    setSelectedId(id);
    setSelectedObjectId(null);
    dragRef.current = null;
  }

  function updateObjectGroup(objectId, groupName, changes) {
    if (!selectedId) return;

    setPosterData((currentData) => {
      const currentPoster = currentData[selectedId];

      return {
        ...currentData,
        [selectedId]: {
          ...currentPoster,
          objects: currentPoster.objects.map((object) =>
            object.id === objectId
              ? {
                  ...object,
                  [groupName]: {
                    ...object[groupName],
                    ...changes,
                  },
                }
              : object
          ),
        },
      };
    });

    if (
      objectId === "title" &&
      groupName === "content" &&
      typeof changes.text === "string"
    ) {
      setExhibitions((currentExhibitions) =>
        currentExhibitions.map((exhibition) =>
          exhibition.id === selectedId
            ? { ...exhibition, title: changes.text }
            : exhibition
        )
      );
    }

    markUnsaved();
  }

  function updateLocalizedObjectText(objectId, text) {
    if (!selectedId) return;

    setPosterData((currentData) => {
      const currentPoster = currentData[selectedId];

      return {
        ...currentData,
        [selectedId]: {
          ...currentPoster,
          objects: currentPoster.objects.map((object) =>
            object.id === objectId
              ? {
                  ...object,
                  content: {
                    ...object.content,
                    ...(textLanguage === "en" ? { text } : {}),
                    translations: {
                      ...object.content.translations,
                      [textLanguage]: text,
                    },
                  },
                }
              : object
          ),
        },
      };
    });

    if (objectId === "title" && textLanguage === "en") {
      setExhibitions((currentExhibitions) =>
        currentExhibitions.map((exhibition) =>
          exhibition.id === selectedId ? { ...exhibition, title: text } : exhibition
        )
      );
    }

    markUnsaved();
  }

  function handlePointerDown(event, objectId) {
    event.preventDefault();
    event.stopPropagation();

    const posterElement = posterRef.current;
    const object = getPosterObject(selectedPoster, objectId);

    if (!posterElement || !object || object.locked) return;

    setSelectedObjectId(objectId);

    dragRef.current = {
      objectId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: object.layout.x,
      startY: object.layout.y,
    };

    document.body.classList.add("poster-is-dragging");

    function handlePointerMove(moveEvent) {
      const drag = dragRef.current;
      const poster = posterRef.current;

      if (!drag || !poster) return;

      const rect = poster.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const deltaX =
        ((moveEvent.clientX - drag.startClientX) / rect.width) * 100;
      const deltaY =
        ((moveEvent.clientY - drag.startClientY) / rect.height) * 100;

      const clamp = (value, min, max) =>
        Math.min(max, Math.max(min, value));

      updateObjectGroup(drag.objectId, "layout", {
        x: clamp(drag.startX + deltaX, 3, 97),
        y: clamp(drag.startY + deltaY, 3, 97),
      });
    }

    function handlePointerUp() {
      dragRef.current = null;
      document.body.classList.remove("poster-is-dragging");
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  }

  async function handleSave() {
    try {
      setSaveStatus("saving");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posterData));

      const completeExhibitions = loadGalleryData().map((exhibition) =>
        (() => {
          const titleObject = getPosterObject(posterData[exhibition.id], "title");
          const translations = titleObject?.content?.translations ?? {};
          const title = translations.en?.trim() || titleObject?.content?.text?.trim() || exhibition.title;

          return {
            ...exhibition,
            title,
            translations: { ...exhibition.translations, ...translations, en: title },
          };
        })()
      );
      const response = await fetch("/api/gallery-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(completeExhibitions),
      });

      if (!response.ok) {
        throw new Error("Не удалось сохранить название выставки.");
      }

      publishGalleryData(completeExhibitions);
      setHasUnsavedChanges(false);
      setSaveStatus("saved");
    } catch (error) {
      console.error("Не удалось сохранить афиши:", error);
      setSaveStatus("error");
    }
  }

  async function handleReplaceCover(file) {
    if (!file || !selectedExhibition) return;

    if (!file.type.startsWith("image/")) {
      setSaveStatus("error");
      return;
    }

    try {
      setSaveStatus("saving");

      const image = await loadImage(file);
      const scale = Math.min(
        1,
        2000 / Math.max(image.naturalWidth, image.naturalHeight)
      );
      const canvas = document.createElement("canvas");

      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);

      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const webpBlob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.85)
      );

      if (!webpBlob) {
        throw new Error("Не удалось подготовить WebP-копию.");
      }

      const imageData = await readAsDataUrl(webpBlob);
      const response = await fetch("/api/gallery-poster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exhibitionId: selectedExhibition.id,
          image: imageData,
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.saved) {
        throw new Error(result.message ?? "Не удалось сохранить афишу.");
      }

      const nextExhibitions = exhibitions.map((exhibition) =>
        exhibition.id === selectedExhibition.id
          ? { ...exhibition, cover: result.cover }
          : exhibition
      );
      const completeExhibitions = loadGalleryData().map((exhibition) =>
        exhibition.id === selectedExhibition.id
          ? { ...exhibition, cover: result.cover }
          : exhibition
      );

      setExhibitions(nextExhibitions);
      publishGalleryData(completeExhibitions);
      setSaveStatus("saved");
    } catch (error) {
      console.error("Не удалось заменить афишу:", error);
      setSaveStatus("error");
    }
  }

  if (!selectedExhibition || !selectedPoster) {
    return (
      <div className="poster-editor__empty">
        Нет доступных выставок.
      </div>
    );
  }

  return (
    <div className="poster-editor">
      <ExhibitionList
        exhibitions={exhibitions}
        posterData={posterData}
        selectedId={selectedId}
        onSelect={handleSelectExhibition}
      />

      <PosterCanvas
        posterRef={posterRef}
        exhibition={selectedExhibition}
        poster={selectedPoster}
        selectedObjectId={selectedObjectId}
        language={textLanguage}
        onSelectObject={setSelectedObjectId}
        onPointerDownObject={handlePointerDown}
      />

      <PosterProperties
        poster={selectedPoster}
        selectedObject={selectedObject}
        selectedObjectId={selectedObjectId}
        textLanguage={textLanguage}
        onTextLanguageChange={setTextLanguage}
        onUpdateLocalizedText={updateLocalizedObjectText}
        onSelectObject={setSelectedObjectId}
        onUpdateObjectGroup={updateObjectGroup}
        onSave={handleSave}
        exhibition={selectedExhibition}
        onReplaceCover={handleReplaceCover}
        hasUnsavedChanges={hasUnsavedChanges}
        saveStatus={saveStatus}
      />
    </div>
  );
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const imageUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(imageUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      reject(new Error("Не удалось открыть изображение."));
    };
    image.src = imageUrl;
  });
}

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Не удалось подготовить файл."));
    reader.readAsDataURL(blob);
  });
}
