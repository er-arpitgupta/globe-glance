import { THEME_PREFERENCES, useTheme } from "../context/ThemeContext";
import { useI18n } from "../i18n/I18nContext";
import { MonitorIcon, MoonIcon, SunIcon } from "./Icons";

const ICONS = { light: SunIcon, dark: MoonIcon, system: MonitorIcon };

export default function ThemeSwitcher() {
  const { preference, setPreference } = useTheme();
  const { t } = useI18n();

  return (
    <div className="segmented" role="group" aria-label={t("theme.label")}>
      {THEME_PREFERENCES.map((option) => {
        const Icon = ICONS[option];
        const label = t(`theme.${option}`);
        return (
          <button
            key={option}
            type="button"
            className="segmented__option"
            aria-pressed={preference === option}
            aria-label={label}
            title={label}
            onClick={() => setPreference(option)}
          >
            <Icon size={16} />
          </button>
        );
      })}
    </div>
  );
}
