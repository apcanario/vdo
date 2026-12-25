import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep house, Hook: a two-bar call (bar 1) and response (bar 2), short notes, well over 40% rest. */
export default {
  order: 9,
  name: "Late call",
  vibes: ["deepHouse"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[2, 1, 1], [5, 1], [8, 2], [18, 1], [21, 1], [24, 3]]),
} satisfies CellDef;
