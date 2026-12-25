import { onsets, type CellDef } from "../../music/data.ts";

/** F7 (spec 10.2). Signature, Hook: a two-bar hook of five short notes, a dotted-eighth push in bar 1, one held note opening bar 2. */
export default {
  order: 90,
  name: "Dot",
  vibes: ["signature"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [3, 1], [6, 2], [10, 1], [16, 3]]),
} satisfies CellDef;
