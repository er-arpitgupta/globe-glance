import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filterAndSort, matchesSearch, slugify, toSummary } from "./countries.js";

const snapshot = JSON.parse(readFileSync(new URL("../data/countries.json", import.meta.url), "utf8"));
const summaries = snapshot.countries.map(toSummary);
const bySlug = (slug) => summaries.find((country) => country.slug === slug);

test("slugify strips diacritics and punctuation", () => {
  assert.equal(slugify("Curaçao"), "curacao");
  assert.equal(slugify("Saint Helena, Ascension and Tristan da Cunha"), "saint-helena-ascension-and-tristan-da-cunha");
  assert.equal(slugify("Cocos (Keeling) Islands"), "cocos-keeling-islands");
});

test("every snapshot country has a unique, non-empty slug", () => {
  const slugs = summaries.map((country) => country.slug);
  assert.ok(slugs.every(Boolean));
  assert.equal(new Set(slugs).size, slugs.length);
});

test("toSummary tolerates countries without capitals, codes or flags", () => {
  assert.deepEqual(bySlug("antarctica").capitals, []);
  const somaliland = bySlug("somaliland");
  assert.equal(somaliland.alpha2, "");
  assert.equal(somaliland.flagSvg, "");
});

test("search matches English, localised and official names, capitals and codes", () => {
  const india = bySlug("india");
  assert.ok(matchesSearch(india, "republic of india"));
  assert.ok(matchesSearch(india, "new delhi"));
  assert.ok(matchesSearch(india, "ind"));
  assert.ok(matchesSearch(bySlug("curacao"), "curacao"));
  assert.ok(matchesSearch({ ...bySlug("germany"), displayName: "Allemagne" }, "allemagne"));
  assert.ok(matchesSearch({ ...bySlug("india"), displayCapitals: ["नई दिल्ली"] }, "नई"));
  assert.ok(!matchesSearch(india, "berlin"));
});

test("filterAndSort combines region filter, search and sort", () => {
  const result = filterAndSort(summaries, { regions: ["Europe"], sort: "population-desc" });
  assert.ok(result.length > 0 && result.every((country) => country.region === "Europe"));
  for (let i = 1; i < result.length; i++) {
    assert.ok(result[i - 1].population >= result[i].population);
  }
  const names = filterAndSort(summaries, { query: "guinea", sort: "name-desc" }).map((c) => c.name);
  assert.deepEqual(names, [...names].sort((a, b) => b.localeCompare(a)));
  assert.ok(names.includes("Papua New Guinea"));
});

test("name sorting uses the localised display name and locale collation", () => {
  const input = [
    { ...bySlug("germany"), displayName: "Allemagne" },
    { ...bySlug("albania"), displayName: "Albanie" },
    { ...bySlug("egypt"), displayName: "Égypte" },
    { ...bySlug("spain"), displayName: "Espagne" },
  ];
  const sorted = filterAndSort(input, { sort: "name-asc", locale: "fr" }).map((c) => c.displayName);
  assert.deepEqual(sorted, ["Albanie", "Allemagne", "Égypte", "Espagne"]);
});

test("filterAndSort does not mutate its input", () => {
  const input = summaries.slice(0, 10);
  const copy = [...input];
  filterAndSort(input, { sort: "area-desc" });
  assert.deepEqual(input, copy);
});
