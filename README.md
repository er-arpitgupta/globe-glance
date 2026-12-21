# GlobeGlance — Where in the world?

Explore every country and territory in the world: search, filter by region, sort by name,
population or area, and open rich detail pages (population, area, density, capitals, languages,
currencies, codes, borders, memberships and more) — in 16 languages, including right-to-left
Arabic.

**Live app:** [globeglance.netlify.app](https://globeglance.netlify.app) (Netlify)

Data comes from the [REST Countries v5 API](https://restcountries.com/docs/countries), with a
bundled offline snapshot of all 254 countries as a fallback.

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Data strategy](#data-strategy)
- [Languages](#languages)
- [Deployment](#deployment)
- [License](#license)

---

## Features

| Feature | What it does | Implemented in |
| --- | --- | --- |
| Country list | Responsive grid of country cards with flag, population, region and capital | `src/pages/Home.jsx`, `src/components/CountryList.jsx`, `src/components/CountryCard.jsx`, `src/components/Flag.jsx` |
| Search | Accent-insensitive search by localised, common or official name, capital or ISO code; press `/` to focus | `src/components/SearchBar.jsx`, `src/utils/countries.js` |
| Region filter | Multi-region chips with live counts (desktop) or a multi-select dropdown (phones) | `src/components/RegionFilter.jsx`, `src/components/RegionSelect.jsx`, `src/utils/countries.js` |
| Sorting | Six sort orders; name sorting follows the selected language's alphabet | `src/components/SortSelect.jsx`, `src/utils/countries.js` |
| Accessible dropdowns | One custom listbox (arrows, Home/End, type-to-jump, Enter, Escape) shared by the sort, region and language pickers; menus stay inside the viewport down to 320 px | `src/components/Listbox.jsx`, `src/styles/dropdown.css` |
| Grid / list view | Toggle remembered in `localStorage`; the list view shows more data per country; phones (≤ 767 px) always use the compact list | `src/components/ViewToggle.jsx`, `src/hooks/useViewMode.js`, `src/hooks/useMediaQuery.js` |
| Pagination | 20 countries per page; page, filters and sort live in the URL (shareable, Back/Forward work); filter changes return to page 1 | `src/components/Pagination.jsx`, `src/utils/pagination.js`, `src/pages/Home.jsx` |
| Country detail page | Names, flag, population, area, density, capitals, languages, currencies, codes, borders (linked), memberships and map links | `src/pages/CountryPage.jsx`, `src/styles/detail.css` |
| Localised descriptions | English description translated on-device (browser Translator API), else Wikipedia's summary in that language, else English; "Show original" toggle | `src/components/CountryDescription.jsx`, `src/hooks/useLocalizedDescription.js` |
| Text-to-speech | Speaker button (or the country name) pronounces the name in the selected language with the Web Speech API | `src/components/SpeakableTitle.jsx`, `src/hooks/useSpeech.js` |
| Data loading | Cache → live API → offline snapshot, with a 30-minute cool-down after failures; the footer shows *Live data* or *Offline snapshot* | `src/api/countries.js`, `src/hooks/useCountries.js`, `src/data/countries.json`, `src/components/Footer.jsx` |
| Light / dark / system theme | Remembered and applied before the first paint, so there is no flash | `src/context/ThemeContext.jsx`, `src/components/ThemeSwitcher.jsx`, `index.html` |
| Internationalisation | 16 UI languages, RTL Arabic, localised names, numbers, regions and capitals | `src/i18n/`, `src/components/LanguageSelect.jsx` |
| Page titles | Per-page document titles | `src/hooks/useDocumentTitle.js` |
| Loading, empty, error and 404 states | Skeleton loaders, empty results, API errors, unknown countries and routes, crash fallback | `src/components/StatusMessage.jsx`, `src/pages/NotFound.jsx` |
| Sticky toolbar | Search, view and sort stay visible; a compact bar docked under the header on mobile | `src/styles/home.css` |
| Accessibility | Skip link, visible focus, ARIA states, reduced-motion support | `src/App.jsx`, `src/styles/base.css`, components |
| Self-hosted fonts | Inter, Plus Jakarta Sans, Noto Sans Arabic and Noto Sans Devanagari (work offline); CJK uses system fonts | `src/main.jsx` |
| Link previews | Open Graph and Twitter Card tags with a 1200×630 preview card | `index.html`, `public/og-image.png` |
| Unit tests | Search/filter/sort, pagination, i18n parity, speech and description fallbacks | `src/**/*.test.js` |

---

## Tech stack

| Area | Technology |
| --- | --- |
| Language | JavaScript (ES modules, JSX) |
| UI library | React 18 |
| Routing | React Router 7 (`/`, `/country/:slug`, 404) |
| Build tool / dev server | Parcel 2 (zero-config) |
| Styling | Plain CSS with design tokens (`src/styles/tokens.css`) |
| Data source | REST Countries v5 API + bundled JSON snapshot |
| Tests | Node.js built-in test runner (`node --test`) |
| Hosting | Netlify |

### Libraries and what they are used for

| Library | Used for | Where |
| --- | --- | --- |
| `react`, `react-dom` | UI rendering, context (theme, i18n) and hooks | `src/main.jsx`, `src/App.jsx`, `src/components/`, `src/pages/` |
| `react-router` | Routing, links, URL search params for filters/sort/page | `src/main.jsx`, `src/pages/Home.jsx`, `src/components/Pagination.jsx` |
| `@fontsource-variable/inter`, `plus-jakarta-sans`, `noto-sans-arabic`, `noto-sans-devanagari` | Self-hosted variable fonts (Latin, Arabic, Devanagari) | `src/main.jsx`, `src/styles/tokens.css` |
| `parcel` | Dev server, bundling, code-splitting of language chunks and the snapshot | `package.json` |
| `process` | Browser polyfill Parcel uses for `process.env.RESTCOUNTRIES_API_KEY` | `src/api/countries.js` |

Browser APIs: `Intl` (DisplayNames, NumberFormat, Collator), Web Speech, Translator API,
`matchMedia`, `localStorage`.

---

## Project structure

```
globe-glance/
├── public/
│   └── og-image.png              1200×630 link-preview card (copied into dist/ by "postbuild")
├── scripts/
│   ├── fetch-countries.mjs       Downloads the full snapshot into src/data/countries.json
│   ├── generate-geo-names.mjs    CLDR region/subregion names → src/i18n/geoNames.js
│   └── generate-capital-names.mjs Wikidata capital names → src/i18n/capitals/*.json
├── src/
│   ├── main.jsx                  Router, providers and fonts
│   ├── App.jsx                   Layout: skip link, header, outlet, footer
│   ├── api/countries.js          v5 client: cache → live → snapshot
│   ├── assets/favicon.svg
│   ├── components/               CountryCard, CountryList, CountryDescription, Flag, Footer, Header,
│   │                             Icons, LanguageSelect, Listbox, Pagination, RegionFilter,
│   │                             RegionSelect, SearchBar, SortSelect, SpeakableTitle,
│   │                             StatusMessage, ThemeSwitcher, ViewToggle
│   ├── context/ThemeContext.jsx  Light / dark / system theme (persisted)
│   ├── data/countries.json       Offline snapshot (254 countries, every field)
│   ├── hooks/                    useCountries, useDocumentTitle, useLocalizedDescription,
│   │                             useMediaQuery, useSpeech, useViewMode (+ tests)
│   ├── i18n/                     I18nContext, languages, locales/<code>.js, capitals/<code>.json,
│   │                             geoNames.js, numbers.js (+ tests)
│   ├── pages/                    Home, CountryPage, NotFound
│   ├── styles/                   tokens, base, layout, home, card, detail, dropdown, index
│   └── utils/                    countries.js (slug, search, filter, sort), pagination.js (+ tests)
├── index.html                    HTML entry: meta and Open Graph tags, pre-paint theme/language script
├── netlify.toml                  Build, SPA fallback and caching headers
├── .env.example                  Template for the API key
└── package.json
```

---

## Getting started

Requirements: **Node.js 22+** and npm.

```bash
npm install
cp .env.example .env   # optional: add RESTCOUNTRIES_API_KEY
npm start              # dev server with hot reload at http://localhost:1234
```

| Command | What it does |
| --- | --- |
| `npm start` | Development server with hot reload |
| `npm run build` | Production build into `dist/` (then `postbuild` copies `public/` into it) |
| `npm test` | Unit tests (Node's built-in test runner) |
| `npm run snapshot` | Re-download all countries into `src/data/countries.json` (needs the API key) |
| `npm run i18n:geo` | Regenerate region/subregion translations from CLDR |
| `npm run i18n:capitals` | Regenerate capital-city translations from Wikidata |

> **OneDrive / synced folders:** if Parcel crashes with `ENOENT ... unlink`, point its output and
> cache outside the synced folder, e.g.
> `npm start -- --dist-dir %TEMP%\rc-dev --cache-dir %TEMP%\rc-cache`.

---

## Data strategy

The old `restcountries.com/v3.1` API is retired; the app uses **v5**
(`https://api.restcountries.com/countries/v5`), which requires an API key.

1. **Cache** — successful live responses are cached in `localStorage` for 12 hours.
2. **Live API** — with `RESTCOUNTRIES_API_KEY` set, the list is fetched with `response_fields`
   (paginated requests) and each detail page fetches one full record.
3. **Local snapshot** — without a key, or when a request fails or times out, the app lazy-loads
   `src/data/countries.json`, a complete copy of all 254 countries.

After a live failure the API is skipped for 30 minutes, which protects the free-plan quota.

**API key notes**

- The key is inlined into the client bundle at build time. Allow only your hostnames
  (`localhost`, your deploy domain) on the REST Countries [API Keys](https://restcountries.com/api-keys)
  page; otherwise the browser gets `403 origin_not_allowed` and the app uses the snapshot.
- `.env` is git-ignored — never commit real keys. The paid-only `leaders` field is not shown.

---

## Languages

The six UN official languages (Arabic, Chinese, English, French, Russian, Spanish) plus German,
Portuguese, Italian, Dutch, Polish, Turkish, Hindi, Indonesian, Japanese and Korean. Arabic is
rendered right-to-left.

- The initial language comes from the saved choice, then the browser languages, then English.
- UI strings live in `src/i18n/locales/<code>.js`; each language is a lazily loaded chunk.
- Country, language and currency names use `Intl.DisplayNames`. Region names come from CLDR
  (`src/i18n/geoNames.js`) and capitals from Wikidata (`src/i18n/capitals/<code>.json`).
- Numbers group digits in thousands with million/billion units; separators follow the language.

**Adding a language:** add it to `LANGUAGES` in `src/i18n/languages.js`, create
`src/i18n/locales/<code>.js` with every key from `en.js`, add its compact units in `numbers.js`
and a loader in `I18nContext.jsx`, then run `npm run i18n:geo` and `npm run i18n:capitals`.
`npm test` checks that every locale has every key.

---

## Deployment

**Netlify** — live at https://globeglance.netlify.app. `netlify.toml` configures the build
(`npm run build` → `dist`, Node 22), the single-page-app fallback for deep links such as
`/country/india`, and long-term caching for hashed assets.

1. Import the GitHub repository in Netlify (settings come from `netlify.toml`).
2. Optional: add `RESTCOUNTRIES_API_KEY` under *Site settings → Environment variables* and allow
   `globeglance.netlify.app` for that key. Without a key the site uses the offline snapshot.

**Link previews:** the Open Graph tags in `index.html` point at
`https://globeglance.netlify.app/og-image.png`, the project's light thumbnail from the portfolio
(`er-arpitgupta.github.io/src/assets/images/globeglance-light.webp`) scaled to 1200×630. If the
domain changes, update the tags. After changing the tags or the image, refresh LinkedIn's cache
with the [Post Inspector](https://www.linkedin.com/post-inspector/).

---

## License

ISC © Arpit Gupta. Country data © REST Countries; flags from the REST Countries flag CDN.
