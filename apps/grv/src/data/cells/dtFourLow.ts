import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep techno, Hook: a one-bar cell of 2 to 4 notes, mostly rest. */
export default {
  order: 6,
  name: "Four low",
  vibes: ["deepTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 2, 1], [4, 1], [10, 2], [14, 2]]),
} satisfies CellDef;
