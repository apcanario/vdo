import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep techno, Hook: a one-bar cell of 2 to 4 notes, mostly rest. */
export default {
  order: 4,
  name: "Dotted",
  vibes: ["deepTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 3, 1], [3, 3], [6, 4]]),
} satisfies CellDef;
