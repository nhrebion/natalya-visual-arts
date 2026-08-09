import { useRef, useState } from "react";
import "../styles/gallery-manager.css";

import Wall from "../../components/gallery/Wall";
import {
  publishGalleryData,
  useGalleryData,
} from "../../data/galleryStorage";
import FilmManager from "../components/FilmManager";
import PosterEditor from "../components/PosterEditor";
import SeoManager from "../components/SeoManager";
import ExhibitionsManager from "../components/ExhibitionsManager";
import SettingsManager from "../components/SettingsManager";
import PhotoLayoutManager from "../components/PhotoLayoutManager";

const sections = [
  { id: "exhibitions", icon: "📁", title: "Фото выставки", description: "Название, переводы, афиша и фотографии выбранной выставки." },
  { id: "hanging", icon: "🖼", title: "Развеска картин", description: "Расположение афиш, фотографий и фильмов на стене." },
  { id: "films", icon: "🎬", title: "Фильмы", description: "Категории, данные и расположение фильмов." },
  { id: "seo", icon: "🏷", title: "SEO", description: "Данные сайта для поисковых систем." },
  { id: "settings", icon: "⚙", title: "Настройки", description: "Общие параметры менеджера и сайта." },
];

export default function GalleryManager() {
  const exhibitions = useGalleryData();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSection, setActiveSection] = useState("exhibitions");
  const [posterSelection, setPosterSelection] = useState(null);
  const [posterSaveStatus, setPosterSaveStatus] = useState("saved");
  const posterLayoutRef = useRef(null);

  function openPosterEditor(exhibitionId) {
    setPosterSelection(exhibitionId);
    setActiveSection("poster");
  }

  async function persistPosterLayout(nextLayout) {
    posterLayoutRef.current = nextLayout;
    setPosterSaveStatus("saving");
    const nextExhibitions = exhibitions.map((exhibition) =>
      nextLayout[exhibition.id]
        ? {
            ...exhibition,
            poster: {
              ...exhibition.poster,
              ...nextLayout[exhibition.id],
            },
          }
        : exhibition
    );

    // Keep the local manager and public pages on the same data snapshot.
    publishGalleryData(nextExhibitions);

    try {
      const response = await fetch("/api/gallery-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextExhibitions),
      });

      if (!response.ok) {
        throw new Error("Не удалось сохранить расположение афиш.");
      }

      setPosterSaveStatus("saved");
    } catch (error) {
      console.error("Не удалось сохранить расположение афиш в проект:", error);
      setPosterSaveStatus("error");
    }
  }

  function handleSavePosterLayout() {
    if (posterLayoutRef.current) {
      void persistPosterLayout(posterLayoutRef.current);
      return;
    }

    setPosterSaveStatus("saved");
  }

  function renderWorkspace() {
    switch (activeSection) {
      case "wall":
        return (
          <div className="wall-editor wall-editor--posters">
            <button
              type="button"
              className="wall-editor__save"
              onClick={handleSavePosterLayout}
              disabled={posterSaveStatus === "saving"}
            >
              {posterSaveStatus === "saving" && "Сохранение…"}
              {posterSaveStatus === "saved" && "Сохранить"}
              {posterSaveStatus === "error" && "Повторить сохранение"}
            </button>
            <span className={`wall-editor__save-status wall-editor__save-status--${posterSaveStatus}`} aria-live="polite">
              {posterSaveStatus === "saving" && "Сохранение…"}
              {posterSaveStatus === "saved" && "Сохранено"}
              {posterSaveStatus === "error" && "Не удалось сохранить"}
            </span>
            <Wall
              items={exhibitions}
              editable
              useStoredLayout={false}
              onLayoutChange={persistPosterLayout}
              onItemDoubleClick={(exhibition) => openPosterEditor(exhibition.id)}
            />
          </div>
        );
      case "poster":
        return <PosterEditor initialSelectedId={posterSelection} />;
      case "photo-layout":
        return <PhotoLayoutManager onOpenDistribution={() => setActiveSection("exhibitions")} />;
      case "films":
        return <FilmManager />;
      case "exhibitions":
        return <ExhibitionsManager onOpenPosterEditor={openPosterEditor} />;
      case "hanging":
        return (
          <div className="manager-hanging">
            <h1>Развеска картин</h1>
            <p>Выберите, что хотите расположить на виртуальной стене.</p>
            <div className="manager-hanging__choices">
              <button type="button" onClick={() => setActiveSection("wall")}>Афиши выставок</button>
              <button type="button" onClick={() => setActiveSection("photo-layout")}>Фотографии выставок</button>
              <button type="button" onClick={() => setActiveSection("films")}>Фильмы</button>
            </div>
          </div>
        );
      case "seo": return <SeoManager />;
      case "settings": return <SettingsManager />;
      default: return null;
    }
  }

  return (
    <main className={`manager ${sidebarOpen ? "manager--sidebar-open" : "manager--sidebar-closed"}`}>
      <aside className="manager-sidebar">
        <div className="manager-sidebar__header">
          <h2>Менеджер галереи</h2>
          <button type="button" className="manager-sidebar__toggle" onClick={() => setSidebarOpen(false)} aria-label="Свернуть панель" title="Свернуть панель">‹</button>
        </div>
        <nav className="manager-sidebar__nav">
          {sections.map((section) => (
            <div key={section.id} className="manager-sidebar__item">
              <button type="button" className={`manager-sidebar__button ${activeSection === section.id ? "manager-sidebar__button--active" : ""}`} onClick={() => setActiveSection(section.id)}>
                <span>{section.icon} {section.title}</span>
              </button>
              <span className="manager-sidebar__info" tabIndex="0" aria-label={section.description}>ⓘ<span className="manager-sidebar__tooltip"><strong>Назначение</strong>{section.description}</span></span>
            </div>
          ))}
        </nav>
      </aside>
      <button type="button" className={`manager-sidebar__open ${sidebarOpen ? "manager-sidebar__open--hidden" : ""}`} onClick={() => setSidebarOpen(true)} aria-label="Развернуть панель" title="Развернуть панель">›</button>
      <section className="manager-workspace">{renderWorkspace()}</section>
    </main>
  );
}
