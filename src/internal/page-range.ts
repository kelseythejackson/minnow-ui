/**
 * Which pages a pagination shows (pagination.spec.md, decision C): `boundary` pages at each end,
 * `siblings` on each side of the current page, an ellipsis for each gap of two or more pages, and
 * the page itself for a gap of exactly one. Once the total exceeds `2 × boundary + 2 × siblings +
 * 3`, there are always that many items, so the controls don't move as the page changes.
 */

/** A page number, or a gap of two or more pages. */
export type PageRangeItem = number | 'ellipsis';

function range(start: number, end: number): number[] {
  const pages: number[] = [];
  for (let n = start; n <= end; n += 1) pages.push(n);
  return pages;
}

/** `value` as a whole number in `min`…`max`, rounded down; `fallback` when it isn't a number. */
export function clampWhole(value: number, min: number, max: number, fallback: number): number {
  const n = Number.isFinite(value) ? Math.floor(value) : fallback;
  return Math.min(Math.max(n, min), max);
}

/**
 * The items for `page` of `total`, all four already whole numbers in range (`total` ≥ 1, `page`
 * in 1…`total`, `siblings` 0…5, `boundary` 1…5).
 */
export function pageRange(
  page: number,
  total: number,
  siblings: number,
  boundary: number,
): PageRangeItem[] {
  const b = boundary;
  const s = siblings;
  const startPages = range(1, Math.min(b, total));
  const endPages = range(Math.max(total - b + 1, b + 1), total);
  const siblingsStart = Math.max(Math.min(page - s, total - b - 2 * s - 1), b + 2);
  const siblingsEnd = Math.min(
    Math.max(page + s, b + 2 * s + 2),
    endPages.length > 0 ? endPages[0] - 2 : total - 1,
  );
  const items: PageRangeItem[] = [...startPages];
  if (siblingsStart > b + 2) items.push('ellipsis');
  else if (b + 1 < total - b) items.push(b + 1);
  items.push(...range(siblingsStart, siblingsEnd));
  if (siblingsEnd < total - b - 1) items.push('ellipsis');
  else if (total - b > b) items.push(total - b);
  items.push(...endPages);
  return items;
}
