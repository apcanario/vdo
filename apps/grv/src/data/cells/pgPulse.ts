import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Progressive, Phrase: quarters in bar 1, longer notes in bar 2. */
export default {
  order: 48,
  name: "Pulse",
  vibes: ["progressive"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [4, 2], [8, 2], [12, 2], [16, 4, 1], [20, 4], [24, 6]]),
} satisfies CellDef;
