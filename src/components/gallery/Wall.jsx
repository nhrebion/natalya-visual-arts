import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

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

function createLabelsStorageKey(storageKey) {
  return `${storageKey}-wall-labels-v1`;
}

function loadLabels(storageKey) {
  const labels = loadStorage(storageKey);

  return Array.isArray(labels) ? labels : [];
}

function createLabel() {
  return {
    id: `label-${Date.now()}`,
    text: "Новая подпись",
    x: 50,
    y: 12,
    size: 24,
    color: "#f2f2f2",
    shadow: true,
    align: "center",
    width: 30,
  };
}

function getItemOrder(items, layout) {
  return [...items].sort((firstItem, secondItem) => {
    const firstLayout = layout[firstItem.id] ?? firstItem.poster;
    const secondLayout = layout[secondItem.id] ?? secondItem.poster;

    return (firstLayout.zIndex ?? 0) - (secondLayout.zIndex ?? 0);
  });
}

function normalizeLayerOrder(layout, orderedIds) {
  return orderedIds.reduce(
    (nextLayout, id, index) => ({
      ...nextLayout,
      [id]: {
        ...nextLayout[id],
        zIndex: index + 1,
      },
    }),
    { ...layout }
  );
}

function createLayout(
  items,
  storageKey = WALL_STORAGE_KEY,
  useStoredLayout = true
) {
  const savedLayout = useStoredLayout ? loadStorage(storageKey) : {};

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
        text: item.localizedTitle ?? item.title,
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
      savedTexts[item.id]?.objects ?? getDefaultTextObjects(item),
    ])
  );
}

export default function Wall({
  items,
  editable = false,
  onItemClick = null,
  onItemDoubleClick = null,
  onSelectItem = null,
  onSelectLabel = null,
  onLayoutChange = null,
  showText = true,
  showItemInfo = false,
  showCaption = false,
  showVideoPreview = false,
  showLabels = true,
  storageKey = WALL_STORAGE_KEY,
  labelsStorageKey = createLabelsStorageKey(storageKey),
  labelControlsTargetId = null,
  useStoredLayout = true,
}) {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? "en").split("-")[0];
  const interactionRef = useRef(null);
  const labelDragRef = useRef(null);
  const selectionRef = useRef(null);

  const visibleItems = useMemo(
    () => items.filter((item) => !item.hidden),
    [items]
  );

  const [layout, setLayout] = useState(() =>
    createLayout(visibleItems, storageKey, useStoredLayout)
  );

  const [posterTexts, setPosterTexts] = useState(() =>
    createPosterTexts(visibleItems)
  );

  const [imageRatios, setImageRatios] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [labels, setLabels] = useState(() =>
    loadLabels(labelsStorageKey)
  );
  const [selectedLabelId, setSelectedLabelId] = useState(null);
  const [labelControlsTarget, setLabelControlsTarget] = useState(null);
  const [selectionBox, setSelectionBox] = useState(null);
  const [hoveredItemId, setHoveredItemId] = useState(null);

  const selectedLabel =
    labels.find((label) => label.id === selectedLabelId) ?? null;

  useEffect(() => {
    function reloadPosterTexts() {
      setPosterTexts(createPosterTexts(visibleItems));
    }

    window.addEventListener(
      "gallery-poster-text-updated",
      reloadPosterTexts
    );

    window.addEventListener("storage", reloadPosterTexts);

    return () => {
      window.removeEventListener(
        "gallery-poster-text-updated",
        reloadPosterTexts
      );

      window.removeEventListener("storage", reloadPosterTexts);
    };
  }, [visibleItems]);

  useEffect(() => {
    setLayout((currentLayout) => {
      if (!useStoredLayout) {
        return Object.fromEntries(
          visibleItems.map((item) => [
            item.id,
            {
              ...item.poster,
            },
          ])
        );
      }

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
  }, [useStoredLayout, visibleItems]);

  useEffect(() => {
    setSelectedIds((currentIds) =>
      currentIds.filter((id) =>
        visibleItems.some((item) => item.id === id)
      )
    );
  }, [visibleItems]);

  useEffect(() => {
    setLabels(loadLabels(labelsStorageKey));
    setSelectedLabelId(null);
  }, [labelsStorageKey]);

  useEffect(() => {
    if (!labelControlsTargetId) {
      setLabelControlsTarget(null);
      return;
    }

    setLabelControlsTarget(
      document.getElementById(labelControlsTargetId)
    );
  }, [labelControlsTargetId]);

  function getPosterHeight(item) {
    const posterLayout = layout[item.id] ?? item.poster;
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
            const posterLayout = layout[item.id] ?? item.poster;

            return posterLayout.y + getPosterHeight(item) + 8;
          })
        )
      : 100;

  const fullWallHeight =
    showLabels && labels.length > 0
      ? Math.max(
          wallHeight,
          ...labels.map((label) => (label.y ?? 0) + 12)
        )
      : wallHeight;

  function saveLayout(nextLayout) {
    try {
      const completeLayout = {
        ...loadStorage(storageKey),
        ...nextLayout,
      };

      localStorage.setItem(
        storageKey,
        JSON.stringify(completeLayout)
      );

      onLayoutChange?.(completeLayout);
    } catch (error) {
      console.error("Не удалось сохранить расположение:", error);
    }
  }

  function saveLabels(nextLabels) {
    if (!showLabels) return;

    try {
      localStorage.setItem(
        labelsStorageKey,
        JSON.stringify(nextLabels)
      );
    } catch (error) {
      console.error("Не удалось сохранить подписи стены:", error);
    }
  }

  function updateLabels(getNextLabels, saveNow = true) {
    setLabels((currentLabels) => {
      const nextLabels = getNextLabels(currentLabels);

      if (saveNow) {
        saveLabels(nextLabels);
      }

      return nextLabels;
    });
  }

  function addLabel() {
    const label = createLabel();

    updateLabels((currentLabels) => [...currentLabels, label]);
    setSelectedLabelId(label.id);
    setSelectedIds([]);
    onSelectItem?.(null);
    onSelectLabel?.(label);
  }

  function updateSelectedLabel(changes) {
    if (!selectedLabelId) return;

    updateLabels((currentLabels) =>
      currentLabels.map((label) =>
        label.id === selectedLabelId
          ? {
              ...label,
              ...changes,
            }
          : label
      )
    );
  }

  function deleteSelectedLabel() {
    if (!selectedLabelId) return;

    updateLabels((currentLabels) =>
      currentLabels.filter((label) => label.id !== selectedLabelId)
    );
    setSelectedLabelId(null);
    onSelectLabel?.(null);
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

  function updatePosters(ids, getChanges) {
    setLayout((currentLayout) => {
      const nextLayout = { ...currentLayout };

      ids.forEach((id) => {
        nextLayout[id] = {
          ...nextLayout[id],
          ...getChanges(id, nextLayout[id]),
        };
      });

      return nextLayout;
    });
  }

  function finishInteraction() {
    setLayout((currentLayout) => {
      saveLayout(currentLayout);
      return currentLayout;
    });

    interactionRef.current = null;

    document.body.classList.remove("wall-is-dragging");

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

    if (!interaction) return;

    const {
      type,
      id,
      wallRect,
      startClientX,
      startClientY,
      startWidth,
      movingIds,
      startLayouts,
    } = interaction;

    const deltaX =
      ((event.clientX - startClientX) / wallRect.width) * 100;

    const deltaY =
      ((event.clientY - startClientY) / wallRect.height) *
      fullWallHeight;

    if (type === "move") {
      updatePosters(movingIds, (movingId) => {
        const startLayout =
          startLayouts[movingId] ?? layout[movingId];

        return {
          x: clamp(startLayout.x + deltaX, 0, 96),
          y: clamp(startLayout.y + deltaY, 0, fullWallHeight - 4),
        };
      });
    }

    if (type === "resize") {
      updatePoster(id, {
        width: clamp(startWidth + deltaX, 8, 70),
      });
    }
  }

  function beginInteraction(event, item, type) {
    if (!editable) return;

    event.preventDefault();
    event.stopPropagation();

    const wallElement = event.currentTarget.closest(".wall");

    if (!wallElement) return;

    const posterLayout = layout[item.id] ?? item.poster;
    const isAdditiveSelection =
      event.shiftKey || event.ctrlKey || event.metaKey;

    const nextSelectedIds = isAdditiveSelection
      ? selectedIds.includes(item.id)
        ? selectedIds.filter((id) => id !== item.id)
        : [...selectedIds, item.id]
      : selectedIds.includes(item.id)
        ? selectedIds
        : [item.id];

    if (isAdditiveSelection && selectedIds.includes(item.id)) {
      setSelectedIds(nextSelectedIds);
      onSelectItem?.(
        visibleItems.find(
          (visibleItem) =>
            visibleItem.id ===
            nextSelectedIds[nextSelectedIds.length - 1]
        ) ?? null
      );
      return;
    }

    if (nextSelectedIds.length === 0) {
      setSelectedIds([]);
      onSelectItem?.(null);
      return;
    }

    setSelectedIds(nextSelectedIds);
    setSelectedLabelId(null);
    onSelectItem?.(item);

    const movingIds = type === "move" ? nextSelectedIds : [item.id];

    const startLayouts = Object.fromEntries(
      movingIds.map((movingId) => [
        movingId,
        {
          ...(layout[movingId] ??
            visibleItems.find(
              (visibleItem) => visibleItem.id === movingId
            )?.poster),
        },
      ])
    );

    interactionRef.current = {
      type,
      id: item.id,
      movingIds,
      startLayouts,
      wallRect: wallElement.getBoundingClientRect(),
      startClientX: event.clientX,
      startClientY: event.clientY,
      startWidth: posterLayout.width,
    };

    document.body.classList.add("wall-is-dragging");

    window.addEventListener(
      "pointermove",
      handlePointerMove
    );

    window.addEventListener("pointerup", finishInteraction);
  }

  function getSelectedIdsInBox(wallElement, selectionRect) {
    return visibleItems
      .filter((item) => {
        const element = wallElement.querySelector(
          `[data-wall-item-id="${item.id}"]`
        );

        if (!element) return false;

        const itemRect = element.getBoundingClientRect();

        return !(
          itemRect.right < selectionRect.left ||
          itemRect.left > selectionRect.right ||
          itemRect.bottom < selectionRect.top ||
          itemRect.top > selectionRect.bottom
        );
      })
      .map((item) => item.id);
  }

  function beginBoxSelection(event) {
    if (!editable || event.target !== event.currentTarget) return;

    const wallElement = event.currentTarget;
    const wallRect = wallElement.getBoundingClientRect();
    const isAdditiveSelection =
      event.shiftKey || event.ctrlKey || event.metaKey;

    event.preventDefault();

    selectionRef.current = {
      wallElement,
      wallRect,
      startClientX: event.clientX,
      startClientY: event.clientY,
      initialSelectedIds: isAdditiveSelection ? selectedIds : [],
    };

    if (!isAdditiveSelection) {
      setSelectedIds([]);
      onSelectItem?.(null);
    }

    setSelectedLabelId(null);
    onSelectLabel?.(null);
    setSelectionBox({ left: event.clientX - wallRect.left, top: event.clientY - wallRect.top, width: 0, height: 0 });

    document.body.classList.add("wall-is-selecting");
    window.addEventListener("pointermove", moveBoxSelection);
    window.addEventListener("pointerup", finishBoxSelection);
  }

  function moveBoxSelection(event) {
    const selection = selectionRef.current;

    if (!selection) return;

    const currentClientX = clamp(
      event.clientX,
      selection.wallRect.left,
      selection.wallRect.right
    );
    const currentClientY = clamp(
      event.clientY,
      selection.wallRect.top,
      selection.wallRect.bottom
    );
    const left = Math.min(selection.startClientX, currentClientX);
    const top = Math.min(selection.startClientY, currentClientY);
    const right = Math.max(selection.startClientX, currentClientX);
    const bottom = Math.max(selection.startClientY, currentClientY);
    const selectedInBox = getSelectedIdsInBox(selection.wallElement, {
      left,
      top,
      right,
      bottom,
    });
    const nextSelectedIds = [
      ...new Set([...selection.initialSelectedIds, ...selectedInBox]),
    ];

    setSelectionBox({
      left: left - selection.wallRect.left,
      top: top - selection.wallRect.top,
      width: right - left,
      height: bottom - top,
    });
    setSelectedIds(nextSelectedIds);
    onSelectItem?.(
      visibleItems.find((item) => item.id === nextSelectedIds[0]) ?? null
    );
  }

  function finishBoxSelection() {
    if (!selectionRef.current) return;

    selectionRef.current = null;
    setSelectionBox(null);
    document.body.classList.remove("wall-is-selecting");
    window.removeEventListener("pointermove", moveBoxSelection);
    window.removeEventListener("pointerup", finishBoxSelection);
  }

  function beginLabelDrag(event, label) {
    if (!editable) return;

    event.preventDefault();
    event.stopPropagation();

    const wallElement = event.currentTarget.closest(".wall");

    if (!wallElement) return;

    const wallRect = wallElement.getBoundingClientRect();

    setSelectedLabelId(label.id);
    setSelectedIds([]);
    onSelectItem?.(null);
    onSelectLabel?.(label);

    labelDragRef.current = {
      id: label.id,
      wallRect,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: label.x,
      startY: label.y,
    };

    event.currentTarget.setPointerCapture?.(event.pointerId);
    document.body.classList.add("wall-is-dragging");

    window.addEventListener("pointermove", moveLabel);
    window.addEventListener("pointerup", finishLabelDrag);
  }

  function moveLabel(event) {
    const drag = labelDragRef.current;

    if (!drag) return;

    const deltaX =
      ((event.clientX - drag.startClientX) / drag.wallRect.width) *
      100;

    const deltaY =
      ((event.clientY - drag.startClientY) / drag.wallRect.height) *
      fullWallHeight;

    updateLabels(
      (currentLabels) =>
        currentLabels.map((label) =>
          label.id === drag.id
            ? {
                ...label,
                x: clamp(drag.startX + deltaX, 0, 100),
                y: clamp(drag.startY + deltaY, 0, fullWallHeight),
              }
            : label
        ),
      false
    );
  }

  function finishLabelDrag() {
    if (!labelDragRef.current) return;

    setLabels((currentLabels) => {
      saveLabels(currentLabels);
      return currentLabels;
    });

    labelDragRef.current = null;
    document.body.classList.remove("wall-is-dragging");

    window.removeEventListener("pointermove", moveLabel);
    window.removeEventListener("pointerup", finishLabelDrag);
  }

  function handleImageLoad(item, event) {
    const image = event.currentTarget;

    if (!image.naturalWidth || !image.naturalHeight) return;

    setImageRatios((currentRatios) => ({
      ...currentRatios,
      [item.id]: image.naturalWidth / image.naturalHeight,
    }));
  }

  function handlePosterClick(item) {
    if (editable) {
      setSelectedLabelId(null);
      onSelectLabel?.(null);
      onSelectItem?.(item);
      return;
    }

    onItemClick?.(item);
  }

  function changeLayer(action) {
    if (!editable || selectedIds.length === 0) return;

    setLayout((currentLayout) => {
      const selectedSet = new Set(selectedIds);
      const orderedIds = getItemOrder(visibleItems, currentLayout).map(
        (item) => item.id
      );

      let nextOrder = [...orderedIds];

      if (action === "front") {
        nextOrder = [
          ...orderedIds.filter((id) => !selectedSet.has(id)),
          ...orderedIds.filter((id) => selectedSet.has(id)),
        ];
      }

      if (action === "back") {
        nextOrder = [
          ...orderedIds.filter((id) => selectedSet.has(id)),
          ...orderedIds.filter((id) => !selectedSet.has(id)),
        ];
      }

      if (action === "forward") {
        for (let index = nextOrder.length - 2; index >= 0; index -= 1) {
          if (
            selectedSet.has(nextOrder[index]) &&
            !selectedSet.has(nextOrder[index + 1])
          ) {
            [nextOrder[index], nextOrder[index + 1]] = [
              nextOrder[index + 1],
              nextOrder[index],
            ];
          }
        }
      }

      if (action === "backward") {
        for (let index = 1; index < nextOrder.length; index += 1) {
          if (
            selectedSet.has(nextOrder[index]) &&
            !selectedSet.has(nextOrder[index - 1])
          ) {
            [nextOrder[index], nextOrder[index - 1]] = [
              nextOrder[index - 1],
              nextOrder[index],
            ];
          }
        }
      }

      const nextLayout = normalizeLayerOrder(currentLayout, nextOrder);

      saveLayout(nextLayout);

      return nextLayout;
    });
  }

  const labelControls = editable ? (
    <div className="wall-label-controls">
      <button
        type="button"
        className="wall-add-label"
        onClick={addLabel}
      >
        Добавить текст
      </button>

      {selectedLabel && (
        <div className="wall-label-panel">
          <input
            value={selectedLabel.text}
            onChange={(event) =>
              updateSelectedLabel({ text: event.target.value })
            }
            aria-label="Текст подписи"
          />

          <label>
            Размер
            <input
              type="range"
              min="12"
              max="72"
              value={selectedLabel.size}
              onChange={(event) =>
                updateSelectedLabel({
                  size: Number(event.target.value),
                })
              }
            />
          </label>

          <input
            type="color"
            value={selectedLabel.color}
            onChange={(event) =>
              updateSelectedLabel({ color: event.target.value })
            }
            aria-label="Цвет подписи"
          />

          <label>
            <input
              type="checkbox"
              checked={selectedLabel.shadow}
              onChange={(event) =>
                updateSelectedLabel({ shadow: event.target.checked })
              }
            />
            Тень
          </label>

          <div className="wall-label-panel__alignment">
            {[
              ["left", "Слева"],
              ["center", "По центру"],
              ["right", "Справа"],
            ].map(([align, label]) => (
              <button
                key={align}
                type="button"
                className={
                  selectedLabel.align === align
                    ? "is-active"
                    : ""
                }
                onClick={() => updateSelectedLabel({ align })}
              >
                {label}
              </button>
            ))}
          </div>

          <button type="button" onClick={deleteSelectedLabel}>
            Удалить
          </button>
        </div>
      )}
    </div>
  ) : null;

  return (
    <div
      className={`wall ${editable ? "wall--editable" : ""}`}
      style={{
        aspectRatio: `100 / ${fullWallHeight}`,
      }}
      onPointerDown={beginBoxSelection}
    >
      {editable && selectedIds.length > 0 && (
        <div
          className="wall-layer-tools"
          aria-label="Управление слоями"
        >
          <span className="wall-layer-tools__count">
            Выбрано: {selectedIds.length}
          </span>

          <button type="button" onClick={() => changeLayer("front")}>
            На передний
          </button>

          <button
            type="button"
            onClick={() => changeLayer("forward")}
          >
            Вперёд
          </button>

          <button
            type="button"
            onClick={() => changeLayer("backward")}
          >
            Назад
          </button>

          <button type="button" onClick={() => changeLayer("back")}>
            На задний
          </button>
        </div>
      )}

      {labelControlsTargetId
        ? labelControlsTarget &&
          createPortal(labelControls, labelControlsTarget)
        : labelControls}

      {selectionBox && (
        <span
          className="wall-selection-box"
          aria-hidden="true"
          style={{
            left: selectionBox.left,
            top: selectionBox.top,
            width: selectionBox.width,
            height: selectionBox.height,
          }}
        />
      )}

      {visibleItems.map((item) => {
        const posterLayout = layout[item.id] ?? item.poster;
        const objects = showText
          ? posterTexts[item.id] ?? getDefaultTextObjects(item)
          : [];
        const selected = selectedIds.includes(item.id);
        const previewingVideo =
          showVideoPreview &&
          hoveredItemId === item.id &&
          Boolean(item.youtubeId);

        return (
          <button
            key={item.id}
            type="button"
            data-wall-item-id={item.id}
            className={`wall-poster ${
              selected ? "wall-poster--selected" : ""
            } ${previewingVideo ? "wall-poster--video-preview" : ""}`}
            style={{
              left: `${posterLayout.x}%`,
              top: `${(posterLayout.y / fullWallHeight) * 100}%`,
              width: `${posterLayout.width}%`,
              transform: `rotate(${posterLayout.rotation}deg)`,
              zIndex: posterLayout.zIndex,
            }}
            onClick={() => handlePosterClick(item)}
            onDoubleClick={(event) => {
              if (!editable || !onItemDoubleClick) return;

              event.preventDefault();
              event.stopPropagation();
              onItemDoubleClick(item);
            }}
            onPointerDown={(event) =>
              beginInteraction(event, item, "move")
            }
            onMouseEnter={() => {
              if (showVideoPreview && item.youtubeId) {
                setHoveredItemId(item.id);
              }
            }}
            onMouseLeave={() => setHoveredItemId(null)}
            onFocus={() => {
              if (showVideoPreview && item.youtubeId) {
                setHoveredItemId(item.id);
              }
            }}
            onBlur={() => setHoveredItemId(null)}
            aria-label={item.localizedTitle ?? item.title}
          >
            <img
              src={item.cover}
              alt={item.localizedTitle ?? item.title}
              draggable="false"
              onLoad={(event) => handleImageLoad(item, event)}
            />

            {previewingVideo && (
              <iframe
                className="wall-poster__video-preview"
                src={`https://www.youtube.com/embed/${item.youtubeId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${item.youtubeId}&playsinline=1&rel=0`}
                title=""
                aria-hidden="true"
                tabIndex={-1}
                allow="autoplay; encrypted-media; picture-in-picture"
              />
            )}

            {showCaption && (item.localizedTitle ?? item.title) && (
              <span className="wall-poster__caption">
                {item.localizedTitle ?? item.title}
              </span>
            )}

            <span className="wall-poster__texts" aria-hidden="true">
              {objects
                .filter((object) => object.visible !== false)
                .map((object) => {
                  const typography = object.typography ?? {};
                  const effects = object.effects ?? {};
                  const objectLayout = object.layout ?? {};
                  const savedText = object.content?.text ?? "";
                  const sameAsSourceTitle =
                    item.localizedTitle?.replace(/\s+/g, " ").trim() ===
                    item.title?.replace(/\s+/g, " ").trim();
                  const translatedText = object.content?.translations?.[language]?.trim();
                  const rawText =
                    translatedText ||
                    (object.id === "title" && item.localizedTitle && !sameAsSourceTitle
                      ? item.localizedTitle
                      : savedText);
                  const text = typography.uppercase
                    ? rawText.toUpperCase()
                    : rawText;

                  return (
                    <span
                      key={object.id}
                      className="wall-poster__text"
                      style={{
                        left: `${objectLayout.x ?? 50}%`,
                        top: `${objectLayout.y ?? 50}%`,
                        transform: `translate(-50%, -50%) rotate(${
                          objectLayout.rotation ?? 0
                        }deg)`,
                        fontFamily: `"${
                          typography.font ?? "KoHo"
                        }", sans-serif`,
                        fontSize: `${typography.size ?? 20}px`,
                        fontWeight: typography.weight ?? 400,
                        fontStyle: typography.italic
                          ? "italic"
                          : "normal",
                        color: typography.color ?? "#f3f3f3",
                        letterSpacing: `${
                          typography.letterSpacing ?? 0
                        }em`,
                        lineHeight: typography.lineHeight ?? 1.1,
                        textAlign: typography.align ?? "center",
                        opacity: effects.opacity ?? 1,
                        textShadow: effects.shadow
                          ? "0 3px 12px rgba(0, 0, 0, 0.75)"
                          : "none",
                      }}
                    >
                      {text}
                    </span>
                  );
                })}
            </span>

            {showItemInfo &&
              (item.displayTitle ||
                item.description ||
                item.year ||
                item.location) && (
                <span className="wall-poster__info" aria-hidden="true">
                  {item.displayTitle && <strong>{item.displayTitle}</strong>}
                  {(item.year || item.location) && (
                    <span className="wall-poster__meta">
                      {[item.year, item.location].filter(Boolean).join(" · ")}
                    </span>
                  )}
                  {item.description && <span>{item.description}</span>}
                </span>
              )}

            {editable && selected && selectedIds.length === 1 && (
              <span
                className="wall-poster__resize"
                onPointerDown={(event) =>
                  beginInteraction(event, item, "resize")
                }
                aria-label="Изменить размер"
              />
            )}
          </button>
        );
      })}

      {showLabels &&
        labels.map((label) => {
          const selected = selectedLabelId === label.id;

          return (
            <div
              key={label.id}
              className={`wall-label ${
                selected ? "wall-label--selected" : ""
              }`}
              style={{
                left: `${label.x}%`,
                top: `${(label.y / fullWallHeight) * 100}%`,
                color: label.color,
                fontSize: `${label.size}px`,
                width: `${label.width ?? 30}%`,
                textAlign: label.align ?? "center",
                textShadow: label.shadow
                  ? "0 3px 14px rgba(0, 0, 0, 0.78)"
                  : "none",
              }}
              onPointerDown={(event) => beginLabelDrag(event, label)}
            >
              {label.text}
            </div>
          );
        })}
    </div>
  );
}
