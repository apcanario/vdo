import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). 2-step, Hook: every bar starts ahead of the beat, short notes. */
export default {
  order: 52,
  name: "Push",
  vibes: ["twoStep"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[2, 1, 1], [6, 1], [9, 1], [14, 2], [18, 1, 1], [22, 1], [26, 2]]),
} satisfies CellDef;
