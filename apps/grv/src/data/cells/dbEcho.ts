import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Dub techno, Drift: a note on the second beat and one on the second bar's top, under the chord's echo. */
export default {
  order: 41,
  name: "Echo",
  vibes: ["dubTechno"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[4, 8], [16, 8]]),
} satisfies CellDef;
