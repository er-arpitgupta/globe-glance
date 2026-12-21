import { useI18n } from "../i18n/I18nContext";
import { SORT_OPTIONS } from "../utils/countries";
import { AlphabetIcon, AreaIcon, SortIcon, UsersIcon } from "./Icons";
import Listbox from "./Listbox";

const OPTION_ICONS = { name: AlphabetIcon, population: UsersIcon, area: AreaIcon };

export default function SortSelect({ value, onChange }) {
  const { t } = useI18n();
  const options = SORT_OPTIONS.map((option) => {
    const Icon = OPTION_ICONS[option.split("-")[0]];
    return { value: option, label: t(`sort.${option}`), icon: <Icon size={16} /> };
  });

  return (
    <Listbox
      className="select--sort"
      options={options}
      value={value}
      onChange={onChange}
      label={t("sort.label")}
      leadingIcon={<SortIcon size={16} />}
    />
  );
}
