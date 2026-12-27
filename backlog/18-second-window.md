---
id: 18-second-window
type: code
size: S
state: done
blocked_by: []
touches: src/play/output.ts, src/play/page.ts, tests/page/play.mjs
needs_pedro:
place: C-cloud
model:
done_when: Output has the picture of the first window at once, also while the limit of the flashes holds pictures back and at another size of the window; a test was red before
claim:
---

# VD-22: the second window of Play was black for a moment
Quick presses of Invert, then Output: the window was black until the limit let a picture through again, 570 to 750 ms in Swiss. The pictures came in that time, but with a share of 0, and the new canvas under them was empty; each new size emptied it again. Now `out` in `src/play/page.ts` gives it the picture of the first window when it opens, and `show` in `src/play/output.ts` keeps what is there at a new size (`resize`, as the first window does). The limit itself is unchanged.
