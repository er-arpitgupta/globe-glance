// Number formatting that always groups digits in thousands (million / billion)
// rather than locale-specific systems such as lakh / crore (en-IN, hi).
// Separators still follow the language (e.g. 1.234.567 in German).

const COMPACT_UNITS = {
  en: ["{n}K", "{n}M", "{n}B", "{n}T"],
  es: ["{n} mil", "{n} M", "{n} mil M", "{n} B"],
  fr: ["{n} k", "{n} M", "{n} Md", "{n} Bn"],
  de: ["{n} Tsd.", "{n} Mio.", "{n} Mrd.", "{n} Bio."],
  pt: ["{n} mil", "{n} mi", "{n} bi", "{n} tri"],
  it: ["{n}k", "{n} Mln", "{n} Mrd", "{n} Bln"],
  nl: ["{n}K", "{n} mln", "{n} mld", "{n} bln"],
  pl: ["{n} tys.", "{n} mln", "{n} mld", "{n} bln"],
  ru: ["{n} тыс.", "{n} млн", "{n} млрд", "{n} трлн"],
  tr: ["{n} B", "{n} Mn", "{n} Mr", "{n} Tn"],
  ar: ["{n} ألف", "{n} مليون", "{n} مليار", "{n} تريليون"],
  hi: ["{n} हज़ार", "{n} मिलियन", "{n} बिलियन", "{n} ट्रिलियन"],
  zh: ["{n}千", "{n}百万", "{n}十亿", "{n}万亿"],
  ja: ["{n}千", "{n}百万", "{n}十億", "{n}兆"],
  ko: ["{n}천", "{n}백만", "{n}십억", "{n}조"],
  id: ["{n} rb", "{n} jt", "{n} M", "{n} T"],
};

const separatorCache = new Map();

function getSeparators(lang) {
  if (!separatorCache.has(lang)) {
    const parts = new Intl.NumberFormat(`${lang}-u-nu-latn`).formatToParts(1234567.5);
    separatorCache.set(lang, {
      group: parts.find((part) => part.type === "group")?.value ?? ",",
      decimal: parts.find((part) => part.type === "decimal")?.value ?? ".",
    });
  }
  return separatorCache.get(lang);
}

/** 83298787 → "83,298,787" (en, hi), "83.298.787" (de), "83 298 787" (fr). */
export function formatNumber(value, lang = "en", maximumFractionDigits = 0) {
  if (!Number.isFinite(value)) return "—";
  const { group, decimal } = getSeparators(lang);
  return new Intl.NumberFormat("en-US", { maximumFractionDigits })
    .format(value)
    .replace(/[,.]/g, (char) => (char === "," ? "\u0000" : decimal))
    .replace(/\u0000/g, group);
}

/** 1428627663 → "1.4B" (en), "1,4 Mrd." (de), "1.4 बिलियन" (hi). */
export function formatCompact(value, lang = "en") {
  if (!Number.isFinite(value)) return "—";
  const units = COMPACT_UNITS[lang] ?? COMPACT_UNITS.en;
  const round = (n) => Math.round(n * 10) / 10;

  let index = Math.min(Math.floor(Math.log10(Math.abs(value) || 1) / 3), units.length) - 1;
  if (index < 0) return formatNumber(value, lang, 1);
  // Rounding can reach the next unit, e.g. 999,950 → "1M" instead of "1000K".
  if (Math.abs(round(value / 1000 ** (index + 1))) >= 1000 && index < units.length - 1) index++;

  return units[index].replace("{n}", formatNumber(round(value / 1000 ** (index + 1)), lang, 1));
}
