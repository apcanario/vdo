import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). 2-step, Hook: a bouncing pair, then notes between the beats. */
export default {
  order: 55,
  name: "Bounce",
  vibes: ["twoStep"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [2, 1], [7, 1], [13, 1], [18, 1, 1], [21, 1], [26, 1], [29, 1]]),
} satisfies CellDef;
