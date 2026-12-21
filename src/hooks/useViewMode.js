import { useCallback, useState } from "react";

const STORAGE_KEY = "view";
const VIEWS = ["grid", "list"];

/** Persisted grid / list preference for the home page. */
export function useViewMode() {
  const [view, setViewState] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return VIEWS.includes(stored) ? stored : "grid";
    } catch {
      return "grid";
    }
  });

  const setView = useCallback((next) => {
    if (!VIEWS.includes(next)) return;
    setViewState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Persisting is best-effort.
    }
  }, []);

  return [view, setView];
}
