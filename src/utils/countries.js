export const REGIONS = ["Africa", "Americas", "Antarctic", "Asia", "Europe", "Oceania"];

export const SORT_OPTIONS = [
  "name-asc",
  "name-desc",
  "population-desc",
  "population-asc",
  "area-desc",
  "area-asc",
];

export const DEFAULT_SORT = "name-asc";

const stripDiacritics = (value) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function slugify(name = "") {
  return stripDiacritics(name)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getCapitalNames(country) {
  return (country.capitals ?? []).map((capital) => capital.name).filter(Boolean);
}

export function toSummary(country) {
  return {
    slug: slugify(country.names.common),
    name: country.names.common,
    officialName: country.names.official,
    alpha2: country.codes?.alpha_2 || "",
    alpha3: country.codes?.alpha_3 || "",
    flagSvg: country.flag?.url_svg || "",
    flagEmoji: country.flag?.emoji || "",
    region: country.region || "",
    subregion: country.subregion || "",
    capitals: getCapitalNames(country),
    population: country.population ?? 0,
    area: country.area?.kilometers ?? 0,
    languages: (country.languages ?? []).map(({ name, bcp47, iso639_1 }) => ({ name, bcp47, iso639_1 })),
    currencies: (country.currencies ?? []).map(({ code, name, symbol }) => ({ code, name, symbol })),
  };
}

/** `displayName` / `displayCapitals` are values in the active UI language (optional). */
export function matchesSearch(summary, query) {
  const needle = stripDiacritics(query.trim().toLowerCase());
  if (!needle) return true;
  return [
    summary.displayName,
    summary.name,
    summary.officialName,
    summary.alpha3,
    ...summary.capitals,
    ...(summary.displayCapitals ?? []),
  ]
    .filter(Boolean)
    .some((value) => stripDiacritics(value.toLowerCase()).includes(needle));
}

export function filterAndSort(
  countries,
  { query = "", regions = [], sort = DEFAULT_SORT, locale = "en" } = {}
) {
  const [key, direction] = (sort || DEFAULT_SORT).split("-");
  const collator = new Intl.Collator(locale);
  const byName = (a, b) => collator.compare(a.displayName || a.name, b.displayName || b.name);
  const comparators = {
    name: byName,
    population: (a, b) => a.population - b.population || byName(a, b),
    area: (a, b) => a.area - b.area || byName(a, b),
  };
  const compare = comparators[key] ?? byName;
  const factor = direction === "desc" ? -1 : 1;

  return countries
    .filter((country) => !regions.length || regions.includes(country.region))
    .filter((country) => matchesSearch(country, query))
    .sort((a, b) => factor * compare(a, b));
}
