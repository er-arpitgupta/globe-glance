// Downloads every country (all fields) from the REST Countries v5 API and
// stores it in src/data/countries.json so the app can run fully offline.
// Usage: npm run snapshot   (requires RESTCOUNTRIES_API_KEY in .env)
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const API_BASE = "https://api.restcountries.com/countries/v5";
const PAGE_SIZE = 100;
const OUT_FILE = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../src/data/countries.json"
);

const apiKey = process.env.RESTCOUNTRIES_API_KEY;
if (!apiKey) {
  console.error("Missing RESTCOUNTRIES_API_KEY. Add it to .env (see .env.example).");
  process.exit(1);
}

async function fetchPage(offset) {
  const url = `${API_BASE}?limit=${PAGE_SIZE}&offset=${offset}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors) {
    const message = body.errors?.map((e) => `${e.code}: ${e.message}`).join("; ");
    throw new Error(`HTTP ${res.status} for ${url} ${message || ""}`.trim());
  }
  if (body.data?._demo) {
    throw new Error("The demo key only returns sample data. Use a real API key.");
  }
  return body.data;
}

const countries = [];
let offset = 0;
let total = Infinity;

while (offset < total) {
  const { objects, meta } = await fetchPage(offset);
  countries.push(...objects);
  total = meta.total;
  offset += objects.length;
  console.log(`Fetched ${countries.length}/${total}`);
  if (!objects.length || !meta.more) break;
}

countries.sort((a, b) => a.names.common.localeCompare(b.names.common));

await mkdir(dirname(OUT_FILE), { recursive: true });
await writeFile(
  OUT_FILE,
  JSON.stringify({ source: API_BASE, fetchedAt: new Date().toISOString(), total: countries.length, countries })
);
console.log(`Saved ${countries.length} countries to ${OUT_FILE}`);
