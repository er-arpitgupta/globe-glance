import { useEffect, useState } from "react";

const STEP_TIMEOUT_MS = 8_000;
const TOTAL_TIMEOUT_MS = 15_000;
const cache = new Map();
// Wikipedia serves Chinese in several scripts; ask for Simplified to match the UI.
const WIKI_HEADERS = { zh: { "Accept-Language": "zh-CN" } };

function withTimeout(promise, ms, label = "timeout") {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(label)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

async function fetchWithTimeout(url, options = {}, ms = STEP_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * On-device translation via the browser's built-in Translator API (desktop Chrome/Edge).
 * Every call is time-boxed: some browsers (e.g. Chrome on Android) expose `Translator`
 * but never settle `availability()` / `create()`, which previously left the UI loading forever.
 */
async function translateOnDevice(text, lang, ms) {
  const Translator = globalThis.Translator;
  if (!Translator?.availability || !Translator?.create) return null;
  const options = { sourceLanguage: "en", targetLanguage: lang };
  const availability = await withTimeout(Translator.availability(options), ms, "availability timeout");
  if (availability === "unavailable") return null;
  const translator = await withTimeout(Translator.create(options), ms, "create timeout");
  try {
    return await withTimeout(translator.translate(text), ms, "translate timeout");
  } finally {
    translator.destroy?.();
  }
}

/** Wikipedia's own summary of the country in `lang`, found via the English article's language links. */
async function wikipediaSummary(englishUrl, lang, ms) {
  const title = englishUrl && decodeURIComponent(new URL(englishUrl).pathname.split("/wiki/")[1] ?? "");
  if (!title) return null;

  const links = new URL("https://en.wikipedia.org/w/api.php");
  Object.entries({
    action: "query",
    format: "json",
    origin: "*",
    redirects: "1",
    prop: "langlinks",
    lllang: lang,
    titles: title,
  }).forEach(([key, value]) => links.searchParams.set(key, value));

  const query = await (await fetchWithTimeout(links, {}, ms)).json();
  const page = Object.values(query?.query?.pages ?? {})[0];
  const target = page?.langlinks?.[0]?.["*"];
  if (!target) return null;

  const res = await fetchWithTimeout(
    `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(target.replace(/ /g, "_"))}`,
    { headers: WIKI_HEADERS[lang] },
    ms
  );
  if (!res.ok) return null;
  const summary = await res.json();
  return summary.extract
    ? { text: summary.extract, url: summary.content_urls?.desktop?.page ?? `https://${lang}.wikipedia.org/wiki/${target}` }
    : null;
}

async function tryLocalize(text, lang, wikipediaUrl, stepMs) {
  try {
    const translated = await translateOnDevice(text, lang, stepMs);
    if (translated) return { text: translated, source: "translated" };
  } catch (error) {
    console.info("[description] On-device translation unavailable:", error?.message ?? error);
  }
  try {
    const summary = await wikipediaSummary(wikipediaUrl, lang, stepMs);
    if (summary) return { text: summary.text, source: "wikipedia", url: summary.url };
  } catch (error) {
    console.info("[description] Wikipedia summary unavailable:", error?.message ?? error);
  }
  return null;
}

/** Always settles (with `null` when nothing worked) within `totalMs`. */
export function localize(text, lang, wikipediaUrl, { stepMs = STEP_TIMEOUT_MS, totalMs = TOTAL_TIMEOUT_MS } = {}) {
  return withTimeout(tryLocalize(text, lang, wikipediaUrl, stepMs), totalMs, "localize timeout").catch(() => null);
}

/**
 * The API only ships English descriptions. For other languages this returns an on-device
 * translation when the browser supports it, otherwise Wikipedia's summary in that language,
 * falling back to the English original.
 */
export function useLocalizedDescription(text, lang, wikipediaUrl) {
  const key = `${lang}|${wikipediaUrl}|${text}`;
  const needsWork = Boolean(text) && lang !== "en";
  const [state, setState] = useState(() => (needsWork ? cache.get(key) ?? { status: "loading" } : null));

  useEffect(() => {
    if (!needsWork) {
      setState(null);
      return undefined;
    }
    if (cache.has(key)) {
      setState(cache.get(key));
      return undefined;
    }
    let active = true;
    setState({ status: "loading" });
    localize(text, lang, wikipediaUrl).then((result) => {
      const value = result ? { status: "done", ...result } : { status: "done", source: "original" };
      cache.set(key, value);
      if (active) setState(value);
    });
    return () => {
      active = false;
    };
  }, [key, needsWork, text, lang, wikipediaUrl]);

  return state;
}
