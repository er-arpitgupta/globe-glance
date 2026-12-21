import { useI18n } from "../i18n/I18nContext";
import { LANGUAGES } from "../i18n/languages";
import { LanguagesIcon } from "./Icons";
import Listbox from "./Listbox";

export default function LanguageSelect() {
  const { lang, setLanguage, t, capitalize } = useI18n();
  let displayNames = null;
  try {
    displayNames = new Intl.DisplayNames([lang], { type: "language" });
  } catch {
    // Older browsers: options simply show the native name.
  }

  const options = LANGUAGES.map((language) => {
    // Hint shows the language name in the current UI language, e.g. "Deutsch · German".
    const localized = capitalize(displayNames?.of(language.code) ?? language.name);
    return {
      value: language.code,
      label: language.name,
      lang: language.code,
      hint: localized !== language.name ? localized : undefined,
      icon: <span className="lang-code">{language.code.toUpperCase()}</span>,
    };
  });

  return (
    <Listbox
      className="select--lang"
      menuClassName="select__menu--lang"
      options={options}
      value={lang}
      onChange={setLanguage}
      label={t("header.language")}
      showLabel={false}
      leadingIcon={<LanguagesIcon size={16} />}
      renderValue={(option) => (
        <>
          <span className="lang-name">{option.label}</span>
          <span className="lang-short" aria-hidden="true">
            {option.value.toUpperCase()}
          </span>
        </>
      )}
    />
  );
}
