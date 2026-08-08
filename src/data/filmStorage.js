import projectFilmEdits from "./film-edits.json";

export const FILM_EDITS_STORAGE_KEY = "gallery-film-data-v1";

export function loadFilmEdits({ includeBrowser = true } = {}) {
  try {
    if (!includeBrowser) {
      return projectFilmEdits;
    }

    const browserEdits =
      JSON.parse(localStorage.getItem(FILM_EDITS_STORAGE_KEY)) ?? {};

    return {
      ...projectFilmEdits,
      ...browserEdits,
    };
  } catch (error) {
    console.error("Не удалось загрузить изменения фильмов:", error);
    return {};
  }
}

export function applyFilmEdits(films, options) {
  const edits = loadFilmEdits(options);

  return films.map((film) => {
    const edit = edits[film.id];

    if (!edit) return film;

    return {
      ...film,
      ...edit,
      title: { ...film.title, ...edit.title },
      description: { ...film.description, ...edit.description },
    };
  });
}

export async function saveFilmEdits(edits) {
  localStorage.setItem(FILM_EDITS_STORAGE_KEY, JSON.stringify(edits));

  const response = await fetch("/api/film-edits", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(edits),
  });

  if (!response.ok) {
    throw new Error("Не удалось записать изменения фильмов в проект.");
  }

  window.dispatchEvent(new Event("gallery-film-data-updated"));
}
