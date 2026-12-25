import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Minimal techno, Hook: two notes, the first on the off-eighth. */
export default {
  order: 35,
  name: "Off",
  vibes: ["minimalTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[2, 1, 1], [8, 1]]),
} satisfies CellDef;
