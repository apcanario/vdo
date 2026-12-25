// The last step for a saved file: one outline without overlaps or crossings for each letter, by `paper` (docs/decisions/0001-overlaps.md).
// The page runs this file only when a person saves. The offline shell fetches it at the first visit, so that saving works with no network.
import core from 'paper/dist/paper-core.js';
import type { Contour, Seg } from '../engine/types.ts';
import { crossings } from './crossings.ts';
import { FINE, points, type Outline } from './ttf.ts';

const lib = core as unknown as typeof paper; // the package has its types under the global name `paper` only
const scope = new lib.PaperScope(); scope.setup(new lib.Size(1, 1));

/** One outline for all contours. Edges shorter than `tiny` units go: on the grid of the file they would turn over and cross. */
function joined(contours: Contour[], tiny: number): Contour[] {
  scope.activate();
  const all = new scope.CompoundPath({ insert: false, fillRule: 'nonzero', pathData: contours.map(c => `M${c.x} ${c.y}` + c.segs.map(([kind, ...n]) => kind + n.join(' ')).join('') + 'Z').join('') });
  // with no second shape it takes the overlaps away inside the first one; the types do not know that
  const one = all.unite(undefined as never, { insert: false }) as paper.Path | paper.CompoundPath;
  return (one instanceof scope.CompoundPath ? one.children as paper.Path[] : [one]).map(p => {
    const { x, y } = p.firstSegment.point, segs: Seg[] = [], n = p.curves.length; let px = x, py = y;
    p.curves.forEach(({ point1: a, handle1: h, handle2: k, point2: b }, i) => {
      if (i < n - 1 && Math.hypot(b.x - px, b.y - py) < tiny) return; px = b.x; py = b.y;
      segs.push(h.isZero() && k.isZero() ? ['L', b.x, b.y] : ['C', a.x + h.x, a.y + h.y, b.x + k.x, b.y + k.y, b.x, b.y]);
    });
    return { x, y, segs };
  }).filter(c => c.segs.length > 2 || c.segs.length > 1 && c.segs.some(s => s[0] === 'C'));
}

/** The way back: from the points of the file to a contour of the engine. */
const back = (q: Outline): Contour => {
  const n = q.length / 3, first = [...Array(n).keys()].findIndex(i => q[i * 3 + 2] === 1), at = (i: number) => { const k = (first + i) % n * 3; return [q[k] / FINE, q[k + 1] / FINE, q[k + 2]]; }, segs: Seg[] = [];
  let [x, y] = at(0); const c: Contour = { x, y, segs };
  for (let i = 1; i <= n; i++) {
    const [a, b, on] = at(i); if (on) { segs.push(['L', a, b]); x = a; y = b; continue; }
    const [X, Y] = at(++i); segs.push(['C', x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, X + (a - X) * 2 / 3, Y + (b - Y) * 2 / 3, X, Y]); x = X; y = Y;
  }
  return c;
};

/** On the grid of the file a very short curve can have all its points on one place: it goes. */
function tidy(q: Outline): Outline {
  const n = q.length / 3, on = (i: number) => q[i % n * 3 + 2] === 1, one = (i: number, j: number) => q[i % n * 3] === q[j % n * 3] && q[i % n * 3 + 1] === q[j % n * 3 + 1], gone = new Set<number>();
  for (let i = 0; i < n; i++) if (on(i) && !on(i + 1) && on(i + 2) && one(i, i + 1) && one(i, i + 2)) { gone.add((i + 1) % n); gone.add(i); }
  return gone.size ? q.filter((_, k) => !gone.has(Math.floor(k / 3))) : q;
}

/** The outlines of a letter as they go in the file, dx to the right. In about 1 of 8,000 letters a needle keeps two sides that pass each other by
 * less than half a unit of the file: then the last joined outline goes in. Our own outline only when `paper` gives nothing. */
export function outlines(contours: Contour[], dx: number): Outline[] {
  let best: Outline[] = [];
  for (const tiny of [0.3, 1.5, 2, 3, 5, 8]) { // the small corners stay when nothing crosses, or a level edge gets a slope
    const grid = (cs: Contour[], x: number) => points(joined(cs, tiny), x).map(tidy).filter(o => o.length >= 9); let q = grid(contours, dx);
    for (let again = 0; again < 3 && q.length; again++) { if (!crossings(q).length) return q; if (!best.length) best = q; q = grid(q.map(back), 0); } // a slit that the grid has folded closes in the next round
  }
  return best.length ? best : points(contours, dx);
}
