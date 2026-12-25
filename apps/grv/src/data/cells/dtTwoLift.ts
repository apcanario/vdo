import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep techno, Hook: a one-bar cell of 2 to 4 notes, mostly rest. */
export default {
  order: 1,
  name: "Two and lift",
  vibes: ["deepTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 3, 1], [10, 2]]),
} satisfies CellDef;
