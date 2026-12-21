import { useI18n } from "../i18n/I18nContext";
import { GridIcon, ListIcon } from "./Icons";

const OPTIONS = [
  { value: "grid", Icon: GridIcon },
  { value: "list", Icon: ListIcon },
];

export default function ViewToggle({ value, onChange }) {
  const { t } = useI18n();
  return (
    <div className="view-toggle" role="group" aria-label={t("view.label")}>
      {OPTIONS.map(({ value: option, Icon }) => (
        <button
          key={option}
          type="button"
          className="view-toggle__option"
          aria-pressed={value === option}
          aria-label={t(`view.${option}`)}
          title={t(`view.${option}`)}
          onClick={() => onChange(option)}
        >
          <Icon size={18} />
        </button>
      ))}
    </div>
  );
}
