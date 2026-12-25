import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). 2-step, Hook: short notes hopping a dotted quarter at a time. */
export default {
  order: 56,
  name: "Hop",
  vibes: ["twoStep"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[1, 1, 1], [6, 1], [11, 1], [16, 1, 1], [22, 1], [27, 1]]),
} satisfies CellDef;
