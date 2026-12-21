// The six UN official languages plus other widely spoken international languages.
// `dataKey` maps to REST Countries `names.translations` (ISO 639-3).
export const LANGUAGES = [
  { code: "en", name: "English", dataKey: null },
  { code: "es", name: "Español", dataKey: "spa" },
  { code: "fr", name: "Français", dataKey: "fra" },
  { code: "de", name: "Deutsch", dataKey: "deu" },
  { code: "pt", name: "Português", dataKey: "por" },
  { code: "it", name: "Italiano", dataKey: "ita" },
  { code: "nl", name: "Nederlands", dataKey: "nld" },
  { code: "pl", name: "Polski", dataKey: "pol" },
  { code: "ru", name: "Русский", dataKey: "rus" },
  { code: "tr", name: "Türkçe", dataKey: "tur" },
  { code: "ar", name: "العربية", dataKey: "ara", dir: "rtl" },
  { code: "hi", name: "हिन्दी", dataKey: null },
  { code: "id", name: "Bahasa Indonesia", dataKey: "ind" },
  { code: "zh", name: "中文（简体）", dataKey: "zho" },
  { code: "ja", name: "日本語", dataKey: "jpn" },
  { code: "ko", name: "한국어", dataKey: "kor" },
];

export const DEFAULT_LANGUAGE = "en";
export const LANGUAGE_STORAGE_KEY = "lang";

export const getLanguage = (code) =>
  LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[0];

export function detectLanguage() {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (LANGUAGES.some((language) => language.code === stored)) return stored;
  } catch {
    // Storage unavailable.
  }
  const preferred = typeof navigator !== "undefined" ? navigator.languages ?? [navigator.language] : [];
  for (const tag of preferred) {
    const base = String(tag).toLowerCase().split("-")[0];
    if (LANGUAGES.some((language) => language.code === base)) return base;
  }
  return DEFAULT_LANGUAGE;
}

// UN M49 / ISO codes so Intl.DisplayNames can translate REST Countries geography.
export const GEO_CODES = {
  Africa: "002",
  Americas: "019",
  Antarctic: "AQ",
  Antarctica: "AQ",
  Asia: "142",
  Europe: "150",
  Oceania: "009",
  "North America": "003",
  "South America": "005",
  "Central America": "013",
  Caribbean: "029",
  "Northern Africa": "015",
  "Western Africa": "011",
  "Middle Africa": "017",
  "Eastern Africa": "014",
  "Southern Africa": "018",
  "Western Asia": "145",
  "Central Asia": "143",
  "Southern Asia": "034",
  "Eastern Asia": "030",
  "South-Eastern Asia": "035",
  "Northern Europe": "154",
  "Western Europe": "155",
  "Eastern Europe": "151",
  "Southern Europe": "039",
  "Australia and New Zealand": "053",
  Melanesia: "054",
  Micronesia: "057",
  Polynesia: "061",
};

// Subregions without an M49 code are translated through the dictionaries.
export const GEO_KEYS = {
  "Central Europe": "geo.centralEurope",
  "Southeast Europe": "geo.southeastEurope",
};
