import { useEffect, useState } from "react";

/** Live `window.matchMedia` result, e.g. useMediaQuery("(max-width: 767px)"). */
export function useMediaQuery(query) {
  const get = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);

  useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return undefined;
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

/** Phones: the compact toolbar (list view only, region dropdown). Keep in sync with home.css. */
export const MOBILE_QUERY = "(max-width: 767px)";
