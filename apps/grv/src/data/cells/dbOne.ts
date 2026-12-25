import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Dub techno, Drift: a half-bar note and its answer a bar later; the echoing chord is the melody. */
export default {
  order: 39,
  name: "One",
  vibes: ["dubTechno"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[0, 8], [16, 8]]),
} satisfies CellDef;
