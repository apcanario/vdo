import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Minimal techno, Hook: a note on the one and a late tick before the next bar. */
export default {
  order: 36,
  name: "Late",
  vibes: ["minimalTechno"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 2, 1], [14, 1]]),
} satisfies CellDef;
