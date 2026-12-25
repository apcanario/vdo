import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Minimal techno, Hook: three short notes in a bar, mostly rest. */
export default {
  order: 34,
  name: "Three",
  vibes: ["minimalTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 1, 1], [3, 1], [10, 2]]),
} satisfies CellDef;
