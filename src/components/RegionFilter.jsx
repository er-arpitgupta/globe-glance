import { useI18n } from "../i18n/I18nContext";
import { REGIONS } from "../utils/countries";

export default function RegionFilter({ selected, onChange, counts }) {
  const { t, number, names } = useI18n();
  const toggle = (region) =>
    onChange(
      selected.includes(region)
        ? selected.filter((item) => item !== region)
        : [...selected, region]
    );

  return (
    <div className="chips" role="group" aria-label={t("filter.label")}>
      <button
        type="button"
        className="chip"
        aria-pressed={selected.length === 0}
        onClick={() => onChange([])}
      >
        {t("filter.all")}
      </button>
      {REGIONS.map((region) => (
        <button
          key={region}
          type="button"
          className="chip"
          aria-pressed={selected.includes(region)}
          onClick={() => toggle(region)}
        >
          {names.geo(region)}
          {counts?.[region] != null && <span className="chip__count">{number(counts[region])}</span>}
        </button>
      ))}
    </div>
  );
}
