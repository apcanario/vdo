import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). 2-step, Hook: an off-beat call, its answer a bar later. */
export default {
  order: 54,
  name: "Answer",
  vibes: ["twoStep"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[3, 1, 1], [6, 1], [10, 2], [19, 1, 1], [22, 1], [25, 1], [28, 2]]),
} satisfies CellDef;
