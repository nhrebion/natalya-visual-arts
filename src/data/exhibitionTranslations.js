const exhibitionTranslations = {
  "series-01": { en: "Symphony of Silence", cs: "Symfonie ticha", ru: "Симфония тишины", uk: "Симфонія тиші", de: "Symphonie der Stille" },
  "series-02": { en: "Where the Waves Keep Time", cs: "V rytmu příboje", ru: "В ритме прибоя", uk: "У ритмі прибою", de: "Im Rhythmus der Brandung" },
  "series-3": { en: "Sweet Belgium", cs: "Sladká Belgie", ru: "Сладкая Бельгия", uk: "Солодка Бельгія", de: "Süßes Belgien" },
  "series-04": { en: "Little Memories", cs: "Malé vzpomínky", ru: "Детство", uk: "Маленькі спогади", de: "Kleine Erinnerungen" },
  "series-05": { en: "Series Five", cs: "Pátá série", ru: "Пятая серия", uk: "П'ята серія", de: "Fünfte Serie" },
  "series-06": { en: "Series Six", cs: "Šestá série", ru: "Шестая серия", uk: "Шоста серія", de: "Sechste Serie" },
  "series-07": { en: "Series Seven", cs: "Sedmá série", ru: "Седьмая серия", uk: "Сьома серія", de: "Siebte Serie" },
};

export function getLocalizedExhibitionTitle(exhibition, language) {
  const locale = language?.split("-")[0] ?? "en";

  return (
    exhibition.translations?.[locale]?.trim() ||
    exhibitionTranslations[exhibition.id]?.[locale] ||
    exhibition.title
  );
}

export function localizeExhibition(exhibition, language) {
  return {
    ...exhibition,
    localizedTitle: getLocalizedExhibitionTitle(exhibition, language),
  };
}
