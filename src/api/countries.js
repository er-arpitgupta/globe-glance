import { slugify, toSummary } from "../utils/countries";

// REST Countries v5 — https://restcountries.com/docs/countries
const API_BASE = "https://api.restcountries.com/countries/v5";
const API_KEY = process.env.RESTCOUNTRIES_API_KEY;
const PAGE_SIZE = 100;
const REQUEST_TIMEOUT_MS = 12_000;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const LIST_FIELDS = [
  "names.common",
  "names.official",
  "codes.alpha_2",
  "codes.alpha_3",
  "flag.url_svg",
  "flag.emoji",
  "flag.description",
  "region",
  "subregion",
  "capitals",
  "population",
  "area",
  "languages",
  "currencies",
].join(",");
// `leaders` is paid-plan only. Translations are kept for localised official names.
const DETAIL_OMIT = "leaders";

// Bump the version when the cached shape changes.
const STORAGE = {
  list: "rc:v5.3:list",
  country: (slug) => `rc:v5.3:country:${slug}`,
  liveDisabledUntil: "rc:v5:live-disabled-until",
};
const FAILURE_COOLDOWN_MS = 30 * 60 * 1000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function readCache(key) {
  try {
    const entry = JSON.parse(localStorage.getItem(key));
    if (entry && Date.now() - entry.savedAt < CACHE_TTL_MS) return entry;
  } catch {
    // Corrupt or inaccessible storage; treat as a cache miss.
  }
  return null;
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Storage full or blocked (private mode); caching is best-effort.
  }
}

// After a failure, skip the API for a cooldown period so a bad key / blocked
// origin does not burn quota (the free plan penalises high 4xx rates).
let liveDisabledInMemory = false;

function isLiveEnabled() {
  if (!API_KEY || liveDisabledInMemory) return false;
  try {
    return Date.now() > Number(localStorage.getItem(STORAGE.liveDisabledUntil) || 0);
  } catch {
    return true;
  }
}

function disableLive(error) {
  console.warn("[globe-glance] Live API unavailable, using local snapshot.", error);
  liveDisabledInMemory = true;
  try {
    localStorage.setItem(STORAGE.liveDisabledUntil, String(Date.now() + FAILURE_COOLDOWN_MS));
  } catch {
    // Ignore storage errors.
  }
}

async function request(path, params = {}) {
  const url = new URL(`${API_BASE}${path}`);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${API_KEY}` },
      signal: controller.signal,
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body || body.errors) {
      const message = body?.errors?.map((e) => e.message).join(" ") || res.statusText;
      throw new ApiError(message || "Request failed", res.status);
    }
    if (body.data?._demo) throw new ApiError("Demo key returns sample data only", 403);
    return body.data;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveList() {
  const first = await request("", { limit: PAGE_SIZE, offset: 0, response_fields: LIST_FIELDS });
  const offsets = [];
  for (let offset = first.objects.length; offset < first.meta.total; offset += PAGE_SIZE) {
    offsets.push(offset);
  }
  const rest = await Promise.all(
    offsets.map((offset) =>
      request("", { limit: PAGE_SIZE, offset, response_fields: LIST_FIELDS })
    )
  );
  return [first, ...rest].flatMap((page) => page.objects);
}

let snapshotPromise;
function loadSnapshot() {
  // Lazy-loaded so the 1.5 MB snapshot is only downloaded when needed.
  snapshotPromise ??= import("../data/countries.json").then((mod) => mod.default ?? mod);
  return snapshotPromise;
}

async function fromSnapshot() {
  const snapshot = await loadSnapshot();
  return {
    countries: snapshot.countries.map(toSummary),
    source: "snapshot",
    updatedAt: snapshot.fetchedAt,
  };
}

async function loadCountries() {
  const cached = readCache(STORAGE.list);
  if (cached) return { countries: cached.data, source: "live", updatedAt: cached.savedAt };

  if (isLiveEnabled()) {
    try {
      const countries = (await fetchLiveList()).map(toSummary);
      writeCache(STORAGE.list, countries);
      return { countries, source: "live", updatedAt: Date.now() };
    } catch (error) {
      disableLive(error);
    }
  }
  return fromSnapshot();
}

let countriesPromise;

/** Summaries of every country, from cache → live API → local snapshot. */
export function getCountries() {
  countriesPromise ??= loadCountries().catch((error) => {
    countriesPromise = undefined;
    throw error;
  });
  return countriesPromise;
}

/** Full v5 record for one country, or `null` when the slug is unknown. */
export async function getCountry(slug) {
  const { countries } = await getCountries();
  const summary = countries.find((country) => country.slug === slug);
  if (!summary) return null;

  const cached = readCache(STORAGE.country(slug));
  if (cached) return { country: cached.data, source: "live" };

  if (isLiveEnabled()) {
    try {
      const data = await request(`/names.common/${encodeURIComponent(summary.name)}`, {
        response_fields_omit: DETAIL_OMIT,
      });
      const country = data.objects.find((item) => slugify(item.names.common) === slug);
      if (country) {
        writeCache(STORAGE.country(slug), country);
        return { country, source: "live" };
      }
    } catch (error) {
      disableLive(error);
    }
  }

  const snapshot = await loadSnapshot();
  const country = snapshot.countries.find((item) => slugify(item.names.common) === slug);
  return country ? { country, source: "snapshot" } : null;
}

export const hasApiKey = Boolean(API_KEY);
