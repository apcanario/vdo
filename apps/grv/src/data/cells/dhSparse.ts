import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep house, Hook: a two-bar call (bar 1) and response (bar 2), short notes, well over 40% rest. */
export default {
  order: 14,
  name: "Sparse",
  vibes: ["deepHouse"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [6, 1], [12, 1], [14, 1], [16, 1], [22, 2], [28, 2]]),
} satisfies CellDef;
