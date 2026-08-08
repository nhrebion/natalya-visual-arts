export const STORAGE_KEY = "gallery-poster-layout-v3";

function createTextObject({
  id,
  label,
  text,
  x,
  y,
  size,
  weight,
  uppercase,
  letterSpacing,
}) {
  return {
    id,
    label,
    type: "text",
    visible: true,
    locked: false,
    content: { text },
    layout: {
      x,
      y,
      rotation: 0,
    },
    typography: {
      font: "KoHo",
      size,
      weight,
      italic: false,
      uppercase,
      color: "#f3f3f3",
      letterSpacing,
      lineHeight: 1.1,
      align: "center",
    },
    effects: {
      shadow: false,
      opacity: 1,
    },
  };
}

function createDefaultPoster(exhibition) {
  return {
    objects: [
      createTextObject({
        id: "title",
        label: "Название",
        text: exhibition.title,
        x: 50,
        y: 20,
        size: 42,
        weight: 600,
        uppercase: true,
        letterSpacing: 0.12,
      }),
      createTextObject({
        id: "author",
        label: "Автор",
        text: exhibition.author ?? "Natalya Hrebionka",
        x: 50,
        y: 84,
        size: 20,
        weight: 300,
        uppercase: false,
        letterSpacing: 0.04,
      }),
    ],
  };
}

function mergeSavedObject(defaultObject, savedObject) {
  if (!savedObject) return defaultObject;

  return {
    ...defaultObject,
    ...savedObject,
    content: {
      ...defaultObject.content,
      ...savedObject.content,
    },
    layout: {
      ...defaultObject.layout,
      ...savedObject.layout,
    },
    typography: {
      ...defaultObject.typography,
      ...savedObject.typography,
    },
    effects: {
      ...defaultObject.effects,
      ...savedObject.effects,
    },
  };
}

export function createInitialPosterData(exhibitions) {
  const defaults = Object.fromEntries(
    exhibitions.map((exhibition) => [
      exhibition.id,
      createDefaultPoster(exhibition),
    ])
  );

  try {
    const savedValue = localStorage.getItem(STORAGE_KEY);
    if (!savedValue) return defaults;

    const savedData = JSON.parse(savedValue);

    return Object.fromEntries(
      exhibitions.map((exhibition) => {
        const defaultPoster = defaults[exhibition.id];
        const savedPoster = savedData[exhibition.id];

        if (!savedPoster?.objects) {
          return [exhibition.id, defaultPoster];
        }

        const mergedObjects = defaultPoster.objects.map(
          (defaultObject) => {
            const savedObject = savedPoster.objects.find(
              (object) => object.id === defaultObject.id
            );

            return mergeSavedObject(defaultObject, savedObject);
          }
        );

        return [
          exhibition.id,
          {
            ...defaultPoster,
            ...savedPoster,
            objects: mergedObjects,
          },
        ];
      })
    );
  } catch (error) {
    console.error("Не удалось загрузить настройки афиш:", error);
    return defaults;
  }
}

export function getPosterObject(poster, objectId) {
  return poster?.objects.find((object) => object.id === objectId);
}
