---
id: 04-second-theme
type: code
size: M
state: done
blocked_by: [01-idea]
touches: src/themes/, src/engine/
needs_pedro:
place: C-cloud
model:
done_when: a second theme is a folder in src/themes/ and its scenes pass the tests of the first
claim:
---

# A second theme with depth: tunnels, trails, 3D
Visualizer effects as a theme of its own, with its own names and its own look. What the engine needs for it:

1. The theme on the page: `themeOf` and the state know more than one already; a control Theme is missing (hidden while there is one), and `Glass` has to change its shader with the theme.
2. Trails need the picture before this one: two textures in `Glass` that change places, and a uniform for the older one. Such a picture is no pure function of the time any more: an export has to draw from the start of the scene on, and a loop closes only when a trail is shorter than one round. Clear the trail in the state "full".
3. Its own shared states. "full" and "one" serve as they are; a tunnel and a field of points are likely the others.
4. Smooth colour: a row of colours in place of three. `Palette` then needs a second form.
5. The time of a frame: a scene with depth is dearer for each pixel. Draw it at a share of the size where a phone is slow.
6. Flashes: the same test, with the same limit.

Done: the theme Phosphor (`docs/vdo.md`). Point 4 was not needed: its two lights go over into each other, so three colours are enough and the walk stays as it is.
