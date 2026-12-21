import { useI18n } from "../i18n/I18nContext";
import { useSpeech } from "../hooks/useSpeech";
import { SpeakerIcon } from "./Icons";

/** Country name heading that is read aloud (in the UI language) on click. */
export default function SpeakableTitle({ text }) {
  const { t, lang } = useI18n();
  const { supported, speaking, speak, stop } = useSpeech(lang);

  if (!supported) return <h1 className="detail__title">{text}</h1>;

  const toggle = () => (speaking ? stop() : speak(text));

  return (
    <div className="detail__title-row">
      {/* Mouse convenience; the button below is the accessible control. */}
      <h1 className="detail__title detail__title--speakable" onClick={toggle}>
        {text}
      </h1>
      <button
        type="button"
        className="speak-button"
        data-speaking={speaking || undefined}
        aria-pressed={speaking}
        aria-label={speaking ? t("speech.stop") : t("speech.listen", { name: text })}
        title={speaking ? t("speech.stop") : t("speech.listen", { name: text })}
        onClick={toggle}
      >
        <SpeakerIcon size={22} />
      </button>
    </div>
  );
}
