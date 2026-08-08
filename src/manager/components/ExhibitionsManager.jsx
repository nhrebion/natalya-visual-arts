import { useMemo, useState } from "react";

import { loadGalleryData, publishGalleryData } from "../../data/galleryStorage";
import { CONTENT_LANGUAGES } from "../../data/contentLanguages";
import PhotoInfoManager from "./PhotoInfoManager";

function createExhibitionId(exhibitions) {
  const largest = exhibitions.reduce((value, exhibition) => Math.max(value, Number(exhibition.id.match(/(\d+)$/)?.[1] ?? 0)), 0);
  return `series-${String(largest + 1).padStart(2, "0")}`;
}

function createExhibition(exhibitions) {
  const id = createExhibitionId(exhibitions);
  const title = "Новая выставка";
  const lowestY = Math.max(0, ...exhibitions.map((exhibition) => exhibition.poster.y + exhibition.poster.height));
  return {
    id, title, translations: { en: title }, author: "Natalya Hrebionka", year: new Date().getFullYear(),
    cover: `/images/exhibitions/${id}/poster.webp`,
    poster: { x: 8, y: lowestY + 8, width: 30, height: 42, rotation: 0, zIndex: exhibitions.length + 1 },
    hidden: false, photos: [],
  };
}

function localizedTitle(exhibition, language) {
  return exhibition.translations?.[language]?.trim() || (language === "en" ? exhibition.title : "") || exhibition.title;
}

function syncPosterTitles(exhibitions) {
  try {
    const posterData = JSON.parse(localStorage.getItem("gallery-poster-layout-v3"));
    if (!posterData || typeof posterData !== "object") return;
    const next = Object.fromEntries(Object.entries(posterData).map(([id, poster]) => {
      const exhibition = exhibitions.find((item) => item.id === id);
      return [id, !exhibition ? poster : { ...poster, objects: (poster.objects ?? []).map((object) => object.id === "title" ? { ...object, content: { ...object.content, text: exhibition.title, translations: { ...object.content?.translations, ...exhibition.translations, en: exhibition.title } } } : object) }];
    }));
    localStorage.setItem("gallery-poster-layout-v3", JSON.stringify(next));
  } catch (error) { console.error("Не удалось синхронизировать текст афиши:", error); }
}

export default function ExhibitionsManager({ onOpenPosterEditor }) {
  const [exhibitions, setExhibitions] = useState(loadGalleryData);
  const [selectedId, setSelectedId] = useState(() => loadGalleryData()[0]?.id ?? null);
  const [textLanguage, setTextLanguage] = useState("en");
  const [status, setStatus] = useState("saved");

  const selectedExhibition = useMemo(() => exhibitions.find((exhibition) => exhibition.id === selectedId) ?? null, [exhibitions, selectedId]);
  const selectedTitle = selectedExhibition ? localizedTitle(selectedExhibition, textLanguage) : "";

  function markUnsaved(next) { setExhibitions(next); setStatus("unsaved"); }
  function updateSelected(changes) {
    if (!selectedId) return;
    markUnsaved(exhibitions.map((exhibition) => exhibition.id === selectedId ? { ...exhibition, ...changes } : exhibition));
  }
  function updateLocalizedTitle(value) {
    if (!selectedExhibition) return;
    updateSelected({
      ...(textLanguage === "en" ? { title: value } : {}),
      translations: { ...selectedExhibition.translations, [textLanguage]: value },
    });
  }
  function addExhibition() {
    const exhibition = createExhibition(exhibitions);
    markUnsaved([...exhibitions, exhibition]);
    setSelectedId(exhibition.id);
    setTextLanguage("en");
  }
  function moveSelected(direction) {
    const index = exhibitions.findIndex((exhibition) => exhibition.id === selectedId);
    const destination = index + direction;
    if (index < 0 || destination < 0 || destination >= exhibitions.length) return;
    const next = [...exhibitions];
    [next[index], next[destination]] = [next[destination], next[index]];
    markUnsaved(next);
  }
  function deleteSelected() {
    if (!selectedExhibition || !window.confirm(`Удалить выставку «${selectedExhibition.title}»?`)) return;
    const next = exhibitions.filter((exhibition) => exhibition.id !== selectedId);
    markUnsaved(next);
    setSelectedId(next[0]?.id ?? null);
  }
  async function saveExhibitions() {
    try {
      setStatus("saving");
      syncPosterTitles(exhibitions);
      const response = await fetch("/api/gallery-exhibitions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(exhibitions) });
      if (!response.ok) throw new Error("Не удалось сохранить выставки.");
      publishGalleryData(exhibitions);
      setStatus("saved");
    } catch (error) { console.error(error); setStatus("error"); }
  }

  return (
    <div className="exhibitions-manager">
      <header className="exhibitions-manager__header">
        <div><h1>Фото выставки</h1><p>Выберите выставку, настройте её название, афишу и фотографии.</p></div>
        <div className="exhibitions-manager__save"><span className={`exhibitions-manager__status is-${status}`}>{status === "saved" ? "● Сохранено" : status === "unsaved" ? "● Есть изменения" : status === "saving" ? "● Сохранение…" : "● Не удалось сохранить"}</span><button type="button" onClick={saveExhibitions} disabled={status === "saved" || status === "saving"}>Сохранить</button></div>
      </header>
      <div className="exhibitions-manager__layout">
        <aside className="exhibitions-manager__list">
          <button type="button" className="exhibitions-manager__add" onClick={addExhibition}>+ Новая выставка</button>
          <label className="exhibitions-manager__choose">Выбрать выставку<select value={selectedId ?? ""} onChange={(event) => { setSelectedId(event.target.value); setTextLanguage("en"); }}>{exhibitions.map((exhibition) => <option key={exhibition.id} value={exhibition.id}>{exhibition.title}</option>)}</select></label>
          <div className="exhibitions-manager__items">
            {exhibitions.map((exhibition) => <button key={exhibition.id} type="button" className={`exhibitions-manager__item ${selectedId === exhibition.id ? "is-active" : ""}`} onClick={() => { setSelectedId(exhibition.id); setTextLanguage("en"); }}><img src={exhibition.cover} alt="" /><span><strong>{exhibition.title}</strong><small>{exhibition.hidden ? "Скрыта на сайте" : "Опубликована"}</small></span></button>)}
          </div>
        </aside>
        <section className="exhibitions-manager__details">
          {!selectedExhibition ? <p>Создайте первую выставку.</p> : <>
            <div className="exhibitions-manager__details-header"><h2>{selectedExhibition.title}</h2><button type="button" className="exhibitions-manager__delete" onClick={deleteSelected}>Удалить</button></div>
            <div className="exhibitions-manager__fields">
              <label>Язык названия<select value={textLanguage} onChange={(event) => setTextLanguage(event.target.value)}>{CONTENT_LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label>
              <label>Название выставки<input value={selectedTitle} onChange={(event) => updateLocalizedTitle(event.target.value)} /></label>
              <label>Автор<input value={selectedExhibition.author ?? ""} onChange={(event) => updateSelected({ author: event.target.value })} /></label>
              <label>Год<input type="number" value={selectedExhibition.year ?? ""} onChange={(event) => updateSelected({ year: Number(event.target.value) || "" })} /></label>
              <label className="exhibitions-manager__checkbox"><input type="checkbox" checked={selectedExhibition.hidden} onChange={(event) => updateSelected({ hidden: event.target.checked })} />Скрыть выставку с публичного сайта</label>
            </div>
            <section className="exhibitions-manager__actions"><h3>Порядок в списке</h3><div><button type="button" onClick={() => moveSelected(-1)}>↑ Выше</button><button type="button" onClick={() => moveSelected(1)}>↓ Ниже</button></div></section>
            <section className="exhibitions-manager__poster-action">
              <button type="button" className="exhibitions-manager__poster-preview" onDoubleClick={() => onOpenPosterEditor(selectedExhibition.id)} title="Дважды щёлкните, чтобы редактировать афишу"><img src={selectedExhibition.cover} alt="" /></button>
              <div><h3>Афиша</h3><p>Изображение и текст афиши можно менять в редакторе. Двойной щелчок по афише открывает тот же редактор.</p><button type="button" onClick={() => onOpenPosterEditor(selectedExhibition.id)}>Редактировать афишу</button></div>
            </section>
          </>}
        </section>
        {selectedExhibition && (
          <section className="exhibitions-manager__photos">
            <h3>Фотографии выставки</h3>
            <p>Дважды щёлкните по миниатюре, чтобы открыть сведения о фотографии и переводы.</p>
            <PhotoInfoManager key={selectedExhibition.id} exhibitionId={selectedExhibition.id} embedded />
          </section>
        )}
      </div>
    </div>
  );
}
