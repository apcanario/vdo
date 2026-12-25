import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Minimal techno, Hook: a pair on beat two, one note on beat four. */
export default {
  order: 38,
  name: "Pair",
  vibes: ["minimalTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[4, 1, 1], [7, 1], [12, 2]]),
} satisfies CellDef;
