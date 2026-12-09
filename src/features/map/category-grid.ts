import type { MapMetadata } from "@/lib/api/contracts";
import { spacing } from "@/theme";

export type Categories = Readonly<MapMetadata["categories"]>;
export const categoryPageSize = 6;
export const categoryPageControlHeight = 48;

const categoryOrder = [
  "beaches",
  "islands",
  "waterfalls",
  "mountain-hikes",
  "coffee",
  "rivers",
  "restaurants",
  "others",
];
const discoveryOrder = [
  "beaches",
  "islands",
  "rivers",
  "waterfalls",
  "mountain-hikes",
  "others",
  "restaurants",
  "coffee",
];

export function orderedCategories(categories: Categories, discovery = false) {
  const order = discovery ? discoveryOrder : categoryOrder;
  const rank = (slug: string) => {
    const index = order.indexOf(slug);
    return index === -1 ? order.length : index;
  };
  if (categories.some((category) => category.displayOrder)) return categories;
  return [...categories].sort((a, b) => rank(a.slug) - rank(b.slug));
}

export function categoryGrid(
  width: number,
  fontScale: number,
  count: number,
  largeTiles: boolean,
  viewportHeight?: number,
  layoutCount = count,
) {
  const frame = Math.min(width, 600);
  const columns = fontScale >= 1.6 ? 1 : 2;
  const inset = largeTiles ? spacing.sm : spacing.page;
  const gap = largeTiles ? spacing.xs + 2 : spacing.sm;
  const tileWidth = (frame - 2 * inset - (columns - 1) * gap) / columns;
  const tileHeight = largeTiles
    ? Math.max(100, tileWidth / (columns === 2 ? 2 : 2.5))
    : Math.max(88, Math.min(110, tileWidth / 1.8));
  const rows = Math.max(1, Math.ceil(layoutCount / columns));
  const fillsViewport = viewportHeight !== undefined;
  const paddingTop = largeTiles ? spacing.sm : spacing.md;
  const paddingBottom = fillsViewport && !largeTiles ? spacing.md : 0;
  const rowHeight = Math.max(
    tileHeight,
    ((viewportHeight ?? 0) - paddingTop - paddingBottom - (rows - 1) * gap) /
      rows,
  );
  const lastTileWidth =
    fillsViewport && columns === 2 && count % 2 === 1
      ? frame - 2 * inset
      : tileWidth;
  return {
    frame,
    tileWidth,
    lastTileWidth,
    rowHeight,
    inset,
    gap,
    paddingTop,
    paddingBottom,
  };
}
