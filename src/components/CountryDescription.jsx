import { useState } from "react";
import { useI18n } from "../i18n/I18nContext";
import { useLocalizedDescription } from "../hooks/useLocalizedDescription";
import { ExternalLinkIcon } from "./Icons";

export default function CountryDescription({ text, wikipediaUrl }) {
  const { t, lang, dir } = useI18n();
  const localized = useLocalizedDescription(text, lang, wikipediaUrl);
  const [showOriginal, setShowOriginal] = useState(false);

  if (!text) return null;

  const isLoading = localized?.status === "loading";
  const hasLocalized = localized?.status === "done" && localized.source !== "original";
  const useLocalized = hasLocalized && !showOriginal;

  // The English original is always readable right away; the translation replaces it when ready.
  return (
    <div className="detail__description" aria-busy={isLoading || undefined}>
      <p
        className={isLoading ? "description-text description-text--pending" : "description-text"}
        lang={useLocalized ? lang : "en"}
        dir={useLocalized ? dir : "ltr"}
      >
        {useLocalized ? localized.text : text}
      </p>

      {isLoading && (
        <p className="description-meta" role="status">
          <span className="description-spinner" aria-hidden="true" />
          {t("description.loading")}
        </p>
      )}

      {hasLocalized && (
        <p className="description-meta">
          {localized.source === "wikipedia" ? (
            <a href={localized.url} target="_blank" rel="noopener noreferrer">
              {t("description.wikipedia")}
              <ExternalLinkIcon size={12} />
            </a>
          ) : (
            <span>{t("description.translated")}</span>
          )}
          <span aria-hidden="true">·</span>
          <button type="button" className="link-button" onClick={() => setShowOriginal((value) => !value)}>
            {showOriginal ? t("description.showTranslation") : t("description.showOriginal")}
          </button>
        </p>
      )}
    </div>
  );
}
