import { Link } from "react-router";
import { useI18n } from "../i18n/I18nContext";
import Flag from "./Flag";

export default function CountryCard({ country, eager }) {
  const { t, number, names, list } = useI18n();
  const displayName = country.displayName || country.name;
  // Non-English UIs show the English name as a secondary line for recognisability.
  const subtitle = displayName !== country.name ? country.name : country.officialName;

  return (
    <Link to={`/country/${country.slug}`} className="card">
      <div className="card__media">
        <Flag src={country.flagSvg} emoji={country.flagEmoji} alt="" eager={eager} />
      </div>
      <div className="card__body">
        <h2 className="card__title">{displayName}</h2>
        {subtitle !== displayName && (
          <p className="card__subtitle" lang={subtitle === country.name ? "en" : undefined}>
            {subtitle}
          </p>
        )}
        <dl className="card__stats">
          <div>
            <dt>{t("field.population")}</dt>
            <dd>{number(country.population)}</dd>
          </div>
          <div>
            <dt>{t("field.region")}</dt>
            <dd>{names.geo(country.region) || "—"}</dd>
          </div>
          <div>
            <dt>{t("field.capital")}</dt>
            <dd>{list(country.displayCapitals ?? country.capitals, t("common.none"))}</dd>
          </div>
        </dl>
      </div>
    </Link>
  );
}

export function CountryCardSkeleton() {
  return (
    <div className="card card--skeleton" aria-hidden="true">
      <div className="card__media skeleton" />
      <div className="card__body">
        <div className="skeleton skeleton--title" />
        <div className="skeleton skeleton--text" />
        <div className="skeleton skeleton--text" style={{ width: "70%" }} />
        <div className="skeleton skeleton--text" style={{ width: "55%" }} />
      </div>
    </div>
  );
}
