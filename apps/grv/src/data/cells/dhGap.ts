import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep house, Hook: a two-bar call (bar 1) and response (bar 2), short notes, well over 40% rest. */
export default {
  order: 12,
  name: "Gap",
  vibes: ["deepHouse"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [2, 1], [6, 1], [8, 2], [22, 1], [24, 1, 1], [28, 2]]),
} satisfies CellDef;
