import projectSeoEdits from "./seo-edits.json";

export const SEO_STORAGE_KEY = "gallery-seo-data-v1";

export const SEO_LANGUAGES = [
  ["en", "English"],
  ["cs", "Čeština"],
  ["de", "Deutsch"],
  ["ru", "Русский"],
  ["uk", "Українська"],
];

export const SEO_PAGES = [
  ["home", "Главная страница", "/"],
  ["gallery", "Фотовыставки", "/gallery"],
  ["films", "Фильмы", "/video"],
  ["art", "Фильмы — ART", "/video/art"],
  ["beyond", "Фильмы — BEYOND", "/video/beyond"],
  ["in-focus", "Фильмы — IN FOCUS", "/video/in-focus"],
  ["cooperation", "Сотрудничество", "/cooperation"],
];

const automaticContent = {
  home: {
    en: [
      "Natalya Hrebionka — Visual Arts",
      "Photography and films by Natalya Hrebionka: stories of light, silence and movement.",
    ],
    cs: [
      "Natalya Hrebionka — vizuální umění",
      "Fotografie a filmy Natalyi Hrebionky: příběhy světla, ticha a pohybu.",
    ],
    de: [
      "Natalya Hrebionka — Visuelle Kunst",
      "Fotografien und Filme von Natalya Hrebionka: Geschichten von Licht, Stille und Bewegung.",
    ],
    ru: [
      "Наталья Гребёнка — визуальное искусство",
      "Фотографии и фильмы Натальи Гребёнки: истории света, тишины и движения.",
    ],
    uk: [
      "Наталія Гребінка — візуальне мистецтво",
      "Фотографії та фільми Наталії Гребінки: історії світла, тиші й руху.",
    ],
  },
  gallery: {
    en: ["Photo Exhibitions — Natalya Hrebionka", "A virtual gallery of photographic exhibitions by Natalya Hrebionka."],
    cs: ["Fotografické výstavy — Natalya Hrebionka", "Virtuální galerie fotografických výstav Natalyi Hrebionky."],
    de: ["Fotoausstellungen — Natalya Hrebionka", "Eine virtuelle Galerie fotografischer Ausstellungen von Natalya Hrebionka."],
    ru: ["Фотовыставки — Наталья Гребёнка", "Виртуальная галерея фотовыставок Натальи Гребёнки."],
    uk: ["Фотовиставки — Наталія Гребінка", "Віртуальна галерея фотовиставок Наталії Гребінки."],
  },
  films: {
    en: ["Films — Natalya Hrebionka", "Films by Natalya Hrebionka: rhythm, light, sound and space."],
    cs: ["Filmy — Natalya Hrebionka", "Filmy Natalyi Hrebionky: rytmus, světlo, zvuk a prostor."],
    de: ["Filme — Natalya Hrebionka", "Filme von Natalya Hrebionka: Rhythmus, Licht, Klang und Raum."],
    ru: ["Фильмы — Наталья Гребёнка", "Фильмы Натальи Гребёнки: ритм, свет, звук и пространство."],
    uk: ["Фільми — Наталія Гребінка", "Фільми Наталії Гребінки: ритм, світло, звук і простір."],
  },
  art: {
    en: ["ART — Films by Natalya Hrebionka", "Creative experiments and artistic reflections by Natalya Hrebionka."],
    cs: ["ART — filmy Natalyi Hrebionky", "Tvůrčí experimenty a umělecké reflexe Natalyi Hrebionky."],
    de: ["ART — Filme von Natalya Hrebionka", "Kreative Experimente und künstlerische Reflexionen von Natalya Hrebionka."],
    ru: ["ART — фильмы Натальи Гребёнки", "Творческие эксперименты и художественные размышления Натальи Гребёнки."],
    uk: ["ART — фільми Наталії Гребінки", "Творчі експерименти й художні роздуми Наталії Гребінки."],
  },
  beyond: {
    en: ["BEYOND — Films by Natalya Hrebionka", "Films about the poetry, harmony and diversity of the world."],
    cs: ["BEYOND — filmy Natalyi Hrebionky", "Filmy o poezii, harmonii a rozmanitosti světa."],
    de: ["BEYOND — Filme von Natalya Hrebionka", "Filme über die Poesie, Harmonie und Vielfalt der Welt."],
    ru: ["BEYOND — фильмы Натальи Гребёнки", "Фильмы о поэзии, гармонии и многообразии мира."],
    uk: ["BEYOND — фільми Наталії Гребінки", "Фільми про поезію, гармонію та різноманіття світу."],
  },
  "in-focus": {
    en: ["IN FOCUS — Films by Natalya Hrebionka", "Moments of joy, discovery and stories lived by you."],
    cs: ["IN FOCUS — filmy Natalyi Hrebionky", "Okamžiky radosti, objevování a příběhy, které prožíváte."],
    de: ["IN FOCUS — Filme von Natalya Hrebionka", "Momente der Freude, Entdeckung und Geschichten, die Sie erleben."],
    ru: ["IN FOCUS — фильмы Натальи Гребёнки", "Моменты радости, открытий и истории, прожитые вами."],
    uk: ["IN FOCUS — фільми Наталії Гребінки", "Моменти радості, відкриттів та історії, прожиті вами."],
  },
  cooperation: {
    en: ["Write a Letter — Natalya Hrebionka", "Tell me about your project, ask a question or simply write a few words."],
    cs: ["Napište dopis — Natalya Hrebionka", "Napište o svém projektu, položte otázku nebo se prostě ozvěte."],
    de: ["Schreiben Sie einen Brief — Natalya Hrebionka", "Erzählen Sie von Ihrem Projekt, stellen Sie eine Frage oder schreiben Sie einfach ein paar Worte."],
    ru: ["Написать письмо — Наталья Гребёнка", "Расскажите о своём проекте, задайте вопрос или просто напишите несколько слов."],
    uk: ["Написати листа — Наталія Гребінка", "Розкажіть про свій проєкт, поставте запитання або просто напишіть кілька слів."],
  },
};

function emptyLocalized() {
  return Object.fromEntries(SEO_LANGUAGES.map(([code]) => [code, ""]));
}

export function createSeoEntry() {
  return {
    title: emptyLocalized(),
    description: emptyLocalized(),
    keywords: emptyLocalized(),
    image: "",
    canonical: "",
    robots: "index, follow",
  };
}

export function createSeoData() {
  return {
    site: {
      domain: "",
      defaultImage: "",
      author: "Natalya Hrebionka",
    },
    pages: Object.fromEntries(SEO_PAGES.map(([id]) => [id, createSeoEntry()])),
  };
}

export function normalizeSeoData(value = {}) {
  const defaults = createSeoData();

  return {
    ...defaults,
    ...value,
    site: { ...defaults.site, ...value.site },
    pages: Object.fromEntries(
      SEO_PAGES.map(([id]) => [
        id,
        {
          ...defaults.pages[id],
          ...value.pages?.[id],
          title: { ...defaults.pages[id].title, ...value.pages?.[id]?.title },
          description: {
            ...defaults.pages[id].description,
            ...value.pages?.[id]?.description,
          },
          keywords: {
            ...defaults.pages[id].keywords,
            ...value.pages?.[id]?.keywords,
          },
        },
      ])
    ),
  };
}

export function loadSeoData({ includeBrowser = true } = {}) {
  try {
    const browserData = includeBrowser
      ? JSON.parse(localStorage.getItem(SEO_STORAGE_KEY)) ?? {}
      : {};

    return normalizeSeoData({ ...projectSeoEdits, ...browserData });
  } catch (error) {
    console.error("Не удалось загрузить SEO-настройки:", error);
    return createSeoData();
  }
}

export async function saveSeoData(data) {
  const normalizedData = normalizeSeoData(data);

  localStorage.setItem(SEO_STORAGE_KEY, JSON.stringify(normalizedData));

  const response = await fetch("/api/seo-edits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(normalizedData),
  });

  if (!response.ok) {
    throw new Error("Не удалось сохранить SEO-настройки в проект.");
  }

  window.dispatchEvent(new Event("gallery-seo-updated"));
}

export function getAutomaticSeo(pageId, language) {
  const [title, description] =
    automaticContent[pageId]?.[language] ??
    automaticContent[pageId]?.en ??
    automaticContent.home.en;

  return {
    title,
    description,
    keywords: `Natalya Hrebionka, ${pageId}, visual arts, photography, films`,
  };
}
