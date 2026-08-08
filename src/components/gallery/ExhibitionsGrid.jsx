import { Link } from "react-router-dom";
import gallery from "../../data/gallery";
import "../../styles/featured-series.css";

export default function ExhibitionsGrid() {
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
    <main className="exhibitions">
      <h1 className="exhibitions__title">Photo Exhibitions</h1>

      <div
        className="exhibitions__wall"
        style={{
          aspectRatio: `100 / ${wallHeight}`,
        }}
      >
        {exhibitions.map((exhibition) => {
          const { x, y, width, height, rotation, zIndex } =
            exhibition.poster;

          return (
            <Link
              key={exhibition.id}
              to={`/gallery/${exhibition.id}`}
              className="exhibition-poster"
              style={{
                left: `${x}%`,
                top: `${(y / wallHeight) * 100}%`,
                width: `${width}%`,
                aspectRatio: `${width} / ${height}`,
                transform: `rotate(${rotation}deg)`,
                zIndex,
              }}
            >
              <img
                src={exhibition.cover}
                alt={exhibition.title}
                className="exhibition-poster__image"
              />

              <div className="exhibition-poster__info">
                <h2>{exhibition.title}</h2>
                <span>{exhibition.year}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}