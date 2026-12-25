import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Progressive, Phrase: eighths into a held note, then a long reply. */
export default {
  order: 46,
  name: "Steps",
  vibes: ["progressive"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [2, 2], [4, 4], [10, 2], [12, 4], [16, 6, 1], [24, 4]]),
} satisfies CellDef;
