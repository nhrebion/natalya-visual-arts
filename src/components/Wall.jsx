import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const WALL_STORAGE_KEY = "gallery-wall-layout-v1";
const TEXT_STORAGE_KEY = "gallery-poster-layout-v3";

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function loadStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch (error) {
    console.error(`Не удалось загрузить ${key}:`, error);
    return {};
  }
}

function createLayout(items) {
  const savedLayout = loadStorage(WALL_STORAGE_KEY);

  return Object.fromEntries(
    items.map((item) => [
      item.id,
      {
        ...item.poster,
        ...savedLayout[item.id],
      },
    ])
  );
}

function getDefaultTextObjects(item) {
  return [
    {
      id: "title",
      visible: true,

      content: {
        text: item.title,
      },

      layout: {
        x: 50,
        y: 20,
        rotation: 0,
      },

      typography: {
        font: "KoHo",
        size: 42,
        weight: 600,
        italic: false,
        uppercase: true,
        color: "#f3f3f3",
        letterSpacing: 0.12,
        lineHeight: 1.1,
        align: "center",
      },

      effects: {
        shadow: false,
        opacity: 1,
      },
    },

    {
      id: "author",
      visible: true,

      content: {
        text: item.author ?? "Natalya Hrebionka",
      },

      layout: {
        x: 50,
        y: 84,
        rotation: 0,
      },

      typography: {
        font: "KoHo",
        size: 20,
        weight: 300,
        italic: false,
        uppercase: false,
        color: "#f3f3f3",
        letterSpacing: 0.04,
        lineHeight: 1.1,
        align: "center",
      },

      effects: {
        shadow: false,
        opacity: 1,
      },
    },
  ];
}

function createPosterTexts(items) {
  const savedTexts = loadStorage(TEXT_STORAGE_KEY);

  return Object.fromEntries(
    items.map((item) => [
      item.id,
      savedTexts[item.id]?.objects ??
        getDefaultTextObjects(item),
    ])
  );
}

export default function Wall({
  items,
  editable = false,
  onItemClick = null,
}) {
  const interactionRef = useRef(null);

  const visibleItems = useMemo(
    () => items.filter((item) => !item.hidden),
    [items]
  );

  const [layout, setLayout] = useState(() =>
    createLayout(visibleItems)
  );

  const [posterTexts, setPosterTexts] = useState(() =>
    createPosterTexts(visibleItems)
  );

  const [imageRatios, setImageRatios] = useState({});
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    function reloadPosterTexts() {
      setPosterTexts(createPosterTexts(visibleItems));
    }

    window.addEventListener(
      "gallery-poster-text-updated",
      reloadPosterTexts
    );

    window.addEventListener(
      "storage",
      reloadPosterTexts
    );

    return () => {
      window.removeEventListener(
        "gallery-poster-text-updated",
        reloadPosterTexts
      );

      window.removeEventListener(
        "storage",
        reloadPosterTexts
      );
    };
  }, [visibleItems]);

  useEffect(() => {
    setLayout((currentLayout) => {
      const nextLayout = { ...currentLayout };

      visibleItems.forEach((item) => {
        if (!nextLayout[item.id]) {
          nextLayout[item.id] = {
            ...item.poster,
          };
        }
      });

      return nextLayout;
    });
  }, [visibleItems]);

  function getPosterHeight(item) {
    const posterLayout =
      layout[item.id] ?? item.poster;

    const ratio = imageRatios[item.id];

    if (ratio && ratio > 0) {
      return posterLayout.width / ratio;
    }

    return posterLayout.height;
  }

  const wallHeight =
    visibleItems.length > 0
      ? Math.max(
          ...visibleItems.map((item) => {
            const posterLayout =
              layout[item.id] ?? item.poster;

            return (
              posterLayout.y +
              getPosterHeight(item) +
              8
            );
          })
        )
      : 100;

  function saveLayout(nextLayout) {
    try {
      localStorage.setItem(
        WALL_STORAGE_KEY,
        JSON.stringify(nextLayout)
      );
    } catch (error) {
      console.error(
        "Не удалось сохранить расположение афиш:",
        error
      );
    }
  }

  function updatePoster(id, changes) {
    setLayout((currentLayout) => ({
      ...currentLayout,

      [id]: {
        ...currentLayout[id],
        ...changes,
      },
    }));
  }

  function finishInteraction() {
    setLayout((currentLayout) => {
      saveLayout(currentLayout);
      return currentLayout;
    });

    interactionRef.current = null;

    document.body.classList.remove(
      "wall-is-dragging"
    );

    window.removeEventListener(
      "pointermove",
      handlePointerMove
    );

    window.removeEventListener(
      "pointerup",
      finishInteraction
    );
  }

  function handlePointerMove(event) {
    const interaction = interactionRef.current;

    if (!interaction) {
      return;
    }

    const {
      type,
      id,
      wallRect,
      startClientX,
      startClientY,
      startX,
      startY,
      startWidth,
    } = interaction;

    const deltaX =
      ((event.clientX - startClientX) /
        wallRect.width) *
      100;

    const deltaY =
      ((event.clientY - startClientY) /
        wallRect.height) *
      wallHeight;

    if (type === "move") {
      updatePoster(id, {
        x: clamp(startX + deltaX, 0, 96),
        y: clamp(
          startY + deltaY,
          0,
          wallHeight - 4
        ),
      });
    }

    if (type === "resize") {
      updatePoster(id, {
        width: clamp(
          startWidth + deltaX,
          8,
          70
        ),
      });
    }
  }

  function beginInteraction(event, item, type) {
    if (!editable) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const wallElement =
      event.currentTarget.closest(".wall");

    if (!wallElement) {
      return;
    }

    const posterLayout =
      layout[item.id] ?? item.poster;

    setSelectedId(item.id);

    interactionRef.current = {
      type,
      id: item.id,
      wallRect: wallElement.getBoundingClientRect(),
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: posterLayout.x,
      startY: posterLayout.y,
      startWidth: posterLayout.width,
    };

    document.body.classList.add(
      "wall-is-dragging"
    );

    window.addEventListener(
      "pointermove",
      handlePointerMove
    );

    window.addEventListener(
      "pointerup",
      finishInteraction
    );
  }

  function handleImageLoad(item, event) {
    const image = event.currentTarget;

    if (
      !image.naturalWidth ||
      !image.naturalHeight
    ) {
      return;
    }

    const ratio =
      image.naturalWidth /
      image.naturalHeight;

    setImageRatios((currentRatios) => ({
      ...currentRatios,
      [item.id]: ratio,
    }));
  }

  function handlePosterClick(item) {
    if (editable) {
      setSelectedId(item.id);
      return;
    }

    onItemClick?.(item);
  }

  return (
    <div
      className={`wall ${
        editable ? "wall--editable" : ""
      }`}
      style={{
        aspectRatio: `100 / ${wallHeight}`,
      }}
      onPointerDown={(event) => {
        if (
          editable &&
          event.target === event.currentTarget
        ) {
          setSelectedId(null);
        }
      }}
    >
      {visibleItems.map((item) => {
        const posterLayout =
          layout[item.id] ?? item.poster;

        const objects =
          posterTexts[item.id] ??
          getDefaultTextObjects(item);

        const selected =
          selectedId === item.id;

        return (
          <button
            key={item.id}
            type="button"
            className={`wall-poster ${
              selected
                ? "wall-poster--selected"
                : ""
            }`}
            style={{
              left: `${posterLayout.x}%`,
              top: `${
                (posterLayout.y / wallHeight) * 100
              }%`,
              width: `${posterLayout.width}%`,
              transform: `rotate(${posterLayout.rotation}deg)`,
              zIndex: posterLayout.zIndex,
            }}
            onClick={() =>
              handlePosterClick(item)
            }
            onPointerDown={(event) =>
              beginInteraction(
                event,
                item,
                "move"
              )
            }
            aria-label={item.title}
          >
            <img
              src={item.cover}
              alt={item.title}
              draggable="false"
              onLoad={(event) =>
                handleImageLoad(item, event)
              }
            />

            <span
              className="wall-poster__texts"
              aria-hidden="true"
            >
              {objects
                .filter(
                  (object) =>
                    object.visible !== false
                )
                .map((object) => {
                  const typography =
                    object.typography ?? {};

                  const effects =
                    object.effects ?? {};

                  const objectLayout =
                    object.layout ?? {};

                  const rawText =
                    object.content?.text ?? "";

                  const text =
                    typography.uppercase
                      ? rawText.toUpperCase()
                      : rawText;

                  return (
                    <span
                      key={object.id}
                      className="wall-poster__text"
                      style={{
                        left: `${
                          objectLayout.x ?? 50
                        }%`,

                        top: `${
                          objectLayout.y ?? 50
                        }%`,

                        transform: `translate(-50%, -50%) rotate(${
                          objectLayout.rotation ?? 0
                        }deg)`,

                        fontFamily: `"${typography.font ?? "KoHo"}", sans-serif`,

                        fontSize: `${
                          typography.size ?? 20
                        }px`,

                        fontWeight:
                          typography.weight ?? 400,

                        fontStyle:
                          typography.italic
                            ? "italic"
                            : "normal",

                        color:
                          typography.color ??
                          "#f3f3f3",

                        letterSpacing: `${
                          typography.letterSpacing ?? 0
                        }em`,

                        lineHeight:
                          typography.lineHeight ??
                          1.1,

                        textAlign:
                          typography.align ??
                          "center",

                        opacity:
                          effects.opacity ?? 1,

                        textShadow:
                          effects.shadow
                            ? "0 3px 12px rgba(0, 0, 0, 0.75)"
                            : "none",
                      }}
                    >
                      {text}
                    </span>
                  );
                })}
            </span>

            {editable && selected && (
              <span
                className="wall-poster__resize"
                onPointerDown={(event) =>
                  beginInteraction(
                    event,
                    item,
                    "resize"
                  )
                }
                aria-label="Изменить размер афиши"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}