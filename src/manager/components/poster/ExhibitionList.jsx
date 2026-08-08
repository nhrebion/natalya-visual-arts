import { getPosterObject } from "./posterEditorData";

export default function ExhibitionList({
  exhibitions,
  posterData,
  selectedId,
  onSelect,
}) {
  return (
    <aside className="poster-editor__list">
      <h1>Редактирование афиш</h1>

      <div className="poster-editor__exhibitions">
        {exhibitions.map((exhibition) => {
          const poster = posterData[exhibition.id];
          const title =
            getPosterObject(poster, "title")?.content.text ??
            exhibition.title;

          return (
            <button
              key={exhibition.id}
              type="button"
              className={`poster-editor__exhibition ${
                selectedId === exhibition.id
                  ? "poster-editor__exhibition--active"
                  : ""
              }`}
              onClick={() => onSelect(exhibition.id)}
            >
              <img
                src={exhibition.cover}
                alt=""
                className="poster-editor__thumbnail"
              />

              <span>
                <strong>{title}</strong>
                <small>{exhibition.year}</small>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
