import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Downtempo, Phrase: a call, a gap, a late reply. */
export default {
  order: 73,
  name: "Reply",
  vibes: ["downtempo"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [3, 3], [8, 4], [20, 3, 1], [24, 4]]),
} satisfies CellDef;
