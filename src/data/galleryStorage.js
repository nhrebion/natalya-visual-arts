import { useEffect, useState } from "react";

import gallery from "./gallery";

export const GALLERY_DATA_STORAGE_KEY = "gallery-exhibitions-data-v1";
export const GALLERY_DATA_UPDATED_EVENT = "gallery-exhibitions-updated";
const POSTER_TEXT_STORAGE_KEY = "gallery-poster-layout-v3";

function syncTitlesWithPosterText(exhibitions) {
  try {
    const posterData = JSON.parse(
      localStorage.getItem(POSTER_TEXT_STORAGE_KEY)
    );

    if (!posterData || typeof posterData !== "object") return exhibitions;

    return exhibitions.map((exhibition) => {
      const title = posterData[exhibition.id]?.objects
        ?.find((object) => object.id === "title")
        ?.content?.text?.trim();

      return title ? { ...exhibition, title } : exhibition;
    });
  } catch (error) {
    console.error("Не удалось синхронизировать названия выставок:", error);
    return exhibitions;
  }
}

export function loadGalleryData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(GALLERY_DATA_STORAGE_KEY)
    );

    return syncTitlesWithPosterText(Array.isArray(saved) ? saved : gallery);
  } catch (error) {
    console.error("Не удалось загрузить данные выставок:", error);
    return syncTitlesWithPosterText(gallery);
  }
}

export function publishGalleryData(exhibitions) {
  localStorage.setItem(
    GALLERY_DATA_STORAGE_KEY,
    JSON.stringify(exhibitions)
  );

  window.dispatchEvent(
    new CustomEvent(GALLERY_DATA_UPDATED_EVENT, {
      detail: exhibitions,
    })
  );
}

export function useGalleryData() {
  const [exhibitions, setExhibitions] = useState(loadGalleryData);

  useEffect(() => {
    function refresh(event) {
      setExhibitions(event.detail ?? loadGalleryData());
    }

    window.addEventListener(GALLERY_DATA_UPDATED_EVENT, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(GALLERY_DATA_UPDATED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return exhibitions;
}
