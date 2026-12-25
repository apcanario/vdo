import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Breakbeat, Hook: short stabs pushed off the beat, answered lower. */
export default {
  order: 58,
  name: "Stab",
  vibes: ["breakbeat"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [2, 1], [7, 2], [10, 2], [16, 1, 1], [19, 1], [22, 2], [28, 2]]),
} satisfies CellDef;
