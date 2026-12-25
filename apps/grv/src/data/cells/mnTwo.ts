import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Minimal techno, Hook: two short notes in a bar, mostly rest. */
export default {
  order: 33,
  name: "Two",
  vibes: ["minimalTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 1, 1], [10, 1]]),
} satisfies CellDef;
