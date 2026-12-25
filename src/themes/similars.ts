// The switch of the scenes that are similar to one of another theme (docs/similars.md). On: they are in the lists. `false` takes all of them out again, and the shader of each theme is the one of before.
export const SIMILARS: boolean = true;
/** An entry of a theme with new scenes: one that goes to every scene goes to these too. */
export const open = <E extends { pool: string[] }>(old: E[], more: E[], all: number): E[] => !SIMILARS ? old : [...old.map(e => e.pool.length === all ? { ...e, pool: [...e.pool, ...more.flatMap(m => 'scene' in m ? [m.scene as string] : [])] } : e), ...more];
