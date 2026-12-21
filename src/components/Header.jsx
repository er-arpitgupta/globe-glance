import { Link } from "react-router";
import { useI18n } from "../i18n/I18nContext";
import { GlobeIcon } from "./Icons";
import LanguageSelect from "./LanguageSelect";
import ThemeSwitcher from "./ThemeSwitcher";

export default function Header() {
  const { t } = useI18n();

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand" aria-label={t("app.home")}>
          <span className="brand__mark">
            <GlobeIcon size={20} />
          </span>
          <span className="brand__text">{t("app.name")}</span>
        </Link>

        <div className="site-header__actions">
          <LanguageSelect />
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
