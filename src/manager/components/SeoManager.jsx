import { useMemo, useState } from "react";

import {
  getAutomaticSeo,
  loadSeoData,
  saveSeoData,
  SEO_LANGUAGES,
  SEO_PAGES,
} from "../../data/seoStorage";

export default function SeoManager() {
  const [seoData, setSeoData] = useState(() => loadSeoData());
  const [pageId, setPageId] = useState("home");
  const [language, setLanguage] = useState("en");
  const [status, setStatus] = useState("saved");

  const page = seoData.pages[pageId];
  const automatic = useMemo(
    () => getAutomaticSeo(pageId, language),
    [pageId, language]
  );

  function updateSite(changes) {
    setSeoData((current) => ({
      ...current,
      site: { ...current.site, ...changes },
    }));
    setStatus("unsaved");
  }

  function updatePage(changes) {
    setSeoData((current) => ({
      ...current,
      pages: {
        ...current.pages,
        [pageId]: { ...current.pages[pageId], ...changes },
      },
    }));
    setStatus("unsaved");
  }

  function updateLocalizedField(field, value) {
    updatePage({
      [field]: {
        ...page[field],
        [language]: value,
      },
    });
  }

  function useAutomaticValues() {
    updatePage({
      title: { ...page.title, [language]: "" },
      description: { ...page.description, [language]: "" },
      keywords: { ...page.keywords, [language]: "" },
    });
  }

  async function handleSave() {
    try {
      setStatus("saving");
      await saveSeoData(seoData);
      setStatus("saved");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  return (
    <div className="seo-manager">
      <header className="seo-manager__header">
        <div>
          <h1>SEO</h1>
          <p>Автоматические данные можно оставить как есть или заменить своими.</p>
        </div>

        <div className="seo-manager__save">
          <span className={`seo-manager__status is-${status}`}>
            {status === "saved" && "● Сохранено"}
            {status === "unsaved" && "● Есть изменения"}
            {status === "saving" && "● Сохранение…"}
            {status === "error" && "● Не удалось сохранить"}
          </span>
          <button type="button" onClick={handleSave} disabled={status === "saved" || status === "saving"}>
            Сохранить
          </button>
        </div>
      </header>

      <div className="seo-manager__layout">
        <section className="seo-manager__site">
          <h2>Общие настройки сайта</h2>

          <label>
            Адрес сайта
            <input
              type="url"
              placeholder="https://your-domain.com"
              value={seoData.site.domain}
              onChange={(event) => updateSite({ domain: event.target.value })}
            />
          </label>

          <label>
            Изображение по умолчанию для соцсетей
            <input
              type="text"
              placeholder="/images/home/home-hero.webp"
              value={seoData.site.defaultImage}
              onChange={(event) => updateSite({ defaultImage: event.target.value })}
            />
          </label>

          <label>
            Имя автора
            <input
              value={seoData.site.author}
              onChange={(event) => updateSite({ author: event.target.value })}
            />
          </label>

          <p className="seo-manager__hint">
            Адрес сайта заполните после публикации. Он нужен для правильных ссылок в Google и соцсетях.
          </p>
        </section>

        <section className="seo-manager__page">
          <div className="seo-manager__selectors">
            <label>
              Страница
              <select value={pageId} onChange={(event) => setPageId(event.target.value)}>
                {SEO_PAGES.map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
            </label>

            <label>
              Язык
              <select value={language} onChange={(event) => setLanguage(event.target.value)}>
                {SEO_LANGUAGES.map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="seo-manager__automatic">
            <div>
              <strong>Автоматический вариант</strong>
              <span>{automatic.title}</span>
            </div>
            <button type="button" onClick={useAutomaticValues}>Вернуть автоматический</button>
          </div>

          <label>
            SEO-заголовок
            <input
              value={page.title[language]}
              placeholder={automatic.title}
              onChange={(event) => updateLocalizedField("title", event.target.value)}
            />
            <small>{(page.title[language] || automatic.title).length} / 60 символов</small>
          </label>

          <label>
            Описание для поисковых систем
            <textarea
              rows="4"
              value={page.description[language]}
              placeholder={automatic.description}
              onChange={(event) => updateLocalizedField("description", event.target.value)}
            />
            <small>{(page.description[language] || automatic.description).length} / 160 символов</small>
          </label>

          <label>
            Ключевые слова через запятую
            <input
              value={page.keywords[language]}
              placeholder={automatic.keywords}
              onChange={(event) => updateLocalizedField("keywords", event.target.value)}
            />
          </label>

          <label>
            Изображение для этой страницы (необязательно)
            <input
              value={page.image}
              placeholder="Будет использовано общее изображение"
              onChange={(event) => updatePage({ image: event.target.value })}
            />
          </label>

          <label>
            Своя каноническая ссылка (необязательно)
            <input
              type="url"
              value={page.canonical}
              placeholder="Автоматически из адреса сайта"
              onChange={(event) => updatePage({ canonical: event.target.value })}
            />
          </label>

          <label>
            Индексация
            <select value={page.robots} onChange={(event) => updatePage({ robots: event.target.value })}>
              <option value="index, follow">Показывать в поиске</option>
              <option value="noindex, follow">Не показывать в поиске</option>
            </select>
          </label>
        </section>
      </div>
    </div>
  );
}
