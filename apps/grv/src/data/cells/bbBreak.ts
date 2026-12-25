import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Breakbeat, Hook: a broken call, an answer that skips across the bar. */
export default {
  order: 62,
  name: "Break",
  vibes: ["breakbeat"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [3, 1], [6, 2], [9, 1], [16, 2, 1], [22, 2], [25, 1], [28, 2]]),
} satisfies CellDef;
