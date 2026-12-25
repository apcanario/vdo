import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Dub techno, Drift: a note late in the first bar, held over the bar line, and one at the end of the second. */
export default {
  order: 43,
  name: "Answer",
  vibes: ["dubTechno"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[12, 8], [24, 8]]),
} satisfies CellDef;
