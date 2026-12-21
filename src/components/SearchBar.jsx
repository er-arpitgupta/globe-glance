import { useEffect, useRef } from "react";
import { useI18n } from "../i18n/I18nContext";
import { CloseIcon, SearchIcon } from "./Icons";

export default function SearchBar({ value, onChange }) {
  const { t } = useI18n();
  const inputRef = useRef(null);

  // "/" focuses search, like many modern web apps.
  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (event.key === "/" && !isTyping && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="search">
      <SearchIcon className="search__icon" size={18} />
      <label htmlFor="country-search" className="visually-hidden">
        {t("search.label")}
      </label>
      <input
        ref={inputRef}
        id="country-search"
        className="search__input"
        type="search"
        placeholder={t("search.placeholder")}
        autoComplete="off"
        spellCheck="false"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onChange("")}
      />
      {value ? (
        <button
          type="button"
          className="search__clear"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          aria-label={t("search.clear")}
        >
          <CloseIcon size={16} />
        </button>
      ) : (
        <kbd className="search__kbd" aria-hidden="true">
          /
        </kbd>
      )}
    </div>
  );
}
