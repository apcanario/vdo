import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep house, Hook: a two-bar call (bar 1) and response (bar 2), short notes, well over 40% rest. */
export default {
  order: 13,
  name: "Offbeat",
  vibes: ["deepHouse"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[4, 1], [7, 1, 1], [10, 1], [14, 2], [16, 1], [23, 1], [26, 2, 1]]),
} satisfies CellDef;
