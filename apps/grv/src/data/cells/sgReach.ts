import { onsets, type CellDef } from "../../music/data.ts";

/** F7 (spec 10.2). Signature, Hook: five short notes, three close in bar 1, a late pair in bar 2. */
export default {
  order: 91,
  name: "Reach",
  vibes: ["signature"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [3, 1], [6, 1], [12, 2], [22, 2]]),
} satisfies CellDef;
