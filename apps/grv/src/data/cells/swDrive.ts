import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Synthwave, Hook: eighths with two gaps. */
export default {
  order: 76,
  name: "Drive",
  vibes: ["synthwave"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 2, 1], [2, 2], [6, 2], [8, 2], [10, 2], [14, 2]]),
} satisfies CellDef;
