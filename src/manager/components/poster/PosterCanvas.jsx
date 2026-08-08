import { useEffect, useState } from "react";

import PosterObject from "./PosterObject";
import { getPosterObject } from "./posterEditorData";

const WALL_LAYOUT_STORAGE_KEY = "gallery-wall-layout-v1";

function getCurrentPosterLayout(exhibition) {
  try {
    const savedLayout = JSON.parse(
      localStorage.getItem(WALL_LAYOUT_STORAGE_KEY) ?? "{}"
    );

    return {
      ...exhibition.poster,
      ...(savedLayout[exhibition.id] ?? {}),
    };
  } catch {
    return exhibition.poster ?? {};
  }
}

export default function PosterCanvas({
  posterRef,
  exhibition,
  poster,
  selectedObjectId,
  language,
  onSelectObject,
  onPointerDownObject,
}) {
  const titleObject = getPosterObject(poster, "title");
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  const currentPosterLayout = getCurrentPosterLayout(exhibition);
  const posterWidth =
    ((viewportWidth - 80) * (currentPosterLayout.width ?? 30)) / 100;

  useEffect(() => {
    function updatePreviewWidth() {
      setViewportWidth(window.innerWidth);
    }

    window.addEventListener("resize", updatePreviewWidth);
    return () => window.removeEventListener("resize", updatePreviewWidth);
  }, []);

  return (
    <section
      className="poster-editor__canvas"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          onSelectObject(null);
        }
      }}
    >
      <div
        ref={posterRef}
        className="poster-editor__poster"
        style={{ width: `${posterWidth}px` }}
      >
        <img
          src={exhibition.cover}
          alt={titleObject?.content.text ?? exhibition.title}
          draggable="false"
        />

        {poster.objects
          .filter((object) => object.visible)
          .map((object) => (
            <PosterObject
              key={object.id}
              object={object}
              language={language}
              selected={selectedObjectId === object.id}
              onPointerDown={onPointerDownObject}
            />
          ))}
      </div>
    </section>
  );
}
