import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Dub techno, Drift: a note off the third beat, held over the bar line, and a late answer. */
export default {
  order: 42,
  name: "Second",
  vibes: ["dubTechno"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[10, 8], [24, 8]]),
} satisfies CellDef;
