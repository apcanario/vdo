import { onsets, type CellDef } from "../../music/data.ts";

/** F7 (spec 10.2). Signature, Hook: five notes, a turn across bar 1, an answer in bar 2's middle. */
export default {
  order: 93,
  name: "Turn",
  vibes: ["signature"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [6, 1], [11, 1], [14, 2], [24, 2]]),
} satisfies CellDef;
