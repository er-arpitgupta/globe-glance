import { useCallback, useEffect, useState } from "react";
import { getCountries, getCountry } from "../api/countries";

function useAsync(load, deps) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    load()
      .then((data) => active && setState({ status: "success", data }))
      .catch((error) => active && setState({ status: "error", error }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

export const useCountries = () => useAsync(getCountries, []);

export const useCountry = (slug) => useAsync(() => getCountry(slug), [slug]);
