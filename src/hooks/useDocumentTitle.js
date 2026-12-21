import { useEffect } from "react";
import { useI18n } from "../i18n/I18nContext";

export function useDocumentTitle(title) {
  const { t } = useI18n();
  const siteName = t("app.name");
  const tagline = t("app.tagline");

  useEffect(() => {
    document.title = title ? `${title} · ${siteName}` : `${siteName} · ${tagline}`;
  }, [title, siteName, tagline]);
}
