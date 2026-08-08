export default function PosterObject({
  object,
  language = "en",
  selected,
  onPointerDown,
}) {
  const rawText =
    object.content.translations?.[language] ?? object.content.text;
  const text = object.typography.uppercase
    ? rawText.toUpperCase()
    : rawText;

  return (
    <div
      className={`poster-object ${
        selected ? "poster-object--selected" : ""
      }`}
      style={{
        left: `${object.layout.x}%`,
        top: `${object.layout.y}%`,
        transform: `translate(-50%, -50%) rotate(${object.layout.rotation}deg)`,
        fontFamily: `"${object.typography.font}", sans-serif`,
        fontSize: `${object.typography.size}px`,
        fontWeight: object.typography.weight,
        fontStyle: object.typography.italic ? "italic" : "normal",
        color: object.typography.color,
        letterSpacing: `${object.typography.letterSpacing}em`,
        lineHeight: object.typography.lineHeight,
        textAlign: object.typography.align,
        opacity: object.effects.opacity,
        textShadow: object.effects.shadow
          ? "0 3px 12px rgba(0, 0, 0, 0.75)"
          : "none",
      }}
      role="button"
      tabIndex="0"
      onPointerDown={(event) => onPointerDown(event, object.id)}
    >
      {text}
    </div>
  );
}
