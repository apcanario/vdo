import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). 2-step, Hook: dotted-eighth spacing against the bar, short notes. */
export default {
  order: 53,
  name: "Shuffle",
  vibes: ["twoStep"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [3, 1], [7, 1], [11, 1], [16, 1], [19, 1, 1], [23, 1], [30, 1]]),
} satisfies CellDef;
