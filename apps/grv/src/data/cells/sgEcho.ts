import { onsets, type CellDef } from "../../music/data.ts";

/** F7 (spec 10.2). Signature, Hook: five notes from the second sixteenth group, a held note mid-bar, a late close in bar 2. */
export default {
  order: 95,
  name: "Echo",
  vibes: ["signature"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[3, 1], [6, 2, 1], [12, 1], [18, 1], [22, 2]]),
} satisfies CellDef;
