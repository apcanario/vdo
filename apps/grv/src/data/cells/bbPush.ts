import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Breakbeat, Hook: a call pushed in on the and, an answer that lands on the beat. */
export default {
  order: 60,
  name: "Push",
  vibes: ["breakbeat"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[2, 1, 1], [4, 2], [8, 1], [11, 2], [16, 2, 1], [19, 1], [24, 3]]),
} satisfies CellDef;
