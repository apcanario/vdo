import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Synthwave, Hook: eighths from the second, skipping the third beat. */
export default {
  order: 79,
  name: "Skip",
  vibes: ["synthwave"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[2, 2, 1], [4, 2], [6, 2], [10, 2], [12, 2], [14, 2]]),
} satisfies CellDef;
