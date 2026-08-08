const DEFAULT_COLORS = [
  { name: "Белый", value: "#f3f3f3" },
  { name: "Чёрный", value: "#111111" },
  { name: "Серый", value: "#b8b8b8" },
  { name: "Золотой", value: "#b89a5b" },
  { name: "Медный", value: "#a86f48" },
];

export default function PosterProperties({
  exhibition,
  poster,
  selectedObject,
  selectedObjectId,
  textLanguage,
  onTextLanguageChange,
  onUpdateLocalizedText,
  onSelectObject,
  onUpdateObjectGroup,
  onReplaceCover,
  onSave,
  hasUnsavedChanges,
  saveStatus,
}) {
  const titleObject = poster.objects.find(
    (object) => object.id === "title"
  );

  return (
    <aside className="poster-editor__properties">
      <div className="poster-editor__properties-header">
        <h2>Свойства</h2>

        <button
          type="button"
          className="poster-editor__save"
          onClick={onSave}
          disabled={!hasUnsavedChanges}
        >
          Сохранить
        </button>
      </div>

      <div
        className={`poster-editor__save-status poster-editor__save-status--${saveStatus}`}
      >
        {saveStatus === "saved" && "Сохранено"}
        {saveStatus === "unsaved" && "Есть изменения"}
        {saveStatus === "saving" && "Сохранение…"}
        {saveStatus === "error" && "Ошибка сохранения"}
      </div>

      <p className="poster-editor__selected-name">
        {titleObject?.content.text}
      </p>

      <section className="poster-editor__group poster-editor__cover-upload">
        <h3>Изображение афиши</h3>

        <img src={exhibition.cover} alt="" />

        <label className="poster-editor__upload-button">
          Заменить афишу
          <input
            type="file"
            accept="image/*"
            onChange={(event) => {
              onReplaceCover(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>

        <p>
          Файл будет уменьшен при необходимости до 2000 px и сохранён как WebP.
        </p>
      </section>

      {!selectedObject && (
        <p className="poster-editor__properties-message">
          Выберите название или имя автора на афише.
        </p>
      )}

      {selectedObject && (
        <div className="poster-editor__controls">
          <section className="poster-editor__group">
            <h3>Текст</h3>

            <div className="poster-editor__field">
              <label htmlFor="poster-object-text">
                {selectedObject.label}
              </label>

              <select
                value={textLanguage}
                onChange={(event) => onTextLanguageChange(event.target.value)}
                aria-label="Язык текста"
              >
                {CONTENT_LANGUAGES.map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>

              <textarea
                id="poster-object-text"
                rows={selectedObject.id === "title" ? 4 : 2}
                value={
                  selectedObject.content.translations?.[textLanguage] ??
                  (textLanguage === "en" ? selectedObject.content.text : "")
                }
                onChange={(event) =>
                  onUpdateLocalizedText(selectedObject.id, event.target.value)
                }
              />
            </div>

            <label className="poster-editor__checkbox">
              <input
                type="checkbox"
                checked={selectedObject.typography.uppercase}
                onChange={(event) =>
                  onUpdateObjectGroup(
                    selectedObject.id,
                    "typography",
                    { uppercase: event.target.checked }
                  )
                }
              />
              <span>Заглавные буквы</span>
            </label>

            <div className="poster-editor__field">
              <label>Выравнивание</label>
              <div className="poster-editor__alignment">
                {[
                  ["left", "Слева"],
                  ["center", "По центру"],
                  ["right", "Справа"],
                ].map(([align, label]) => (
                  <button
                    key={align}
                    type="button"
                    className={
                      selectedObject.typography.align === align
                        ? "poster-editor__alignment-button is-active"
                        : "poster-editor__alignment-button"
                    }
                    onClick={() =>
                      onUpdateObjectGroup(
                        selectedObject.id,
                        "typography",
                        { align }
                      )
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="poster-editor__group">
            <h3>Оформление</h3>

            <RangeField
              id="poster-object-size"
              label={`Размер: ${selectedObject.typography.size}px`}
              min="10"
              max="100"
              step="1"
              value={selectedObject.typography.size}
              onChange={(value) =>
                onUpdateObjectGroup(
                  selectedObject.id,
                  "typography",
                  { size: value }
                )
              }
            />

            <RangeField
              id="poster-object-weight"
              label={`Жирность: ${selectedObject.typography.weight}`}
              min="100"
              max="700"
              step="100"
              value={selectedObject.typography.weight}
              onChange={(value) =>
                onUpdateObjectGroup(
                  selectedObject.id,
                  "typography",
                  { weight: value }
                )
              }
            />

            <RangeField
              id="poster-letter-spacing"
              label={`Интервал букв: ${selectedObject.typography.letterSpacing.toFixed(
                2
              )}em`}
              min="-0.05"
              max="0.4"
              step="0.01"
              value={selectedObject.typography.letterSpacing}
              onChange={(value) =>
                onUpdateObjectGroup(
                  selectedObject.id,
                  "typography",
                  { letterSpacing: value }
                )
              }
            />

            <label className="poster-editor__checkbox">
              <input
                type="checkbox"
                checked={selectedObject.typography.italic}
                onChange={(event) =>
                  onUpdateObjectGroup(
                    selectedObject.id,
                    "typography",
                    { italic: event.target.checked }
                  )
                }
              />
              <span>Курсив</span>
            </label>

            <div className="poster-editor__field">
              <label htmlFor="poster-color">Цвет</label>

              <div className="poster-editor__color-row">
                <input
                  id="poster-color"
                  type="color"
                  value={selectedObject.typography.color}
                  onChange={(event) =>
                    onUpdateObjectGroup(
                      selectedObject.id,
                      "typography",
                      { color: event.target.value }
                    )
                  }
                />

                <input
                  type="text"
                  value={selectedObject.typography.color}
                  onChange={(event) =>
                    onUpdateObjectGroup(
                      selectedObject.id,
                      "typography",
                      { color: event.target.value }
                    )
                  }
                />
              </div>

              <div className="poster-editor__swatches">
                {DEFAULT_COLORS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    className="poster-editor__swatch"
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                    aria-label={color.name}
                    onClick={() =>
                      onUpdateObjectGroup(
                        selectedObject.id,
                        "typography",
                        { color: color.value }
                      )
                    }
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="poster-editor__group">
            <h3>Эффекты</h3>

            <label className="poster-editor__checkbox">
              <input
                type="checkbox"
                checked={selectedObject.effects.shadow}
                onChange={(event) =>
                  onUpdateObjectGroup(
                    selectedObject.id,
                    "effects",
                    { shadow: event.target.checked }
                  )
                }
              />
              <span>Мягкая тень</span>
            </label>
          </section>

          <section className="poster-editor__group">
            <h3>Положение</h3>

            <div className="poster-editor__coordinates">
              <span>X: {selectedObject.layout.x.toFixed(1)}%</span>
              <span>Y: {selectedObject.layout.y.toFixed(1)}%</span>
            </div>
          </section>
        </div>
      )}

      <div className="poster-editor__object-list">
        {poster.objects.map((object) => (
          <button
            key={object.id}
            type="button"
            className={`poster-editor__property-object ${
              selectedObjectId === object.id
                ? "poster-editor__property-object--active"
                : ""
            }`}
            onClick={() => onSelectObject(object.id)}
          >
            {object.label}
          </button>
        ))}
      </div>
    </aside>
  );
}

function RangeField({
  id,
  label,
  min,
  max,
  step,
  value,
  onChange,
}) {
  return (
    <div className="poster-editor__field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) =>
          onChange(Number(event.target.value))
        }
      />
    </div>
  );
}
import { CONTENT_LANGUAGES } from "../../../data/contentLanguages";
