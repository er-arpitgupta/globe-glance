import { Link, useSearchParams } from "react-router";
import { useI18n } from "../i18n/I18nContext";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { getPageItems } from "../utils/pagination";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

export default function Pagination({ page, totalPages }) {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const compact = useMediaQuery("(max-width: 639px)");

  if (totalPages <= 1) return null;

  const digits = Math.max(2, String(totalPages).length);
  const pad = (n) => String(n).padStart(digits, "0");
  const hrefFor = (target) => {
    const next = new URLSearchParams(params);
    if (target > 1) next.set("page", String(target));
    else next.delete("page");
    const search = next.toString();
    return { search: search ? `?${search}` : "" };
  };

  const step = (target, label, icon, modifier) => {
    const disabled = target < 1 || target > totalPages;
    const content = (
      <>
        {modifier === "prev" && icon}
        <span className="pagination__step-label">{label}</span>
        {modifier === "next" && icon}
      </>
    );
    return disabled ? (
      <span className={`pagination__step pagination__step--${modifier}`} aria-disabled="true">
        {content}
      </span>
    ) : (
      <Link
        to={hrefFor(target)}
        preventScrollReset
        className={`pagination__step pagination__step--${modifier}`}
        aria-label={label}
        rel={modifier}
      >
        {content}
      </Link>
    );
  };

  return (
    <nav className="pagination" aria-label={t("pagination.label")}>
      {step(page - 1, t("pagination.previous"), <ChevronLeftIcon size={18} className="flip-rtl" />, "prev")}

      <ol className="pagination__pages">
        {getPageItems(page, totalPages, compact ? 0 : 1).map((item) =>
          typeof item === "number" ? (
            <li key={item}>
              <Link
                to={hrefFor(item)}
                preventScrollReset
                className="pagination__page"
                aria-current={item === page ? "page" : undefined}
                aria-label={t("pagination.page", { page: item })}
              >
                {pad(item)}
              </Link>
            </li>
          ) : (
            <li key={item} className="pagination__ellipsis" aria-hidden="true">
              …
            </li>
          )
        )}
      </ol>

      {step(page + 1, t("pagination.next"), <ChevronRightIcon size={18} className="flip-rtl" />, "next")}
    </nav>
  );
}
