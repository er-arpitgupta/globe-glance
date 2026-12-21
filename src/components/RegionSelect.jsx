import { useI18n } from "../i18n/I18nContext";
import { REGIONS } from "../utils/countries";
import { GlobeIcon } from "./Icons";
import Listbox from "./Listbox";

const ALL = "";

/** Compact multi-select region picker used in place of the chip row on phones. */
export default function RegionSelect({ selected, onChange, counts }) {
  const { t, names, number, list } = useI18n();
  const total = counts ? Object.values(counts).reduce((sum, count) => sum + count, 0) : undefined;

  const options = [
    { value: ALL, label: t("filter.all"), badge: total != null ? number(total) : undefined },
    ...REGIONS.map((region) => ({
      value: region,
      label: names.geo(region),
      badge: counts?.[region] != null ? number(counts[region]) : undefined,
    })),
  ];

  const toggle = (region) => {
    if (region === ALL) return onChange([]);
    onChange(selected.includes(region) ? selected.filter((item) => item !== region) : [...selected, region]);
  };

  return (
    <Listbox
      className="select--region"
      options={options}
      value={selected.length ? selected : [ALL]}
      onChange={toggle}
      multiple
      label={t("filter.label")}
      showLabel={false}
      leadingIcon={<GlobeIcon size={16} />}
      renderValue={() => (selected.length ? list(selected.map(names.geo)) : t("filter.all"))}
    />
  );
}
