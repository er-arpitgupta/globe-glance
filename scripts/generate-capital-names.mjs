// Generates src/i18n/capitals/<lang>.json: capital-city names in every UI language,
// sourced from Wikidata (CC0). REST Countries only provides English capital names.
// Usage: npm run i18n:capitals
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LANGUAGES } from "../src/i18n/languages.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = resolve(ROOT, "src/i18n/capitals");
const LANGS = LANGUAGES.map((language) => language.code).filter((code) => code !== "en");
// Wikidata language tags to try per UI language, in priority order.
const TAGS = Object.fromEntries(LANGS.map((code) => [code, code === "zh" ? ["zh-hans", "zh-cn", "zh"] : [code]]));

const normalize = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bsaint\b/g, "st")
    .replace(/^city of /, "")
    .trim();

const { countries } = JSON.parse(await readFile(resolve(ROOT, "src/data/countries.json"), "utf8"));

const query = `
SELECT ?iso ?cap ?en ?lang ?label WHERE {
  ?country wdt:P298 ?iso ; wdt:P36 ?cap .
  OPTIONAL { ?cap rdfs:label ?en . FILTER(LANG(?en) = "en") }
  ?cap rdfs:label ?label . BIND(LANG(?label) AS ?lang)
  FILTER(?lang IN (${Object.values(TAGS).flat().map((tag) => `"${tag}"`).join(", ")}))
}`;

const res = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
  headers: { "User-Agent": "globe-glance-build/1.0 (https://github.com/er-arpitgupta/globe-glance)" },
});
if (!res.ok) throw new Error(`Wikidata query failed: HTTP ${res.status}`);
const { results } = await res.json();

// iso → capital item → { en, labels: { tag: label } }
const byIso = new Map();
for (const row of results.bindings) {
  const iso = row.iso.value;
  const capitals = byIso.get(iso) ?? new Map();
  const capital = capitals.get(row.cap.value) ?? { en: row.en?.value ?? "", labels: {} };
  capital.labels[row.lang.value] = row.label.value;
  capitals.set(row.cap.value, capital);
  byIso.set(iso, capitals);
}

const tables = Object.fromEntries(LANGS.map((code) => [code, {}]));
let matched = 0;
const unmatched = [];

for (const country of countries) {
  const iso = country.codes?.alpha_3;
  const names = (country.capitals ?? []).map((capital) => capital.name).filter(Boolean);
  if (!iso || !names.length) continue;
  const candidates = [...(byIso.get(iso)?.values() ?? [])];

  for (const name of names) {
    let capital = candidates.find((candidate) => normalize(candidate.en) === normalize(name));
    // Fallback for slightly different English labels (e.g. "Ulan Bator" / "Ulaanbaatar"),
    // but never for a genuinely different city (e.g. Malabo vs. the new capital).
    if (!capital && names.length === 1 && candidates.length === 1) {
      const [a, b] = [normalize(candidates[0].en), normalize(name)];
      if (a.slice(0, 3) === b.slice(0, 3)) capital = candidates[0];
    }
    if (!capital) {
      unmatched.push(`${iso}:${name}`);
      continue;
    }
    matched++;
    for (const code of LANGS) {
      let label = TAGS[code].map((tag) => capital.labels[tag]).find(Boolean);
      // Drop Wikipedia-style disambiguators such as "Kingston, Norfolk Island".
      if (label && !name.includes(",")) label = label.split(/[,،、，]/)[0].trim();
      if (label && label !== name) (tables[code][iso] ??= {})[name] = label;
    }
  }
}

await mkdir(OUT_DIR, { recursive: true });
for (const code of LANGS) {
  await writeFile(resolve(OUT_DIR, `${code}.json`), `${JSON.stringify(tables[code], null, 0)}\n`);
}
console.log(`Matched ${matched} capitals; ${unmatched.length} kept in English: ${unmatched.join(", ") || "none"}`);
