import { useEffect, useState } from "react";

import projectSettings from "./site-settings.json";

export const SITE_SETTINGS_STORAGE_KEY = "gallery-site-settings-v1";

export const SITE_LANGUAGES = [
  ["cs", "Čeština", "CZ"],
  ["de", "Deutsch", "DE"],
  ["en", "English", "EN"],
  ["ru", "Русский", "RU"],
  ["uk", "Українська", "UA"],
];

export function createSiteSettings() {
  return {
    identity: {
      author: "Natalya Hrebionka",
      logo: "NH",
    },
    appearance: {
      background: "#0b0b0b",
      accent: "#b89a5b",
      text: "#f2f2f2",
    },
    home: {
      image: "/images/home/home-hero.webp",
      imagePosition: "center",
    },
    films: {
      covers: {
        beyond: "https://i.ytimg.com/vi/VBHIly3X08U/hqdefault.jpg",
        art: "https://i.ytimg.com/vi/gKNPDW3PuTA/hqdefault.jpg",
        "in-focus": "https://i.ytimg.com/vi/bLozM59pfbE/hqdefault.jpg",
      },
      posters: {
        beyond: { x: 6, y: 190, width: 35, height: 244, rotation: -0.7 },
        art: { x: 45, y: 0, width: 50, height: 385, rotation: 0.45 },
        "in-focus": { x: 25, y: 490, width: 46, height: 250, rotation: -0.25 },
      },
    },
    navigation: {
      gallery: true,
      films: true,
      cooperation: true,
    },
    languages: {
      default: "en",
      enabled: SITE_LANGUAGES.map(([code]) => code),
    },
  };
}

export function normalizeSiteSettings(value = {}) {
  const defaults = createSiteSettings();

  return {
    ...defaults,
    ...value,
    identity: { ...defaults.identity, ...value.identity },
    appearance: { ...defaults.appearance, ...value.appearance },
    home: { ...defaults.home, ...value.home },
    films: {
      ...defaults.films,
      ...value.films,
      covers: { ...defaults.films.covers, ...value.films?.covers },
      posters: { ...defaults.films.posters, ...value.films?.posters },
    },
    navigation: { ...defaults.navigation, ...value.navigation },
    languages: {
      ...defaults.languages,
      ...value.languages,
      enabled: value.languages?.enabled?.length
        ? value.languages.enabled
        : defaults.languages.enabled,
    },
  };
}

export function loadSiteSettings({ includeBrowser = true } = {}) {
  try {
    const browserSettings = includeBrowser
      ? JSON.parse(localStorage.getItem(SITE_SETTINGS_STORAGE_KEY)) ?? {}
      : {};

    return normalizeSiteSettings({ ...projectSettings, ...browserSettings });
  } catch (error) {
    console.error("Не удалось загрузить настройки сайта:", error);
    return createSiteSettings();
  }
}

export async function saveSiteSettings(settings) {
  const normalizedSettings = normalizeSiteSettings(settings);
  localStorage.setItem(
    SITE_SETTINGS_STORAGE_KEY,
    JSON.stringify(normalizedSettings)
  );

  const response = await fetch("/api/site-settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(normalizedSettings),
  });

  if (!response.ok) {
    throw new Error("Не удалось сохранить настройки сайта.");
  }

  window.dispatchEvent(new Event("gallery-site-settings-updated"));
}

export function useSiteSettings() {
  const [settings, setSettings] = useState(() => loadSiteSettings());

  useEffect(() => {
    function refreshSettings() {
      setSettings(loadSiteSettings());
    }

    function refreshFromStorage(event) {
      if (event.key === SITE_SETTINGS_STORAGE_KEY) {
        refreshSettings();
      }
    }

    window.addEventListener("gallery-site-settings-updated", refreshSettings);
    window.addEventListener("storage", refreshFromStorage);
    return () => {
      window.removeEventListener("gallery-site-settings-updated", refreshSettings);
      window.removeEventListener("storage", refreshFromStorage);
    };
  }, []);

  return settings;
}
