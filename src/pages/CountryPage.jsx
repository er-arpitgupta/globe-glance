import { Link, useLocation, useNavigate, useParams } from "react-router";
import Flag from "../components/Flag";
import CountryDescription from "../components/CountryDescription";
import SpeakableTitle from "../components/SpeakableTitle";
import StatusMessage from "../components/StatusMessage";
import {
  AreaIcon,
  ArrowLeftIcon,
  ChevronRightIcon,
  CompassIcon,
  DensityIcon,
  ExternalLinkIcon,
  PinIcon,
  RefreshIcon,
  UsersIcon,
} from "../components/Icons";
import { useCountries, useCountry } from "../hooks/useCountries";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useI18n } from "../i18n/I18nContext";
import { getCapitalNames } from "../utils/countries";

const MEMBERSHIPS = [
  "un",
  "eu",
  "eurozone",
  "schengen",
  "nato",
  "g7",
  "g20",
  "brics",
  "oecd",
  "opec",
  "commonwealth",
  "asean",
  "african_union",
  "arab_league",
];

const LINKS = ["official", "wikipedia", "google_maps", "open_street_maps"];

function nativeNames(country) {
  const names = Object.values(country.names?.native ?? {}).map((name) => name.common);
  return [...new Set(names)].filter((name) => name !== country.names.common);
}

function Fact({ label, children }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function StatCard({ icon, label, value, hint }) {
  return (
    <div className="stat">
      <span className="stat__icon">{icon}</span>
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      {hint && <span className="stat__hint">{hint}</span>}
    </div>
  );
}

function BackButton() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  // Go back when we arrived from inside the app (keeps filters + scroll), else go home.
  const canGoBack = location.key !== "default";

  return (
    <button
      type="button"
      className="back-button"
      onClick={() => (canGoBack ? navigate(-1) : navigate("/"))}
    >
      <ArrowLeftIcon size={18} className="flip-rtl" />
      {t("detail.back")}
    </button>
  );
}

function DetailSkeleton() {
  const { t } = useI18n();
  return (
    <div className="detail" aria-busy="true" aria-label={t("loading.country")}>
      <div className="detail__hero">
        <div className="detail__flag skeleton" />
        <div className="detail__intro">
          <div className="skeleton skeleton--text" style={{ width: 120 }} />
          <div className="skeleton skeleton--heading" />
          <div className="skeleton skeleton--text" style={{ width: "60%" }} />
          <div className="skeleton skeleton--text" style={{ width: "90%" }} />
          <div className="skeleton skeleton--text" style={{ width: "80%" }} />
        </div>
      </div>
      <div className="stats">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="stat skeleton" style={{ minHeight: 112 }} />
        ))}
      </div>
    </div>
  );
}

export default function CountryPage() {
  const { slug } = useParams();
  const { status, data, retry } = useCountry(slug);
  const { data: list } = useCountries();
  const { t, names, number, compact, list: join, capitalize, lang } = useI18n();
  const country = data?.country;
  const displayName = country
    ? names.country({ name: country.names.common, alpha2: country.codes?.alpha_2 })
    : "";

  useDocumentTitle(status === "success" ? displayName || t("notFound.countryTitle") : "");

  if (status === "loading") {
    return (
      <div className="container page">
        <BackButton />
        <DetailSkeleton />
      </div>
    );
  }

  if (status === "error" || !country) {
    return (
      <div className="container page">
        <BackButton />
        {status === "error" ? (
          <StatusMessage
            icon={<RefreshIcon size={28} />}
            title={t("error.countryTitle")}
            action={
              <button type="button" className="button" onClick={retry}>
                {t("error.retry")}
              </button>
            }
          >
            {t("error.text")}
          </StatusMessage>
        ) : (
          <StatusMessage
            icon={<CompassIcon size={28} />}
            title={t("notFound.countryTitle")}
            action={
              <Link to="/" className="button">
                {t("notFound.browse")}
              </Link>
            }
          >
            {t("notFound.countryText", { slug })}
          </StatusMessage>
        )}
      </div>
    );
  }

  const byCode = new Map((list?.countries ?? []).map((item) => [item.alpha3, item]));
  const borders = (country.borders ?? [])
    .map((code) => byCode.get(code) ?? { alpha3: code, name: code, slug: null })
    .map((border) => ({ ...border, displayName: names.country(border) }));
  const capitals = names.capitals(country.codes?.alpha_3, getCapitalNames(country));
  const area = country.area?.kilometers;
  const density = area ? country.population / area : NaN;
  const officialName = names.official(country);
  const natives = nativeNames(country).filter((name) => name !== displayName && name !== officialName);
  const demonyms = country.demonyms ?? {};
  const demonym = (lang === "fr" && demonyms.fra?.m) || demonyms.eng?.m || demonyms.eng?.f;
  const memberships = MEMBERSHIPS.filter((key) => country.memberships?.[key]);
  const links = LINKS.filter((key) => country.links?.[key]);
  const cls = country.classification ?? {};
  const tags = [
    cls.un_member && t("tag.unMember"),
    cls.sovereign && !cls.dependency && t("tag.sovereign"),
    cls.dependency && t("tag.dependency"),
    cls.disputed && t("tag.disputed"),
    country.landlocked && t("tag.landlocked"),
  ].filter(Boolean);
  const flagAlt = country.flag?.description || displayName;
  const description = country.descriptions?.long || country.descriptions?.short;
  const valueOrDash = (value) => (value ? t(`value.${value}`) : "—");

  return (
    <div className="container page">
      <nav className="breadcrumbs" aria-label={t("detail.breadcrumb")}>
        <BackButton />
        <ol>
          <li>
            <Link to="/">{t("detail.allCountries")}</Link>
          </li>
          {country.region && (
            <li>
              <ChevronRightIcon size={14} className="flip-rtl" />
              <Link to={`/?region=${encodeURIComponent(country.region)}`}>{names.geo(country.region)}</Link>
            </li>
          )}
          <li aria-current="page">
            <ChevronRightIcon size={14} className="flip-rtl" />
            {displayName}
          </li>
        </ol>
      </nav>

      <article className="detail">
        <header className="detail__hero">
          <Flag
            className="detail__flag"
            src={country.flag?.url_svg}
            emoji={country.flag?.emoji}
            alt={flagAlt}
            eager
          />
          <div className="detail__intro">
            <p className="eyebrow">
              {[names.geo(country.subregion), names.geo(country.region)].filter(Boolean).join(" · ") ||
                t("detail.territory")}
            </p>
            <SpeakableTitle text={displayName} />
            {officialName !== displayName && <p className="detail__official">{officialName}</p>}
            {natives.length > 0 && <p className="detail__native">{natives.join(" · ")}</p>}
            {tags.length > 0 && (
              <ul className="tags">
                {tags.map((tag) => (
                  <li key={tag} className="tag">
                    {tag}
                  </li>
                ))}
              </ul>
            )}
            <CountryDescription key={`${slug}-${lang}`} text={description} wikipediaUrl={country.links?.wikipedia} />
          </div>
        </header>

        <section className="stats" aria-label={t("stats.label")}>
          <StatCard
            icon={<UsersIcon />}
            label={t("field.population")}
            value={compact(country.population)}
            hint={number(country.population)}
          />
          <StatCard
            icon={<AreaIcon />}
            label={t("stats.area")}
            value={`${compact(area)} km²`}
            hint={`${number(area)} km²`}
          />
          <StatCard
            icon={<DensityIcon />}
            label={t("stats.density")}
            value={Number.isFinite(density) ? `${number(Math.round(density))} /km²` : "—"}
            hint={t("stats.densityHint")}
          />
          <StatCard
            icon={<PinIcon />}
            label={capitals.length > 1 ? t("stats.capitals") : t("field.capital")}
            value={join(capitals, t("common.none"))}
            hint={country.government_type || undefined}
          />
        </section>

        <div className="panels">
          <section className="panel">
            <h2 className="panel__title">{t("geo.title")}</h2>
            <dl className="facts">
              <Fact label={t("field.region")}>{names.geo(country.region) || "—"}</Fact>
              <Fact label={t("geo.subregion")}>{names.geo(country.subregion) || "—"}</Fact>
              <Fact label={t("geo.continents")}>{join(country.continents?.map(names.geo))}</Fact>
              <Fact label={t("geo.landlocked")}>
                {country.landlocked ? t("common.yes") : t("common.no")}
              </Fact>
              <Fact label={t("geo.timezones")}>
                <span dir="ltr">{join(country.timezones)}</span>
              </Fact>
              {country.coordinates && (
                <Fact label={t("geo.coordinates")}>
                  <span dir="ltr">
                    {number(country.coordinates.lat, 2)}°, {number(country.coordinates.lng, 2)}°
                  </span>
                </Fact>
              )}
            </dl>
          </section>

          <section className="panel">
            <h2 className="panel__title">{t("people.title")}</h2>
            <dl className="facts">
              <Fact label={t("people.languages")}>
                {join(country.languages?.map((language) => capitalize(names.language(language))))}
              </Fact>
              <Fact label={t("people.demonym")}>{demonym || "—"}</Fact>
              <Fact label={t("people.currencies")}>
                {join(
                  country.currencies?.map(
                    (currency) =>
                      `${capitalize(names.currency(currency.code, currency.name))}${
                        currency.symbol ? ` (${currency.symbol})` : ""
                      } · ${currency.code}`
                  )
                )}
              </Fact>
              <Fact label={t("people.weekStart")}>
                {country.date?.start_of_week ? names.weekday(country.date.start_of_week) : "—"}
              </Fact>
              <Fact label={t("people.driving")}>{valueOrDash(country.cars?.driving_side)}</Fact>
              <Fact label={t("people.measurement")}>
                {valueOrDash(country.units?.measurement_system)}
              </Fact>
            </dl>
          </section>

          <section className="panel">
            <h2 className="panel__title">{t("codes.title")}</h2>
            <dl className="facts">
              <Fact label={t("codes.alpha2")}>{country.codes?.alpha_2 || "—"}</Fact>
              <Fact label={t("codes.alpha3")}>{country.codes?.alpha_3 || "—"}</Fact>
              <Fact label={t("codes.numeric")}>{country.codes?.ccn3 || "—"}</Fact>
              <Fact label={t("codes.ioc")}>{country.codes?.cioc || "—"}</Fact>
              <Fact label={t("codes.calling")}>
                <span dir="ltr">{join(country.calling_codes?.map((code) => `+${code}`))}</span>
              </Fact>
              <Fact label={t("codes.tld")}>
                <span dir="ltr">{join(country.tlds)}</span>
              </Fact>
            </dl>
          </section>
        </div>

        <section className="section">
          <h2 className="section__title">{t("borders.title")}</h2>
          {borders.length ? (
            <ul className="borders">
              {borders.map((border) => (
                <li key={border.alpha3}>
                  {border.slug ? (
                    <Link to={`/country/${border.slug}`} className="border-chip">
                      {border.flagSvg && (
                        <img src={border.flagSvg} alt="" loading="lazy" className="border-chip__flag" />
                      )}
                      {border.displayName}
                    </Link>
                  ) : (
                    <span className="border-chip">{border.displayName}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t("borders.none", { name: displayName })}</p>
          )}
        </section>

        {memberships.length > 0 && (
          <section className="section">
            <h2 className="section__title">{t("memberships.title")}</h2>
            <ul className="tags">
              {memberships.map((key) => (
                <li key={key} className="tag tag--accent">
                  {t(`membership.${key}`)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {links.length > 0 && (
          <section className="section">
            <h2 className="section__title">{t("links.title")}</h2>
            <ul className="links">
              {links.map((key) => (
                <li key={key}>
                  <a href={country.links[key]} target="_blank" rel="noopener noreferrer" className="link-card">
                    {t(`links.${key}`)}
                    <ExternalLinkIcon size={16} />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}
