import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep techno, Hook: a one-bar cell of 2 to 4 notes, mostly rest. */
export default {
  order: 5,
  name: "Late answer",
  vibes: ["deepTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[4, 2, 1], [7, 1], [12, 3]]),
} satisfies CellDef;
