import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Synthwave, Hook: eighths in two groups of three. */
export default {
  order: 77,
  name: "Gate",
  vibes: ["synthwave"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 2, 1], [4, 2], [6, 2], [8, 2, 1], [12, 2], [14, 2]]),
} satisfies CellDef;
