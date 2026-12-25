import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Downtempo, Phrase: two short pairs a bar apart, space between. */
export default {
  order: 71,
  name: "Space",
  vibes: ["downtempo"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[2, 2, 1], [4, 6], [20, 2, 1], [22, 6]]),
} satisfies CellDef;
