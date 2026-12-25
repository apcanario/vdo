import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Minimal techno, Hook: three ticks, a dotted quarter apart. */
export default {
  order: 37,
  name: "Tick",
  vibes: ["minimalTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 1, 1], [6, 1], [12, 1]]),
} satisfies CellDef;
