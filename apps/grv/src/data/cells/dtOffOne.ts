import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Deep techno, Hook: a one-bar cell of 2 to 4 notes, mostly rest. */
export default {
  order: 2,
  name: "Off the one",
  vibes: ["deepTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[2, 2], [8, 4, 1]]),
} satisfies CellDef;
