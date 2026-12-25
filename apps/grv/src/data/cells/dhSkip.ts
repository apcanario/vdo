import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep house, Hook: a two-bar call (bar 1) and response (bar 2), short notes, well over 40% rest. */
export default {
  order: 8,
  name: "Skip",
  vibes: ["deepHouse"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [3, 1], [6, 2], [16, 1], [19, 1], [22, 1], [26, 2]]),
} satisfies CellDef;
