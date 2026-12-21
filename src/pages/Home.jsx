import { useEffect, useMemo, useRef } from "react";
import { useNavigationType, useSearchParams } from "react-router";
import CountryCard, { CountryCardSkeleton } from "../components/CountryCard";
import CountryList, { CountryListSkeleton } from "../components/CountryList";
import Pagination from "../components/Pagination";
import RegionFilter from "../components/RegionFilter";
import RegionSelect from "../components/RegionSelect";
import SearchBar from "../components/SearchBar";
import SortSelect from "../components/SortSelect";
import StatusMessage from "../components/StatusMessage";
import ViewToggle from "../components/ViewToggle";
import { CloseIcon, CompassIcon, RefreshIcon } from "../components/Icons";
import { useCountries } from "../hooks/useCountries";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { MOBILE_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import { useViewMode } from "../hooks/useViewMode";
import { useI18n } from "../i18n/I18nContext";
import { DEFAULT_SORT, REGIONS, SORT_OPTIONS, filterAndSort, matchesSearch } from "../utils/countries";
import { PAGE_SIZE, clampPage } from "../utils/pagination";

function useFilters() {
  const [params, setParams] = useSearchParams();

  const query = params.get("q") ?? "";
  const regions = (params.get("region") ?? "")
    .split(",")
    .filter((region) => REGIONS.includes(region));
  const sortParam = params.get("sort");
  const sort = SORT_OPTIONS.includes(sortParam) ? sortParam : DEFAULT_SORT;
  const pageParam = params.get("page");

  // Any filter or sort change starts again from the first page.
  const update = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete("page");
        return next;
      },
      { replace: true, preventScrollReset: true }
    );

  return {
    query,
    regions,
    sort,
    pageParam,
    setQuery: (value) => update("q", value),
    setRegions: (value) => update("region", value.join(",")),
    setSort: (value) => update("sort", value === DEFAULT_SORT ? "" : value),
    reset: () => setParams({}, { replace: true }),
  };
}

/** Bring the results back into view when the user picks another page. */
function useScrollToResultsOnPageChange(page, targetRef) {
  const navigationType = useNavigationType();
  const previous = useRef(page);
  useEffect(() => {
    if (previous.current === page) return;
    previous.current = page;
    const target = targetRef.current;
    // Back/forward (POP) keeps the browser's restored position.
    if (navigationType === "PUSH" && target && target.getBoundingClientRect().top < 0) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [page, navigationType, targetRef]);
}

export default function Home() {
  useDocumentTitle();
  const { t, lang, names, number, list } = useI18n();
  const { status, data, retry } = useCountries();
  const { query, regions, sort, pageParam, setQuery, setRegions, setSort, reset } = useFilters();
  const [preferredView, setView] = useViewMode();
  const isMobile = useMediaQuery(MOBILE_QUERY);
  // Phones always use the compact list; the grid/list preference applies to larger screens.
  const view = isMobile ? "list" : preferredView;
  const toolbarRef = useRef(null);

  const countries = useMemo(
    () =>
      (data?.countries ?? []).map((country) => ({
        ...country,
        displayName: names.country(country),
        displayCapitals: names.capitals(country.alpha3, country.capitals),
      })),
    [data, names]
  );

  const results = useMemo(
    () => filterAndSort(countries, { query, regions, sort, locale: lang }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [countries, query, regions.join(), sort, lang]
  );

  const totalPages = Math.ceil(results.length / PAGE_SIZE);
  const page = clampPage(pageParam, totalPages);
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageItems = results.slice(pageStart, pageStart + PAGE_SIZE);
  useScrollToResultsOnPageChange(page, toolbarRef);

  const regionCounts = useMemo(() => {
    const counts = Object.fromEntries(REGIONS.map((region) => [region, 0]));
    countries.forEach((country) => {
      if (country.region in counts && matchesSearch(country, query)) counts[country.region]++;
    });
    return counts;
  }, [countries, query]);

  const hasFilters = Boolean(query || regions.length);
  const total = countries.length;

  return (
    <div className="container page">
      <section className="hero">
        <p className="eyebrow">{t("home.eyebrow")}</p>
        <h1 className="hero__title">
          {t("home.title")} <span className="text-gradient">{t("home.titleHighlight")}</span>
        </h1>
        <p className="hero__lead">
          {t("home.lead", { count: total || 250 })}
        </p>
      </section>

      <section className="toolbar" ref={toolbarRef} aria-label={t("toolbar.label")}>
        <div className="toolbar__row">
          <SearchBar value={query} onChange={setQuery} />
          {isMobile ? (
            <RegionSelect
              selected={regions}
              onChange={setRegions}
              counts={status === "success" ? regionCounts : undefined}
            />
          ) : (
            <ViewToggle value={view} onChange={setView} />
          )}
          <SortSelect value={sort} onChange={setSort} />
        </div>
        {!isMobile && (
          <RegionFilter
            selected={regions}
            onChange={setRegions}
            counts={status === "success" ? regionCounts : undefined}
          />
        )}
      </section>

      {status === "success" && (
        <div className="results-meta">
          <p aria-live="polite">
            {results.length > 0 &&
              t("results.showing", {
                count: results.length,
                from: <strong>{number(pageStart + 1)}</strong>,
                to: <strong>{number(pageStart + pageItems.length)}</strong>,
                total: results.length,
              })}
          </p>
          {hasFilters && (
            <button type="button" className="clear-filters" onClick={reset}>
              <CloseIcon size={14} />
              {t("results.clear")}
            </button>
          )}
        </div>
      )}

      {status === "loading" &&
        (view === "list" ? (
          <div aria-busy="true" aria-label={t("loading.countries")}>
            <CountryListSkeleton />
          </div>
        ) : (
          <div className="grid" aria-busy="true" aria-label={t("loading.countries")}>
            {Array.from({ length: 12 }, (_, i) => (
              <CountryCardSkeleton key={i} />
            ))}
          </div>
        ))}

      {status === "error" && (
        <StatusMessage
          icon={<RefreshIcon size={28} />}
          title={t("error.listTitle")}
          action={
            <button type="button" className="button" onClick={retry}>
              {t("error.retry")}
            </button>
          }
        >
          {t("error.text")}
        </StatusMessage>
      )}

      {status === "success" &&
        (results.length ? (
          <>
            {view === "list" ? (
              <CountryList countries={pageItems} />
            ) : (
              <div className="grid">
                {pageItems.map((country, index) => (
                  <CountryCard key={country.slug} country={country} eager={index < 8} />
                ))}
              </div>
            )}
            <Pagination page={page} totalPages={totalPages} />
          </>
        ) : (
          <StatusMessage
            icon={<CompassIcon size={28} />}
            title={t("empty.title")}
            action={
              <button type="button" className="button" onClick={reset}>
                {t("results.clear")}
              </button>
            }
          >
            {regions.length
              ? t("empty.textRegions", { query, regions: list(regions.map(names.geo)) })
              : t("empty.text", { query })}
          </StatusMessage>
        ))}
    </div>
  );
}
