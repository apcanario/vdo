import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Synthwave, Hook: a full bar of eighths. */
export default {
  order: 80,
  name: "Eight",
  vibes: ["synthwave"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 2, 1], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]]),
} satisfies CellDef;
