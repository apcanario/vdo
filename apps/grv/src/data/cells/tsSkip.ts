import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). 2-step, Hook: short notes skipping across the beats, a two-bar call and response. */
export default {
  order: 51,
  name: "Skip",
  vibes: ["twoStep"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [3, 1], [6, 1], [10, 1], [14, 1], [19, 1, 1], [22, 1], [27, 1]]),
} satisfies CellDef;
