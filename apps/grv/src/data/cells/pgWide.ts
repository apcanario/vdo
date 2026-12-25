import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Progressive, Phrase: a half-bar note, a quarter, then a reply ending long. */
export default {
  order: 50,
  name: "Wide",
  vibes: ["progressive"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 8, 1], [8, 4], [16, 4, 1], [20, 2], [22, 2], [24, 6]]),
} satisfies CellDef;
