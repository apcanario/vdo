import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Progressive, Phrase: a held note, three short ones, a held answer. */
export default {
  order: 47,
  name: "Hold",
  vibes: ["progressive"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 6, 1], [8, 2], [10, 2], [12, 4], [16, 8, 1], [26, 4]]),
} satisfies CellDef;
