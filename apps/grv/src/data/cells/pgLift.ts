import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Progressive, Phrase: two bars of long notes for an 8-bar line that rises slowly. */
export default {
  order: 45,
  name: "Lift",
  vibes: ["progressive"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 4, 1], [6, 2], [8, 4], [16, 4, 1], [22, 2], [24, 6]]),
} satisfies CellDef;
