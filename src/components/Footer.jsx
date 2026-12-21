import { useCountries } from "../hooks/useCountries";
import { useI18n } from "../i18n/I18nContext";

export default function Footer() {
  const { status, data } = useCountries();
  const { t, date } = useI18n();
  const isLive = data?.source === "live";

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p>
          {t("footer.dataFrom")}{" "}
          <a href="https://restcountries.com" target="_blank" rel="noopener noreferrer">
            REST Countries v5
          </a>
        </p>
        {status === "success" && (
          <p className="source-badge" data-live={isLive}>
            <span className="source-badge__dot" aria-hidden="true" />
            {isLive ? t("footer.live") : t("footer.snapshot")}
            {data.updatedAt && ` · ${date(data.updatedAt)}`}
          </p>
        )}
      </div>
    </footer>
  );
}
