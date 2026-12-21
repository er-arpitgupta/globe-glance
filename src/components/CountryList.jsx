import { Link } from "react-router";
import { useI18n } from "../i18n/I18nContext";
import Flag from "./Flag";
import { ChevronRightIcon } from "./Icons";

function Cell({ column, label, children }) {
  return (
    <div className={`row__cell row__cell--${column}`}>
      <span className="row__label">{label}</span>
      <span className="row__value">{children}</span>
    </div>
  );
}

function CountryRow({ country, eager }) {
  const { t, number, names, list } = useI18n();
  const displayName = country.displayName || country.name;
  const subtitle = displayName !== country.name ? country.name : country.officialName;
  const languages = list(country.languages?.map((language) => names.language(language)));
  const currencies = list(
    country.currencies?.map((currency) => `${currency.code}${currency.symbol ? ` (${currency.symbol})` : ""}`)
  );

  return (
    <li>
      <Link to={`/country/${country.slug}`} className="row">
        <div className="row__country">
          <span className="row__flag">
            <Flag src={country.flagSvg} emoji={country.flagEmoji} alt="" eager={eager} />
          </span>
          <span className="row__titles">
            <span className="row__name">{displayName}</span>
            {subtitle !== displayName && (
              <span className="row__sub" lang={subtitle === country.name ? "en" : undefined}>
                {subtitle}
              </span>
            )}
          </span>
        </div>
        <Cell column="region" label={t("field.region")}>
          {names.geo(country.region) || "—"}
          {country.subregion && <small>{names.geo(country.subregion)}</small>}
        </Cell>
        <Cell column="capital" label={t("field.capital")}>
          {list(country.displayCapitals ?? country.capitals, t("common.none"))}
        </Cell>
        <Cell column="population" label={t("field.population")}>
          {number(country.population)}
        </Cell>
        <Cell column="area" label={t("stats.area")}>
          {number(country.area)} km²
        </Cell>
        <Cell column="languages" label={t("people.languages")}>
          {languages}
        </Cell>
        <Cell column="currencies" label={t("people.currencies")}>
          {currencies}
        </Cell>
        <ChevronRightIcon size={18} className="row__chevron flip-rtl" />
      </Link>
    </li>
  );
}

export default function CountryList({ countries }) {
  const { t } = useI18n();
  return (
    <div className="list">
      <div className="list__head" aria-hidden="true">
        <span>{t("list.country")}</span>
        <span className="row__cell--region">{t("field.region")}</span>
        <span className="row__cell--capital">{t("field.capital")}</span>
        <span className="row__cell--population">{t("field.population")}</span>
        <span className="row__cell--area">{t("stats.area")}</span>
        <span className="row__cell--languages">{t("people.languages")}</span>
        <span className="row__cell--currencies">{t("people.currencies")}</span>
        <span />
      </div>
      <ul className="list__rows">
        {countries.map((country, index) => (
          <CountryRow key={country.slug} country={country} eager={index < 8} />
        ))}
      </ul>
    </div>
  );
}

export function CountryListSkeleton() {
  return (
    <div className="list" aria-hidden="true">
      <ul className="list__rows">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="row row--skeleton">
            <div className="row__country">
              <span className="row__flag skeleton" />
              <span className="row__titles">
                <span className="skeleton skeleton--text" style={{ width: 140 }} />
                <span className="skeleton skeleton--text" style={{ width: 200 }} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
