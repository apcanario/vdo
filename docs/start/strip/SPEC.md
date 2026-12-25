# vdo: the strip, the look, and every control

Sections 1 to 7 are the strip and the wrapper; they came with the copy of an older wrapper and hold as they are. Section 10 has every control of vdo and its place: `npm test` reads that table and names what is missing.

# The strip

One huge slider under the thumb. Words slide above it and choose what it sets. Simple mode has nothing else; Advanced opens panels.
The part is `src/strip/strip.js` with `strip.css` in this repo; `tests/page.spec.mjs` tests the rules below. No dependency at run time.

## 1. The two modes
- **Simple:** top line, the work, the words, the strip, the acts. Nothing opens over the work: a choice from a list is steps on the strip, export and the change of app also use the strip, own text goes into one line at the top and the work follows each letter.
- **Advanced:** a row of sections in the place of the strip. A tap on a section opens its panel above the row; tabs in the panel hold groups of at most about seven controls. A second tap, Close or Escape closes it. On a phone the groups and Close share one row (six groups and more take the whole row), and the panel has at most 48 % of the height: the rest is for the work. On a tablet on its side a panel is always open, and the groups of a section stand under each other, each with its heading.
- **One switch.** The chosen option and its value stay. Advanced opens the panel in which that option is; Simple comes back to an option of the open panel, else to the last one.
- An app opens in Simple. When a person comes back to it, it stands as it was left: the mode, the option or the panel, the place in the panel.

## 2. Sizes (px of the page)
| Thing | Phone | Tablet on its side |
|---|---|---|
| Strip and words together | 152 high; 140 when the window is at most 700 high | fills the hand column, which is 336 wide |
| The strip itself | at most 108 high; 96 in a low window | 124 wide |
| Words | one row, 44 high; all of them | a column, 48 apart; all of them |
| Figures on the strip | 46 | 46 |
| Words on the strip | 28; one size for all steps of an option, down to 19 when a word is long | the same, in 90 |
| The point | 7 across, 14 under the top edge | 7 across, at the edge beside the words, level with the chosen one |
| Ticks (numbers only) | 1 wide; 12 long at a figure, 7 between two; the start value 2 wide, 16 long | the same |
| Top line | 48 high | 48 high |
| Main act | 56 high, 2.2 times as wide as the others | 74 high, full width of the column |
| Smallest target | 44 x 44 | 44 x 44 |

What takes height from the work without need gets smaller or goes. There is no separate large value over the strip: the chosen one stands in its middle.
A word that is too long goes into two lines or gets smaller, it is never cut. A step can have a short word for the strip (`short`).
**On its side** means: wider than high, and at least 900 wide, or less than 500 high (a phone on its side). Then the work fills one side and the strip stands upright at the other: right by default, left by one setting (`setSide('auto', true)`). Up is more. A tablet that stands upright has the frame of the phone.

## 3. The scale
| Kind | 1 is | On it |
|---|---|---|
| Numbers (`NUM`) | 8 px | a figure at each 10, a fine tick at each 5 |
| Steps (`STEP`) | 78 px; up to 160 when words need it | a figure or a word at each step, no ticks |

- The chosen value stands in the middle, white, with **one small point in the accent over it**. The others are grey, by colour and not by size. The strip moves under the point.
- **One short number at a long tick**, never with a word beside it. A unit stands once, small, under the chosen one ("4½", under it "min"): `say` gives it after a space. No label touches the next one: `tests/page/strip.mjs` measures it at each value of every option.
- Between two figures the value itself stands in the middle (37 between 30 and 40); a figure that comes near fades and makes room.
- **No pictures on the strip**, no needle, no frames. What a value does is seen on the work: it follows in the same frame. Where a drawing takes longer, the work with the values beside the chosen one is made ahead, one by one, while no finger moves (`ahead`), and stands there a little coarse until the finger rests.
- The strip has one ground from side to side; at an end the figures stop, and it gives way under the finger.
- The tick of the start value is longer, once the value has left it.
- Any mix (`toggle`): a full block is on, a frame is off, so it is read without colour. A swipe only looks; a tap on a block switches it.

## 4. Movement
| What | Number |
|---|---|
| The strip follows the finger | 1 to 1, in the same frame |
| A move starts | after 4 px |
| A touch is a tap | when it moved less than 6 px |
| A tap on the strip | goes to that place, 90 ms; on numbers a long tick within 26 px is taken |
| Speed of the finger | mean over about 40 ms |
| A flick runs on | speed x 230 ms (numbers) or x 130 ms (steps); no run when the finger rested 80 ms |
| It runs out | the way left x e^(-t / same time), and always rests on a whole value |
| Past an end | gives way at most 26 px, comes back when the finger lifts |
| A touch on a running strip | holds it at once; a tap after a tap counts from where the first one goes |
| Key | 60 ms; after shuffle or undo the strip turns to the new value, 80 ms |
| Words: drag | 130 px for one option (phone), 56 px (upright) |
| Words: flick | at most 2 options further; comes to rest in 75 ms |
| Words more than one apart | the strip changes directly from one to the other |
| Click at a figure or a step | the point grows for a moment; vibration 4 ms (numbers), 8 ms (steps) where the phone has it |
| While held | the point is a little larger |

All these times are time constants (the way left falls to 37 %).
**Less motion** (`prefers-reduced-motion`): no run, no slide, no growing; the value is there at once. The strip still follows the finger.
**Undo:** one touch, from down to rest, is one step. A touch that changes nothing is none. A look (which view, which kept piece) is no step.

## 5. Look and colours
Flat, matte and calm, as on the front of a good device: greys near each other, fine scales, small quiet labels, white for what is read, one small spot of colour for what is on. **Every corner of a component is square**: no `border-radius`, no shadow, no gloss. Round things belong to the work.

| | Dark (the start) | Light |
|---|---|---|
| Page | #161618 | #e4e3df |
| Strip (`plane`) | #2c2c31 | #f6f5f1 |
| Marks, words that are chosen (`mark`, `ink`) | #f2f2f0 | #1a1a1d |
| Words that are not chosen, ticks (`soft`) | #a9a9b0 | #5c5c63 |
| Accent | #ff6b6b | #c9342f |
| Main act | #f2f2f0, words #161618 | #1a1a1d, words #f6f5f1 |

- **It starts in dark grey, on every device.** Light is a choice by a button: beside the change of app, and in the menu.
- The accent is only the point over a chosen value. A section, tab or view that is open is white, with a fine white line. **Colour belongs to the work.**
- The rule: 4.5 to 1 for words, 3 for marks. A test measures both modes.
- The colours are custom properties (`--strip-plane` and so on); call `strip.paint()` after a change. The mode is `data-theme` on `:root`.

## 6. Keys and screen reader
- Tab stops: the switch, the chosen word, the strip, each act.
- Strip: `role=slider` with name, ends, value and the value in words (`say`), upright or level. Arrow keys 1, Page Up and Page Down one long tick, Home and End the ends, Space or Enter switches a step of any mix.
- Words and the switch: a radio group, arrow keys, Home, End. Tabs: a tab list. A section says if it is open.
- Close and Escape give the focus back to the section.
- A strip that is a playing surface (`pad`) has no keys of its own: the app gives another way to play by key.

## 7. Use
```js
import { frame, STEP, NUM } from './strip.js';
const f = frame(root, {
  name, work, first: 'weight',
  options: () => [{ ...NUM, k: 'weight', name: 'Weight', min: 0, max: 100, home: 35, get, set }],
  acts: () => [{ name: 'Undo', act }, { name: 'Shuffle', main: true, act }],
  sections: [{ name: 'Strokes', tabs: [{ name: 'Strokes', fill(box) {} }] }],
  placeOf: option => ({ section, tab }), optionOf: (section, tab, now) => key,
  before() {}, after(option, moved) {}, chosen(option) {},
});
f.setMode('advanced'); f.setSide('auto', true); f.setTheme('light'); f.strip.follow(oldValue); f.options();
```
`before` comes when a value starts to change (keep a step for undo), `after` when it rests. `set` is called for each whole value on the way: it must be quick, about 8 ms. `options()` reads the list again, for example after a change of view.

## 10. Every control and its place
"-" means: in Advanced only. "Kind" is what it is on the strip or in a panel; ranges are the numbers that a person sees. A place in Advanced is: section, tab: control. All names are drafts.

### vdo

On the strip, in this order: Theme, Evolve, Effect, Strength (only with an effect), Speed, Density, Size, Echo (only in a theme of light), Colour, Ground, Scene, Preset, Sound.
Sections in Advanced: Film, Form, Colour, Effects, Sound. A tap on the picture holds the scene and lets it go on; with the sound File and no file yet it asks for one.

| Today | Simple | Advanced | Kind |
|---|---|---|---|
| Play | Main act | Main act | act |
| Next | Second act | Second act | act |
| Keep | Last act | Last act | act |
| Theme | Strip: Theme | Film, Theme: Theme | steps |
| Evolve | Strip: Evolve | Film, Evolve: Evolve | range 0 to 100 |
| Hold | The act on the picture | Film, Evolve: Hold | switch |
| Scene | Strip: Scene | Film, Evolve: Scene | steps |
| Another film | - | Film, Evolve: Another film | act |
| Scenes | - | Film, Scenes: Scenes | any mix |
| Preset | Strip: Preset | Film, Presets: Preset | steps |
| Speed | Strip: Speed | Form, Form: Speed | range 0 to 100 |
| Density | Strip: Density | Form, Form: Density | range 0 to 100 |
| Size | Strip: Size | Form, Form: Size | range 0 to 100 |
| Echo | - | Form, Form: Echo | range 0 to 100 |
| Format | - | Form, Format: Format | steps |
| Colour | Strip: Colour | Colour, Colour: Colour | steps |
| Colour drift | - | Colour, Colour: Colour drift | range 0 to 100 |
| Inks | - | Colour, Colour: Inks | steps |
| New colours | - | Colour, Colour: New colours | switch |
| Ground | Strip: Ground | Colour, Ground: Ground | steps |
| Effect | Strip: Effect | Effects, Single: Effect | steps |
| Strength | - | Effects, Single: Strength | range 0 to 100 |
| Trigger | - | Effects, Single: Trigger | range 0 to 100 |
| Grain | - | Effects, Mix: Grain | range 0 to 100 |
| Glitch | - | Effects, Mix: Glitch | range 0 to 100 |
| Bokeh | - | Effects, Mix: Bokeh | range 0 to 100 |
| Old film | - | Effects, Mix: Old film | range 0 to 100 |
| Tape | - | Effects, Mix: Tape | range 0 to 100 |
| Print | - | Effects, Mix: Print | range 0 to 100 |
| Glow | - | Effects, Mix: Glow | range 0 to 100 |
| Sound | Strip: Sound | Sound, Source: Sound | steps |
| Sound file | The act on the picture | Sound, Source: File | act |
| React | - | Sound, React: React | range 0 to 100 |
| Bass | - | Sound, React: Bass | range 0 to 100 |
| Middle | - | Sound, React: Middle | range 0 to 100 |
| High | - | Sound, React: High | range 0 to 100 |
| Afterglow | - | Sound, React: Afterglow | range 0 to 100 |
| Ending | Export | Export: Ending | switch |
| Length | Export | Export: Length | steps |
| Frames | - | Export: Frames | steps |
| With sound | Export | Export: With sound | switch |
