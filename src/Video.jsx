import { Link } from "react-router-dom";
import ShareButton from "../components/layout/ShareButton";
import "../styles/video.css";

const filmSections = [
  {
    id: "beyond",
    title: "BEYOND",
    description:
      "The poetry of the world, its harmony, diversity and inspiration.",
    cover: "https://i.ytimg.com/vi/VBHIly3X08U/hqdefault.jpg",
    className: "films-page__card--beyond",
  },
  {
    id: "art",
    title: "ART",
    description:
      "Reflections, creative experiments and an author's reinterpretation of the world.",
    cover: "https://i.ytimg.com/vi/gKNPDW3PuTA/hqdefault.jpg",
    className: "films-page__card--art",
  },
  {
    id: "in-focus",
    title: "IN FOCUS",
    description:
      "Moments of joy, discovery, impressions and stories lived by you.",
    cover: "https://i.ytimg.com/vi/bLozM59pfbE/hqdefault.jpg",
    className: "films-page__card--in-focus",
  },
];

export default function Video() {
  return (
    <main className="films-page">
      <header className="films-page__header">
        <h1 className="films-page__title">Films</h1>
        <ShareButton className="films-page__share" title="Natalya Hrebionka — Films" />
      </header>

      <section
        className="films-page__wall"
        aria-label="Film collections"
      >
        {filmSections.map((section) => (
          <Link
            key={section.id}
            to={`/video/${section.id}`}
            className={`films-page__card ${section.className}`}
            aria-label={`Open ${section.title}`}
          >
            <img
              className="films-page__image"
              src={section.cover}
              alt=""
            />

            <div className="films-page__shade" />

            <div className="films-page__content">
              <h2 className="films-page__card-title">
                {section.title}
              </h2>

              <p className="films-page__description">
                {section.description}
              </p>
            </div>
          </Link>
        ))}
      </section>
    </main>
  );
}
