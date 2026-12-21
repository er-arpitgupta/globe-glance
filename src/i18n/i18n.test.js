import { test } from "node:test";
import assert from "node:assert/strict";
import { formatCompact, formatNumber } from "./numbers.js";
import { LANGUAGES } from "./languages.js";

test("formatNumber groups by thousands even for Indian locales (no lakh/crore)", () => {
  assert.equal(formatNumber(1428627663, "en"), "1,428,627,663");
  assert.equal(formatNumber(1428627663, "hi"), "1,428,627,663");
  assert.equal(formatNumber(83298787, "de"), "83.298.787");
  assert.equal(formatNumber(1234.56, "de", 1), "1.234,6");
  assert.equal(formatNumber(NaN), "—");
});

test("formatCompact uses thousand / million / billion units", () => {
  assert.equal(formatCompact(950, "en"), "950");
  assert.equal(formatCompact(83298787, "en"), "83.3M");
  assert.equal(formatCompact(1428627663, "en"), "1.4B");
  assert.equal(formatCompact(1428627663, "hi"), "1.4 बिलियन");
  assert.equal(formatCompact(83298787, "de"), "83,3 Mio.");
  assert.equal(formatCompact(999950, "en"), "1M");
});

test("every language has a compact unit table", () => {
  for (const { code } of LANGUAGES) {
    assert.match(formatCompact(2_500_000, code), /2[.,]5/, code);
  }
});

test("every region, subregion and continent in the data is translated", async () => {
  const { readFileSync } = await import("node:fs");
  const { default: GEO_NAMES } = await import("./geoNames.js");
  const { GEO_KEYS } = await import("./languages.js");
  const { countries } = JSON.parse(readFileSync(new URL("../data/countries.json", import.meta.url), "utf8"));
  const values = new Set(countries.flatMap((c) => [c.region, c.subregion, ...(c.continents ?? [])]).filter(Boolean));
  for (const { code } of LANGUAGES.filter((language) => language.code !== "en")) {
    const missing = [...values].filter((value) => !GEO_KEYS[value] && !GEO_NAMES[code]?.[value]);
    assert.deepEqual(missing, [], `untranslated geography in "${code}"`);
  }
});

test("capital translations exist for every language and look sane", async () => {
  const { readFileSync } = await import("node:fs");
  for (const { code } of LANGUAGES.filter((language) => language.code !== "en")) {
    const table = JSON.parse(readFileSync(new URL(`./capitals/${code}.json`, import.meta.url), "utf8"));
    const values = Object.values(table).flatMap((entry) => Object.values(entry));
    assert.ok(values.length > 20, `too few capital translations for "${code}"`);
    for (const value of values) {
      assert.ok(value.trim() && !value.includes("\uFFFD") && !/\?{2,}/.test(value), `${code}: bad capital "${value}"`);
    }
  }
  const de = JSON.parse(readFileSync(new URL("./capitals/de.json", import.meta.url), "utf8"));
  assert.equal(de.IND["New Delhi"], "Neu-Delhi");
  assert.equal(de.GNQ, undefined, "Malabo must not be mapped to a different city");
});

test("every locale dictionary defines exactly the English keys", async () => {
  const { default: en } = await import("./locales/en.js");
  const enKeys = Object.keys(en).sort();
  for (const { code } of LANGUAGES) {
    const { default: dict } = await import(`./locales/${code}.js`);
    assert.deepEqual(Object.keys(dict).sort(), enKeys, `locale "${code}" keys differ from English`);
    for (const [key, value] of Object.entries(dict)) {
      const forms = typeof value === "object" ? Object.values(value) : [value];
      const expected = (typeof en[key] === "object" ? en[key].other : en[key]).match(/\{\w+\}/g)?.sort() ?? [];
      for (const form of forms) {
        assert.deepEqual(form.match(/\{\w+\}/g)?.sort() ?? [], expected, `${code}:${key} placeholders`);
        // Guards against encoding corruption (non-ASCII text replaced by "?" or U+FFFD).
        const englishForm = typeof en[key] === "object" ? en[key].other : en[key];
        assert.ok(!form.includes("\uFFFD"), `${code}:${key} contains U+FFFD`);
        assert.ok(
          (form.match(/\?/g) ?? []).length <= (englishForm.match(/\?/g) ?? []).length,
          `${code}:${key} has unexpected "?" (encoding corruption?): ${form}`
        );
      }
    }
  }
});
