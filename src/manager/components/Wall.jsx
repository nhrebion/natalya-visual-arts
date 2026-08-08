import gallery from "../../data/gallery";

export default function Wall() {
  const exhibitions = gallery.filter((exhibition) => !exhibition.hidden);

  const wallHeight =
    exhibitions.length > 0
      ? Math.max(
          ...exhibitions.map(
            (exhibition) =>
              exhibition.poster.y + exhibition.poster.height + 8
          )
        )
      : 100;

  return (
    <div
      className="wall"
      style={{
        aspectRatio: `100 / ${wallHeight}`,
      }}
    >
      {exhibitions.map((exhibition) => {
        const { x, y, width, height, rotation, zIndex } =
          exhibition.poster;

        return (
          <img
            key={exhibition.id}
            src={exhibition.cover}
            alt={exhibition.title}
            className="wall-poster"
           style={{
  left: `${x}%`,
  top: `${(y / wallHeight) * 100}%`,
  width: `${width}%`,
  transform: `rotate(${rotation}deg)`,
  zIndex,
}}
          />
        );
      })}
    </div>
  );
}