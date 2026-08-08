import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  loadSiteSettings,
  saveSiteSettings,
  SITE_LANGUAGES,
} from "../../data/siteSettings";

export default function SettingsManager() {
  const { i18n } = useTranslation();
  const [settings, setSettings] = useState(() => loadSiteSettings());
  const [status, setStatus] = useState("saved");

  function updateGroup(group, changes) {
    setSettings((current) => ({
      ...current,
      [group]: { ...current[group], ...changes },
    }));
    setStatus("unsaved");
  }

  function toggleLanguage(code) {
    const enabled = settings.languages.enabled.includes(code)
      ? settings.languages.enabled.filter((item) => item !== code)
      : [...settings.languages.enabled, code];

    if (!enabled.length) return;

    updateGroup("languages", {
      enabled,
      default: enabled.includes(settings.languages.default)
        ? settings.languages.default
        : enabled[0],
    });
  }

  async function handleSave() {
    try {
      setStatus("saving");
      await saveSiteSettings(settings);
      i18n.changeLanguage(settings.languages.default);
      setStatus("saved");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  return (
    <div className="settings-manager">
      <header className="settings-manager__header">
        <div>
          <h1>Настройки</h1>
          <p>Общие параметры, которые применяются ко всему публичному сайту.</p>
        </div>
        <div className="settings-manager__save">
          <span className={`settings-manager__status is-${status}`}>
            {status === "saved" && "● Сохранено"}
            {status === "unsaved" && "● Есть изменения"}
            {status === "saving" && "● Сохранение…"}
            {status === "error" && "● Не удалось сохранить"}
          </span>
          <button type="button" onClick={handleSave} disabled={status === "saved" || status === "saving"}>Сохранить</button>
        </div>
      </header>

      <div className="settings-manager__layout">
        <section>
          <h2>Автор и логотип</h2>
          <label>
            Имя автора
            <input value={settings.identity.author} onChange={(event) => updateGroup("identity", { author: event.target.value })} />
          </label>
          <label>
            Инициалы в шапке
            <input maxLength="4" value={settings.identity.logo} onChange={(event) => updateGroup("identity", { logo: event.target.value.toUpperCase() })} />
          </label>
        </section>

        <section>
          <h2>Главная страница</h2>
          <label>
            Путь или ссылка на изображение
            <input value={settings.home.image} onChange={(event) => updateGroup("home", { image: event.target.value })} />
          </label>
          <label>
            Кадрирование изображения
            <select value={settings.home.imagePosition} onChange={(event) => updateGroup("home", { imagePosition: event.target.value })}>
              <option value="left center">Слева</option>
              <option value="center">По центру</option>
              <option value="right center">Справа</option>
            </select>
          </label>
        </section>

        <section>
          <h2>Языки</h2>
          <label>
            Язык при первом открытии сайта
            <select value={settings.languages.default} onChange={(event) => updateGroup("languages", { default: event.target.value })}>
              {SITE_LANGUAGES.filter(([code]) => settings.languages.enabled.includes(code)).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label>
          <div className="settings-manager__checks">
            {SITE_LANGUAGES.map(([code, label]) => (
              <label key={code}>
                <input type="checkbox" checked={settings.languages.enabled.includes(code)} onChange={() => toggleLanguage(code)} />
                {label}
              </label>
            ))}
          </div>
        </section>

        <section>
          <h2>Навигация</h2>
          <div className="settings-manager__checks">
            <label><input type="checkbox" checked={settings.navigation.gallery} onChange={(event) => updateGroup("navigation", { gallery: event.target.checked })} /> Фотовыставки</label>
            <label><input type="checkbox" checked={settings.navigation.films} onChange={(event) => updateGroup("navigation", { films: event.target.checked })} /> Фильмы</label>
            <label><input type="checkbox" checked={settings.navigation.cooperation} onChange={(event) => updateGroup("navigation", { cooperation: event.target.checked })} /> Написать письмо</label>
          </div>
        </section>

        <section className="settings-manager__appearance">
          <h2>Основные цвета</h2>
          <label>Фон <input type="color" value={settings.appearance.background} onChange={(event) => updateGroup("appearance", { background: event.target.value })} /></label>
          <label>Акцент <input type="color" value={settings.appearance.accent} onChange={(event) => updateGroup("appearance", { accent: event.target.value })} /></label>
          <label>Основной текст <input type="color" value={settings.appearance.text} onChange={(event) => updateGroup("appearance", { text: event.target.value })} /></label>
        </section>
      </div>
    </div>
  );
}
