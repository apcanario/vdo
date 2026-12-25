import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Downtempo, Phrase: a long note and a reply, the second bar near empty. */
export default {
  order: 72,
  name: "Float",
  vibes: ["downtempo"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 6, 1], [8, 2], [10, 4], [26, 2]]),
} satisfies CellDef;
