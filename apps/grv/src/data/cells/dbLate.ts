import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Dub techno, Drift: a note off the second beat, its answer late in the second bar. */
export default {
  order: 40,
  name: "Late",
  vibes: ["dubTechno"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[6, 8], [22, 8]]),
} satisfies CellDef;
