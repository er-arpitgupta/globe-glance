import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { localize } from "./useLocalizedDescription.js";

const original = { Translator: globalThis.Translator, fetch: globalThis.fetch };
afterEach(() => {
  globalThis.Translator = original.Translator;
  globalThis.fetch = original.fetch;
});

const never = () => new Promise(() => {});

test("settles with null when the Translator API and network never respond (Android Chrome bug)", async () => {
  globalThis.Translator = { availability: never, create: never };
  globalThis.fetch = (url, { signal } = {}) =>
    new Promise((_, reject) => signal?.addEventListener("abort", () => reject(new Error("aborted"))));
  const started = Date.now();
  const result = await localize("Hello", "de", "https://en.wikipedia.org/wiki/Germany", { stepMs: 50, totalMs: 500 });
  assert.equal(result, null);
  assert.ok(Date.now() - started < 1000, "should give up quickly");
});

test("uses the on-device translation when available", async () => {
  globalThis.Translator = {
    availability: async () => "available",
    create: async () => ({ translate: async (text) => `[de] ${text}`, destroy() {} }),
  };
  const result = await localize("Hello", "de", "https://en.wikipedia.org/wiki/Germany", { stepMs: 200, totalMs: 1000 });
  assert.deepEqual(result, { text: "[de] Hello", source: "translated" });
});

test("falls back to Wikipedia when on-device translation hangs", async () => {
  globalThis.Translator = { availability: never, create: never };
  globalThis.fetch = async (url) => ({
    ok: true,
    json: async () =>
      String(url).includes("w/api.php")
        ? { query: { pages: { 1: { langlinks: [{ "*": "Deutschland" }] } } } }
        : { extract: "Deutschland ist …", content_urls: { desktop: { page: "https://de.wikipedia.org/wiki/Deutschland" } } },
  });
  const result = await localize("Hello", "de", "https://en.wikipedia.org/wiki/Germany", { stepMs: 50, totalMs: 1000 });
  assert.equal(result.source, "wikipedia");
  assert.equal(result.text, "Deutschland ist …");
});
