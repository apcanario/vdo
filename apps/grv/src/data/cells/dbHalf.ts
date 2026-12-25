import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Dub techno, Drift: a half-bar note on the top, its answer off the second bar's second beat. */
export default {
  order: 44,
  name: "Half",
  vibes: ["dubTechno"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[0, 8], [20, 8]]),
} satisfies CellDef;
