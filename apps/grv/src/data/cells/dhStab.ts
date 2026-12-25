import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep house, Hook: a two-bar call (bar 1) and response (bar 2), short notes, well over 40% rest. */
export default {
  order: 10,
  name: "Stab answer",
  vibes: ["deepHouse"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [3, 1], [7, 1], [10, 2], [16, 2, 1], [19, 1], [26, 3]]),
} satisfies CellDef;
