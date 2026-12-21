export const PAGE_SIZE = 20;

const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i);

/**
 * Page buttons to render, e.g. (5, 40) → [1, "start-ellipsis", 4, 5, 6, "end-ellipsis", 40].
 * Always returns the same number of slots once pages exceed it, so the bar never jumps.
 */
export function getPageItems(current, total, siblings = 1) {
  const slots = siblings * 2 + 5;
  if (total <= slots) return range(1, total);

  const left = Math.max(current - siblings, 1);
  const right = Math.min(current + siblings, total);
  const showStartEllipsis = left > 3;
  const showEndEllipsis = right < total - 2;
  const edgeCount = siblings * 2 + 3;

  if (!showStartEllipsis) return [...range(1, edgeCount), "end-ellipsis", total];
  if (!showEndEllipsis) return [1, "start-ellipsis", ...range(total - edgeCount + 1, total)];
  return [1, "start-ellipsis", ...range(left, right), "end-ellipsis", total];
}

export const clampPage = (page, total) => Math.min(Math.max(1, Number.parseInt(page, 10) || 1), Math.max(1, total));
