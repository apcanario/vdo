/**
 * The rhythm cells of spec 10.3, read from `src/data/cells/` (one file per cell, its name its id). A planned lead
 * picks a cell before any pitch (`pickCell` in leadKit.ts). F3 slice b: read and tested, not yet played by any style.
 * No audio dependency.
 */
import { checkCell, readData, type CellDef } from "./data.ts";
import { LEAD_STYLES } from "./lead.ts";

const cells = readData<CellDef>(import.meta.glob("../data/cells/*.ts", { eager: true }), (c) => checkCell(c, LEAD_STYLES));

/** Every cell, in order. */
export const CELL_LIST: readonly CellDef[] = cells.ids.map((id) => cells.byId[id]);
