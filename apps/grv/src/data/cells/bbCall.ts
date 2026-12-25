import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Breakbeat, Hook: a syncopated call in the first bar, a shorter answer in the second. */
export default {
  order: 57,
  name: "Call",
  vibes: ["breakbeat"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [3, 1], [6, 2], [10, 1], [12, 2], [16, 2, 1], [20, 1], [22, 2], [27, 1]]),
} satisfies CellDef;
