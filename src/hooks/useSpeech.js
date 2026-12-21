import { useCallback, useEffect, useRef, useState } from "react";

// Preferred speech locale per UI language (used for voice matching and utterance.lang).
const SPEECH_LOCALES = {
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  pt: "pt-BR",
  it: "it-IT",
  nl: "nl-NL",
  pl: "pl-PL",
  ru: "ru-RU",
  tr: "tr-TR",
  ar: "ar-SA",
  hi: "hi-IN",
  id: "id-ID",
  zh: "zh-CN",
  ja: "ja-JP",
  ko: "ko-KR",
};

const isSupported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

export function pickVoice(voices, locale) {
  const base = locale.split("-")[0].toLowerCase();
  const normalized = (voice) => voice.lang.replace("_", "-").toLowerCase();
  return (
    voices.find((voice) => normalized(voice) === locale.toLowerCase()) ??
    voices.find((voice) => normalized(voice).split("-")[0] === base) ??
    null
  );
}

/** Text-to-speech in the UI language via the Web Speech API. */
export function useSpeech(lang) {
  const supported = isSupported();
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState(() => (supported ? window.speechSynthesis.getVoices() : []));
  const current = useRef(null);

  useEffect(() => {
    if (!supported) return undefined;
    const synth = window.speechSynthesis;
    const update = () => setVoices(synth.getVoices());
    synth.addEventListener?.("voiceschanged", update);
    return () => {
      synth.removeEventListener?.("voiceschanged", update);
      synth.cancel();
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text) => {
      if (!supported || !text) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const locale = SPEECH_LOCALES[lang] ?? lang;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale;
      const voice = pickVoice(voices, locale);
      try {
        if (voice) utterance.voice = voice;
      } catch {
        // Some engines reject foreign voice objects; utterance.lang still selects a voice.
      }
      utterance.rate = 0.95;
      const done = () => {
        if (current.current === utterance) setSpeaking(false);
      };
      utterance.onend = done;
      utterance.onerror = done;
      current.current = utterance;
      setSpeaking(true);
      synth.speak(utterance);
    },
    [supported, lang, voices]
  );

  // Stop when the language changes mid-sentence.
  useEffect(() => stop, [lang, stop]);

  return { supported, speaking, speak, stop };
}
