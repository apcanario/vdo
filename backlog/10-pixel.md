---
id: 10-pixel
type: code
size: M
state: ready
blocked_by: []
touches: src/themes/pixel/
needs_pedro:
place: C-cloud
model:
done_when: the theme is in the list with four to six scenes, each point here is done or dropped with a reason
claim:
---

# The theme Pixel, after its review
The folder has six new scenes. They passed the tests of seams, flashes, sound, Keep, export, five minutes and speed. The theme is not in the list until a new reviewer is content. To add it: its line in `src/themes/index.ts`, and its name in `THEMES` in `tests/page/vdo.mjs` and `tests/page/life.mjs`.

Second review: loud sound was static, changes were shreds, Life was noise, flat middles. Repaired: sound pushes wide slow bands by few cells and lights only cells of the form; a change is five wide strips, along or across, from another side at each visit; Life goes one generation a beat, about its axis, never more than half full; all scenes share three states. Dropped with a reason: no empty doors at all (the engine changes the colours there, a test wants some; they last under 0.1 s); states from the seed (a state must be the same picture for every scene).
Third review: not yet. "The look is coherent and holds for five minutes." Best: Terrain, then Maze. Weakest: Sort. Repaired after it: bass swells some walls of Maze, not all; Life is always a mirror and grows from its axis; Weave goes in even steps; the accent of Sort is only on the head of a bar. Nobody has reviewed these repairs.
Open, first what blocks:
1. A change replaces, it does not evolve: strips push the next picture in. Give each state a move of its own: bars grow out of the columns, cells join to blocks of 2, 4, 8; strips for one state only.
2. The three states are always the same three pictures. A layout from a seed that both sides of a change share needs a value from the engine (`src/engine/walk.ts`).
3. A flash test with a kick of 160 in a minute for each scene: the reviewer counted 2.3 swings of the light in Maze, before the repair.
4. Weave: cloth of two cells on a phone; bass breaks the pattern. Sort: the middle is empty and the idea is stock; perhaps another scene. Map: at its finest it is camouflage, and with one ink the peaks have no edge. Life at Density 0 and Size 100 is nearly empty. Terrain: Size changes little, the sky stands still. High sounds: only on edges.
