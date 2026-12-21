import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import en from "./locales/en";
import GEO_NAMES from "./geoNames";
import { formatCompact, formatNumber } from "./numbers";
import {
  DEFAULT_LANGUAGE,
  GEO_CODES,
  GEO_KEYS,
  LANGUAGE_STORAGE_KEY,
  detectLanguage,
  getLanguage,
} from "./languages";

// Each language loads its UI dictionary plus capital-city names (Wikidata) on demand.
const LOADERS = {
  es: () => Promise.all([import("./locales/es.js"), import("./capitals/es.json")]),
  fr: () => Promise.all([import("./locales/fr.js"), import("./capitals/fr.json")]),
  de: () => Promise.all([import("./locales/de.js"), import("./capitals/de.json")]),
  pt: () => Promise.all([import("./locales/pt.js"), import("./capitals/pt.json")]),
  it: () => Promise.all([import("./locales/it.js"), import("./capitals/it.json")]),
  nl: () => Promise.all([import("./locales/nl.js"), import("./capitals/nl.json")]),
  pl: () => Promise.all([import("./locales/pl.js"), import("./capitals/pl.json")]),
  ru: () => Promise.all([import("./locales/ru.js"), import("./capitals/ru.json")]),
  tr: () => Promise.all([import("./locales/tr.js"), import("./capitals/tr.json")]),
  ar: () => Promise.all([import("./locales/ar.js"), import("./capitals/ar.json")]),
  hi: () => Promise.all([import("./locales/hi.js"), import("./capitals/hi.json")]),
  id: () => Promise.all([import("./locales/id.js"), import("./capitals/id.json")]),
  zh: () => Promise.all([import("./locales/zh.js"), import("./capitals/zh.json")]),
  ja: () => Promise.all([import("./locales/ja.js"), import("./capitals/ja.json")]),
  ko: () => Promise.all([import("./locales/ko.js"), import("./capitals/ko.json")]),
};

const moduleValue = (mod) => mod?.default ?? mod;

const LIST_SEPARATORS = { zh: "、", ja: "、", ar: "، " };
// 2026-01-03 is a Saturday; used to localise weekday names.
const WEEKDAY_DATES = { saturday: 3, sunday: 4, monday: 5 };

const I18nContext = createContext(null);

function displayNames(lang, options) {
  try {
    return new Intl.DisplayNames([lang], options);
  } catch {
    try {
      return new Intl.DisplayNames([lang], { type: options.type });
    } catch {
      return null;
    }
  }
}

function lookup(names, code, fallback) {
  if (!names || !code) return fallback;
  try {
    const value = names.of(code);
    return value && value !== code ? value : fallback;
  } catch {
    return fallback;
  }
}

function createI18n(lang, dict, capitals, setLanguage) {
  const language = getLanguage(lang);
  const isEnglish = lang === DEFAULT_LANGUAGE;
  const pluralRules = new Intl.PluralRules(lang);
  const regionNames = displayNames(lang, { type: "region", style: "short" });
  const languageNames = displayNames(lang, { type: "language" });
  const currencyNames = displayNames(lang, { type: "currency" });
  const dateFormatter = new Intl.DateTimeFormat(lang, { dateStyle: "medium" });
  const weekdayFormatter = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" });
  const separator = LIST_SEPARATORS[lang] ?? ", ";

  const capitalize = (value = "") => value.charAt(0).toLocaleUpperCase(lang) + value.slice(1);

  /** Translate `key`; `{var}` placeholders accept strings, numbers (auto-formatted) or React nodes. */
  function t(key, vars = {}) {
    let entry = dict[key] ?? en[key] ?? key;
    if (typeof entry === "object") {
      entry = entry[pluralRules.select(Number(vars.count ?? 0))] ?? entry.other;
    }
    const format = (value) => (typeof value === "number" ? formatNumber(value, lang) : value);
    const hasNodes = Object.values(vars).some((value) => value !== null && typeof value === "object");
    if (!hasNodes) {
      return entry.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(format(vars[name])) : match));
    }
    return entry.split(/(\{\w+\})/).map((part, index) => {
      const name = part.match(/^\{(\w+)\}$/)?.[1];
      return <Fragment key={index}>{name && name in vars ? format(vars[name]) : part}</Fragment>;
    });
  }

  const names = {
    country: ({ name, alpha2 }) => (isEnglish ? name : lookup(regionNames, alpha2, name)),
    geo: (value) => {
      if (!value || isEnglish) return value;
      if (GEO_KEYS[value]) return t(GEO_KEYS[value]);
      return GEO_NAMES[lang]?.[value] ?? lookup(regionNames, GEO_CODES[value], value);
    },
    language: (item) =>
      isEnglish ? item.name : lookup(languageNames, item.bcp47 || item.iso639_1, item.name),
    currency: (code, fallback) => (isEnglish ? fallback : lookup(currencyNames, code, fallback)),
    weekday: (day) =>
      WEEKDAY_DATES[day]
        ? capitalize(weekdayFormatter.format(Date.UTC(2026, 0, WEEKDAY_DATES[day])))
        : capitalize(day),
    /** Capitals in the UI language (Wikidata), keyed by ISO alpha-3 + English name. */
    capitals: (alpha3, list = []) =>
      isEnglish ? list : list.map((name) => capitals?.[alpha3]?.[name] ?? name),
    official: (record) =>
      (language.dataKey && record.names?.translations?.[language.dataKey]?.official) ||
      record.names.official,
  };

  return {
    lang,
    dir: language.dir ?? "ltr",
    t,
    names,
    setLanguage,
    capitalize,
    number: (value, digits) => formatNumber(value, lang, digits),
    compact: (value) => formatCompact(value, lang),
    date: (value) => dateFormatter.format(new Date(value)),
    list: (values, fallback = "—") => {
      const items = (values ?? []).filter(Boolean);
      return items.length ? items.join(separator) : fallback;
    },
    collator: new Intl.Collator(lang),
  };
}

export function I18nProvider({ children }) {
  const [state, setState] = useState({ lang: DEFAULT_LANGUAGE, dict: en, capitals: null, ready: false });
  const requestId = useRef(0);

  const loadLanguage = useCallback(async (code, persist) => {
    const id = ++requestId.current;
    let lang = getLanguage(code).code;
    let dict = en;
    let capitals = null;
    if (lang !== DEFAULT_LANGUAGE) {
      try {
        const [dictModule, capitalsModule] = await LOADERS[lang]();
        dict = moduleValue(dictModule);
        capitals = moduleValue(capitalsModule);
      } catch (error) {
        console.error(`[i18n] Failed to load "${lang}", falling back to English.`, error);
        lang = DEFAULT_LANGUAGE;
      }
    }
    if (id !== requestId.current) return;
    setState({ lang, dict, capitals, ready: true });
    if (persist) {
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      } catch {
        // Persisting is best-effort.
      }
    }
  }, []);

  useEffect(() => {
    loadLanguage(detectLanguage(), false);
  }, [loadLanguage]);

  const setLanguage = useCallback((code) => loadLanguage(code, true), [loadLanguage]);

  const value = useMemo(
    () => createI18n(state.lang, state.dict, state.capitals, setLanguage),
    [state.lang, state.dict, state.capitals, setLanguage]
  );

  useEffect(() => {
    document.documentElement.lang = value.lang;
    document.documentElement.dir = value.dir;
  }, [value.lang, value.dir]);

  // Wait for the first dictionary so non-English users never see an English flash.
  if (!state.ready) return null;
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside <I18nProvider>");
  return context;
}
