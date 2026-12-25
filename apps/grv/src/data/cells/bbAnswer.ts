import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Breakbeat, Hook: a quick call, a late answer. */
export default {
  order: 61,
  name: "Answer",
  vibes: ["breakbeat"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [3, 2], [6, 1], [12, 2], [18, 1, 1], [20, 2], [24, 1], [26, 2]]),
} satisfies CellDef;
