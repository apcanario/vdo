# fnt in the suite

A typeface from sliders, on the real engine of fnt (`apps/fnt/`, commit in `apps/lock.json`). The mirror is `src/mirrors/fnt.ts` with its parts in `src/mirrors/fnt/`.

| File | What |
|---|---|
| `fnt.ts` | what it says to the wrapper |
| `controls.ts` | every control of the table in `start/strip/SPEC.md`, section 10 |
| `setting.ts` | the setting as plain data: the numbers that a person sees, the name in a file, Shuffle |
| `bench.ts` | the letters on their sheet, and the font file. It draws in the worker |

## What to know
- **The letters come from `place` of the engine**, the file from `fontFile`. The mirror only decides where a letter stands.
- **Coarse and exact:** while a finger moves, the engine draws in its own quick way (`fast`); when it rests, in full.
- **The size stays while a slider moves.** It is found with the letters of the start, with 14 % of room; only letters that need more make it smaller. So Width is seen as width.
- **A slider has 101 places**, 0 to 100, as the strip has whole numbers. The real app can stand between two of them. The place of the start gives the exact start.
- **Works when ...:** Serif thickness and Serif curve change no letter without serifs, End cut none past Smooth, the boxes none with serifs. They are closed then, and say why.
- **Shuffle** is new. It takes only settings inside the limits where the tests of fnt promise that every letter is right (`inside9`).
- **The sheet** is new: eight colours, by Shuffle or in the menu. It is no part of the font. Paper and Night are the light and the dark page of the real app.
- **The file** has the name that the real app gives: `Letter Mine 1` or `Letter Test 1`, and a code of the setting. So the bytes are the same.
- **Into rstr** the font goes as "My letters". The name stays, so the poster keeps its design when the letters change. When a person comes back to rstr, the wrapper makes the font again if the work in fnt is another one (`ties` in `src/shell/store.ts`).

## Words that are placeholders, not approved
All words of the suite are drafts (`words.md`). Those of the decorative group are less than that: they only hold the place.

| Where | Words |
|---|---|
| Tabs | Decorative, One letter |
| The boxes | Change capitals; Closed tops, A slash through, Raised on a line, Notched stem, Feet, Bars, no stem, Dot inside, Arches, One cut, Filled; Plain and changed in one word |
| One letter | Letter to change, Form of A, Plain, No bar, Low bar, Bent bar, Dot, Arch, Cut, Filled, Bars, On a line, Feet, Second stroke, Slash, Diamond, Six sides, Notch, Closed; All plain |
| Lines | Works when Serifs is 0; Set serifs to 0; Small letters give the plain ones, capitals the changed ones; stays plain; No changed letter is in your text; What is grey does not fit this weight and width; Cut needs an a with one storey; Rests while plain and changed letters stand in one word |

New drafts outside that group: Shuffle, Even, Circles, Book, Narrow, High contrast, Slab (the six tests), the names of the colours, "Rough Paper", "My letters".

## Tests
- `src/mirrors/fnt/setting.test.ts`: the numbers, reading, the boxes, 300 times Shuffle, the lines.
- `tests/page/fnt.mjs`: 24 settings beside the page of the real app of the same commit, the same bytes in the file and the same letters on the screen; every control changes the letters; the strip while the bench works; the way into rstr by touch.

## Not there, or not seen
- Not seen on a real phone, in Safari or in Firefox.
- If "My letters" is deleted in rstr and fnt changes after that, it comes back into the list of rstr. No poster takes it by itself.
