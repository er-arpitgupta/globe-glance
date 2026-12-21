import { test } from "node:test";
import assert from "node:assert/strict";
import { pickVoice } from "./useSpeech.js";

const voices = [
  { name: "US", lang: "en-US" },
  { name: "Hindi", lang: "hi-IN" },
  { name: "German (Austria)", lang: "de_AT" },
  { name: "Chinese", lang: "zh-CN" },
];

test("pickVoice prefers an exact locale match, then the same base language", () => {
  assert.equal(pickVoice(voices, "hi-IN").name, "Hindi");
  assert.equal(pickVoice(voices, "de-DE").name, "German (Austria)");
  assert.equal(pickVoice(voices, "zh-CN").name, "Chinese");
});

test("pickVoice returns null when no voice speaks the language", () => {
  assert.equal(pickVoice(voices, "ko-KR"), null);
  assert.equal(pickVoice([], "en-US"), null);
});
