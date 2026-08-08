export function createPhotoPoster(index) {
  const column = index % 3;
  const row = Math.floor(index / 3);

  return {
    x: 5 + column * 32.5,
    y: 5 + row * 42,
    width: 25,
    height: 36,
    rotation: 0,
    zIndex: index + 1,
  };
}

export function createPhotoWallItems(photos = [], language = "en") {
  return photos.map((photo, index) => ({
    ...photo,
    title:
      photo.translations?.[language]?.title?.trim() ||
      photo.title?.trim() ||
      photo.alt?.trim() ||
      `Photo ${index + 1}`,
    displayTitle:
      photo.translations?.[language]?.title?.trim() ||
      photo.title?.trim() ||
      photo.alt?.trim() ||
      "",
    description:
      photo.translations?.[language]?.description?.trim() ||
      photo.description?.trim() ||
      "",
    year: photo.year?.trim() || "",
    location: photo.location?.trim() || "",
    cover: photo.src,
    poster: {
      ...createPhotoPoster(index),
      ...photo.poster,
    },
  }));
}
