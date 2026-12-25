import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Synthwave, Hook: seven straight eighths. */
export default {
  order: 75,
  name: "Run",
  vibes: ["synthwave"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 2, 1], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2]]),
} satisfies CellDef;
