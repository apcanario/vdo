# The suite: one new app with a mirror of each app

One wrapper, one look, one strip. Inside it are mirrors of the apps, on the engines of the real apps. **The real apps stay exactly as they are, on their own, with their own look: nothing here goes into their repositories.**
**State:** rstr, fnt, esc, rdr and grv work. The video app is a door (9.5).
Start with section 9 for the wrapper; sections 1 to 8 are the strip that all mirrors share.

# The strip

One huge slider under the thumb. Words slide above it and choose what it sets. Simple mode has nothing else; Advanced opens panels.
The part is `src/strip/strip.js` with `strip.css` in this repo; `tests/page.spec.mjs` tests the rules below. `engines.ts` in this folder is a sketch of how the engines are called; the code of the suite is `doors/` and `src/mirrors/` (section 9). No dependency at run time.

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
| Words | one row, 44 high; all 17 | a column, 48 apart; all 17 |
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

## 8. What each app does with it
- **Values.** The strip has whole numbers. An app with 0 to 1 shows 0 to 100.
- **rdr, Speed:** the number rises when it gets faster. It is laps a minute, 1.5 to 30 in steps of 0.5; the loop in seconds is 60 divided by it. The start, 8 s, is 7.5.
- **rdr, views:** Rings, Pad and Bloom are three steps of View. Each view has its own words. On a tablet on its side the picture stands a second time, small, above the words, while View, Points or Notes is chosen; Points are the eight trigger points, Notes makes the strip a playing surface (along it the note, across it the brightness).
- **rstr:** Mood, Colour, Layout, Type, Energy and Look change the whole poster, so its designs beside the present one are made ahead. Colour and Layout are seven designs near the present one, which is the fourth. When a neighbour looks nearly the same (under 8 % of the picture differs), another seed is tried, at most four. While the strip moves the poster is the small picture, enlarged; at rest it is drawn sharp. A tap on the poster opens the line for its title or subtitle.
- **fnt:** Square has five steps. A tap on the word opens the line for the text. Shuffle is new.
- **In every app the same words:** Shuffle (rdr and grv say Dice at home), Keep and Kept, Full, Pad for the view that a finger plays. More stands to the right in every list and slider.
- **grv:** Jam, 1 to 99, is another jam in the same vibe: Shuffle as a number. A tap on a lane switches it, a hold opens it in Advanced. Its Lead, Arp, Pad and Drone groups show only in their own mode, as today.
- **esc:** Sounds is any mix. Undo and Keep are there, as in every app; the real app has none.
- **Lock** (rstr) works on the option that stands on the strip: Colour, Layout or Type. Graphic is locked in Advanced.

## 9. The wrapper and the mirrors
### 9.1 What is taken and what is new
Load the engine of the app as it is. Write new only what the wrapper needs.

| Mirror | Taken as it is, at this commit | New in the wrapper |
|---|---|---|
| rdr `2ae1bba` | `engine.js` (rings, scales), `harmony.js`, `clock.js` (time and settings), `sound.js`, `bloom.js`, and what they load | the drawing of rings, pad and Bloom; how a finger aims on the pad |
| rstr `c8692a9` | `src/engine/` (`render`, `spec`, `formats`), `src/app/state.ts` (shuffle with locks, mood, energy, style), `src/data/own.ts`, `src/own/fontfile.ts`, `src/fonts.ts`, the files of `public/fonts/` | small pictures for the strip; the line for own text |
| fnt `84d7c26` | `src/engine/sliders.ts` (settings, ends, start), `src/font/build.ts` (`place` for shapes, `build` and `fontFile` for files) | one line of text as a path; Shuffle; Keep |

Not taken: the screens, styles, service workers and storage of the apps. The wrapper has its own frame (`strip.js`), its own undo and its own kept pieces.
`engines.ts` joins all of this. **The wrapper imports the engines only there**, so a change in an app meets one file.

### 9.2 How a later version comes over
The engines are in `apps/`, as they came, each pinned to a commit in `apps/lock.json`.
- `node tools/apps.mjs take rstr` takes the newest commit of main; with a commit after it, that one. It makes a plain clone, reads it and removes it.
- `node tools/apps.mjs check` (in `npm test`) finds a file that was edited by hand.
- What the suite uses of an engine stands in `doors/<app>.ts`. An app does not promise that its inner files stay: when one moves, repair the door, never the app.
- One app at a time, then `npm run check`: the poster of the suite is compared with the one of the real app, byte for byte.
- After a new rstr with new fonts: `tools/fonts.py` packs them again.

### 9.3 The mirrors must not touch the real apps
In the suite this is solved at the door: rstr runs in a worker where each database gets a name with `suite.` before it (`src/mirrors/rstr/doors.ts`), and a test looks at the names. rdr, grv and esc are never asked to store anything: the wrapper keeps their state.

Pages on one address share their storage. When the new app stands beside the real ones on one host, these functions would change the work of a real app; do not call them:
- rstr: `src/ownfonts.ts` (`addFonts` writes to the database `rstr-fonts`), and any reading or writing of `rstr.app.v1`.
- rdr: `main.js` (it writes `rdr.mine`).
The files in the table of 9.1 do not write to storage; for rdr this was searched, for the path of 9.4 it was seen in a browser. Give the wrapper names of its own, for example `suite.v1`, and a service worker whose scope is its own folder.

### 9.4 How work passes between the mirrors
Work passes as data, in memory; the wrapper keeps it. In Export the strip has a step "Send to" for each mirror that can take it.

| From, to | What passes | How |
|---|---|---|
| fnt to rstr | the setting and a name | `fontFile(setting, name)` gives the file; `readFont` reads its letters; `setOwnFaces` tells rstr; a `FontFace` with the name `ownFamily(name).css` is loaded; then `pick.pairing = ownId(name)` |
| rdr to video, later | the settings (made again, exact) or the sound | settings as data; sound with `engines.tapSound()`, called once before the first sound: all sound of rdr then also runs to `out(ctx)` |
| rstr to video, later | the design, which is data | drawn by the same `render` at each size |

- **Load the font before you draw.** rstr draws with a fallback, without an error, when a face is not there: `loadCoreFonts()` first, and `ensure(pairing)` for a pairing that is not in the bundle. That one comes from the font service, so it needs a network.
- When the font changes in fnt, rstr takes the new one under the same name. `engines.rstr.own` does this with two weights; the poster keeps its design.
- A name can be long or odd: `cleanName` of rstr makes it fit.
- **One sound at a time.** Leaving rdr does not stop it by itself. The wrapper decides: stop it, except when the video app uses it.

### 9.5 The doors
The change of app has six steps. Five open a mirror. The video app shows a quiet page in the look of the suite: the sign, the name, one line, and that it comes later. A door shows no controls that do nothing.

### 9.6 Checks
- **Seen working** in a desktop Chromium, from the three git dependencies above, built with Vite 8.4.5: the build; a font made in fnt on a poster of rstr, in about 0.4 s; the sound of rdr taken by `tapSound`; no storage written.
- **Size:** about 800 kB of script (280 kB packed), 316 kB more for the clean font file, loaded only when needed. Load each mirror when it is first opened.
- **Not seen:** a phone, Safari, the video app, the engines of grv and esc in the wrapper.
- For each new version of an app: the same poster from the same data as before (compare the pictures), the same letters, rdr starts and stops, no storage written.

## 10. Every control of today and its place
"-" means: in Advanced only. "Kind" is what it is on the strip or in a panel; ranges are the numbers that a person sees. A place in Advanced is: section, tab: control. The names of tabs and some names of controls are drafts.

| App | Controls today | Also in simple | In advanced |
|---|---|---|---|
| rdr | 64 | 17 | 64 |
| rstr | 91 | 18 | 91 |
| fnt | 33 | 11 | 33 |
| grv | 239 | 14 | 239 |
| esc | 19 | 12 | 19 |
| video, new | 32 | 14 | 32 |

### rdr

On the strip, in this order: View, Rings, Spread, Speed, Chords, Scale, Space, Tone. In the view Pad: View, Key, Scale, Chords, Space, Tone. In the view Bloom: View, Chords, Stage, Stagger, Speed, Space, Tone.
Sections in Advanced: Melody, Harmony, Bloom, Sound, FX, Drum.

| Today | Simple | Advanced | Kind |
|---|---|---|---|
| Play | Main act | Main act | act |
| Dice | Second act | Second act | act |
| Reset | - | Menu of the app name: Reset: start again | act |
| Radar, Pad, Bloom button | Strip: View | The row of views | steps |
| Eight trigger points | Tap on the rim; Strip: Points (tablet) | Tap on the rim | steps, any mix |
| Touch pad | Strip: View, Pad; Strip: Notes (tablet) | View Pad | surface |
| Stage and voice on the picture | Tap in the view Bloom | Tap in the view Bloom | surface |
| Rings | Strip: Rings | Melody, Pattern: Rings | range 2 to 12 |
| Max dots | - | Melody, Pattern: Max dots | range 1 to 4 |
| Spread | Strip: Spread | Melody, Pattern: Spread | range 0 to 100 |
| Grid | - | Melody, Pattern: Grid | range 0 to 16 |
| Drift | - | Melody, Pattern: Drift | range -100 to 100 |
| Probability | - | Melody, Pattern: Probability | range 0 to 100% |
| Centre (melody) | - | Melody, Range: Centre | range 42 to 90 |
| Octaves (melody) | - | Melody, Range: Octaves | range 1 to 5 |
| Gap (melody) | - | Melody, Range: Gap | range 0 to 100 |
| Root | Strip: Key | Harmony, Key: Root | steps |
| Scale | Strip: Scale | Harmony, Key: Scale | steps |
| Chord progression | Strip: Chords | Harmony, Chords: Progression | steps |
| Chord length | - | Harmony, Chords: Chord length | range 1 to 8 laps |
| Glide | - | Harmony, Chords: Glide | range 0 to 8 laps |
| Bass note | - | Sound, Levels: Bass note | range 0 to 100% |
| Centre (chords) | - | Harmony, Chord range: Chord centre | range 36 to 78 |
| Octaves (chords) | - | Harmony, Chord range: Chord octaves | range 1 to 5 |
| Gap (chords) | - | Harmony, Chord range: Chord gap | range 0 to 100 |
| Bloom progression | Strip: Chords | Bloom, Stages: Bloom progression | steps |
| Mine: own progressions | - | Menu of the app name: My chords | steps, any mix |
| Down, Up a half step | - | Bloom, Stages: Step | steps |
| Copy, Add, Delete stage | - | Bloom, Stages: Stage | act |
| Fine | - | Bloom, Stages: Fine | range -50 to 50 cents |
| Stage length | Strip: Stage | Bloom, Bloom: Stage length | range 1 to 8 laps |
| Glide (bloom) | - | Bloom, Bloom: Bloom glide | range 0 to 8 laps |
| Stagger | Strip: Stagger | Bloom, Bloom: Stagger | range 0 to 100% |
| Order | - | Bloom, Bloom: Order | steps |
| Unison start | - | Bloom, Voices: Unison start | switch |
| Rings over it | - | Bloom, Voices: Rings over it | switch |
| Saw | - | FX, Tone: Saw on the chords | switch |
| Loop | Strip: Speed | Sound, Speed: Speed | range 1.5 to 30 |
| Note length | - | Sound, Speed: Note length | range 2 to 60 |
| Pad level | - | Sound, Levels: Pad level | range 0 to 100% |
| Tone | Strip: Tone | FX, Tone: Tone | range 0 to 100 |
| Tone sweep | - | FX, Tone: Tone sweep | range 0 to 100 |
| Drive | - | FX, Tone: Drive | range 0 to 100 |
| Chorus | - | FX, Movement: Chorus | range 0 to 100 |
| Phaser | - | FX, Movement: Phaser | range 0 to 100 |
| Tape wobble | - | FX, Movement: Tape wobble | range 0 to 100 |
| Echo | - | FX, Space: Echo | range 0 to 100 |
| Reverb | Strip: Space | FX, Space: Reverb | range 0 to 100 |
| Noise | - | FX, Noise: Noise | range 0 to 100 |
| Noise colour | - | FX, Noise: Noise colour | range 0 to 100 |
| Waves | - | FX, Noise: Waves | range 0 to 100 |
| Wave length | - | FX, Noise: Wave length | range 3 to 24 s |
| Level (drum) | - | Drum, Thump: Drum level | range 0 to 100 |
| Punch | - | Drum, Thump: Punch | range 0 to 100 |
| Length (drum) | - | Drum, Thump: Length | range 0 to 100 |
| Duck | - | Drum, Thump: Duck | range 0 to 100 |
| Hits | - | Drum, Hits: Hits | range 1 to 32 |
| Random | - | Drum, Hits: Random | range 0 to 100% |
| Tempo synced or free | - | Drum, Hits: Drum tempo | steps |
| Tempo | - | Drum, Hits: Tempo | range 40 to 160 bpm |
| Effects song or own | - | Drum, Drum effects: Effects | steps |
| Drive (drum) | - | Drum, Drum effects: Drum drive | range 0 to 100 |
| Tone (drum) | - | Drum, Drum effects: Drum tone | range 0 to 100 |
| Reverb (drum) | - | Drum, Drum effects: Drum reverb | range 0 to 100 |

### rstr

On the strip, in this order: Format, Mood, Colour, Layout, Type, Energy, Look; Kept once one is kept.
Sections in Advanced: Style, Layout, Graphic, Type, Colour, Text, Photo.

| Today | Simple | Advanced | Kind |
|---|---|---|---|
| Shuffle | Main act | Main act | act |
| Back | Undo | Undo | act |
| Keep | Last act | Last act | act |
| Kept: page of posters | Strip: Kept, once one is kept | View Kept | steps |
| Kept: open, delete | - | Menu of the app name: Kept posters | act |
| Copy seed | - | Menu of the app name: Copy the seed | act |
| Four locks | Second act, for the option on the strip | Second act | steps, any mix |
| Full-size preview | Advanced only | Full, in the row of views | act |
| Format | Strip: Format | Layout, Format: Format | steps |
| Mood | Strip: Mood | Style, Mood: Mood | steps |
| Energy | Strip: Energy | Style, Mood: Energy | steps |
| Style | - | Style, Style: Style | steps |
| Dialect | - | Style, Style: Dialect | steps |
| Modules: graphic | - | Style, Style: Graphic tiles | range 0 to 9 |
| Modules: photo | - | Style, Style: Photo tiles | range 0 to 4 |
| Modules: colour | - | Style, Style: Colour tiles | range 0 to 9 |
| Finish | Strip: Look | Style, Finish: Finish | steps |
| Off, Full | - | Style, Finish: Energy of finish | steps |
| Strength | - | Style, Finish: Strength | range 0 to 100 |
| New layout, graphic, type | - | Style, Finish: New part | act |
| Marks | - | Style, Finish: Marks | steps, any mix |
| Layout | Strip: Layout | Layout, Layout: Layout | steps |
| Title | - | Layout, Layout: Title size | steps |
| Turn | - | Layout, Layout: Turn | steps |
| Columns | - | Layout, Layout: Columns | steps |
| Margin | - | Layout, Layout: Margin | range 0 to 100 |
| Graphic share | - | Layout, Layout: Graphic share | range 0 to 100 |
| Crop | - | Layout, Edges: Crop | steps |
| Crop by | - | Layout, Edges: Crop by | range 0 to 100 |
| Axis | - | Layout, Edges: Axis | steps |
| Setting | - | Layout, Edges: Setting | steps |
| Horizon | - | Layout, Edges: Horizon | range 0 to 100 |
| Bar | - | Layout, Edges: Bar | range 0 to 100 |
| First graphic | - | Graphic, Graphic: First | steps |
| Second | - | Graphic, Graphic: Second | steps |
| Cut in | - | Graphic, Graphic: Cut in | steps |
| Cut as | - | Graphic, Graphic: Cut as | steps |
| Pattern | - | Graphic, Graphic: Pattern | steps |
| Tune: which | - | Graphic, Tune: Tune which | steps |
| Tune: the sliders of that graphic | - | Graphic, Tune: Count, Size, Line weight, Angle, Centre x, Centre y | range 2 to 40 |
| Elements | - | Graphic, Elements: Shuffle may use | steps, any mix |
| Extras | - | Graphic, Elements: Extras | steps |
| Sky | - | Graphic, Elements: Sky | steps |
| Pairing | Strip: Type | Type, Type: Pairing | steps |
| Weight | - | Type, Type: Weight | steps |
| Size cap | - | Type, Type: Size cap | range 0 to 100% |
| Tracking | - | Type, Type: Letter spacing | range 0 to 100 |
| Case | - | Type, Type: Case | steps |
| Fill | - | Type, Type details: Fill | steps |
| Underline | - | Type, Type details: Underline | steps |
| Paper edge | - | Type, Type details: Paper edge | switch |
| Add font | - | Type, Type details: My fonts | act |
| Palette | Strip: Colour | Colour, Palette: Palette | steps |
| Light, Dark | - | Colour, Palette: Ground | steps |
| New palettes | - | Colour, Palette: New palettes | act |
| Any style | - | Colour, Palette: Any style | switch |
| Shelf | - | Colour, Palette: Shelf | steps |
| Ground | - | Colour, Colours: Ground colour | steps |
| Ink | - | Colour, Colours: Ink colour | steps |
| Accents | - | Colour, Colours: Accent colour | steps |
| Reset colours | - | Colour, Colours: Reset colours | act |
| Headline | Tap the poster | Text, Words: Headline | text |
| Subhead | Tap the poster | Text, Words: Subhead | text |
| Data | - | Text, Words: Data | text |
| Caption | - | Text, Words: Caption | text |
| Rank of a layer | - | Text, Layers: Rank | steps |
| Place of a layer | - | Text, Layers: Place | steps |
| Which layer | - | Text, Layers: Layer | steps |
| Layer: up, down, on, remove, add | - | Text, Layers: This layer | act |
| Photo: add, remove, new crop | - | Photo, Photo: Photo | act |
| Role | - | Photo, Photo: Role | steps |
| Scale | - | Photo, Photo: Scale | range 100 to 250% |
| Across | - | Photo, Photo: Across | range 0 to 100 |
| Down | - | Photo, Photo: Down | range 0 to 100 |
| Focus | - | Photo, Photo: Focus point | switch |
| Treatment | - | Photo, Treatment: Treatment | steps |
| Colours of the treatment | - | Photo, Treatment: Two colours | steps |
| Contrast | - | Photo, Treatment: Contrast | range 0 to 100 |
| Screen, Pixel | - | Photo, Treatment: Screen | range 0 to 100 |
| Angle | - | Photo, Treatment: Screen angle | range 0 to 90 |
| Level, Colours | - | Photo, Treatment: Level | range 0 to 100 |
| Logo: add, replace, remove | - | Photo, Logo: Logo | act |
| Logo colour | - | Photo, Logo: Logo colour | steps |
| Drawn as | - | Photo, Logo: Drawn as | steps |
| Logo place | - | Photo, Logo: Logo place | steps |
| Logo size | - | Photo, Logo: Logo size | steps |
| Export: formats | - | Export: Formats, one or more | steps, any mix |
| Export: size | Export, on the strip | Export: Size | steps |
| Bleed | Export, on the strip | Export: Bleed | steps |
| File | Export, on the strip | Export: File | steps |
| Save, Share | Export, on the strip | Export | act |

### fnt

On the strip, in this order: Weight, Width, Contrast, Serifs, Shape, Square, Corners, Spacing, View; Kept once one is kept.
Sections in Advanced: Strokes, Serifs, Curves, Heights, Spacing, Letters.

| Today | Simple | Advanced | Kind |
|---|---|---|---|
| Your text | Tap the word, or the act Your text | The act Your text | text |
| Test 1 to 6 | - | Menu of the app name: Start from | steps |
| Delete | - | Menu of the app name: Delete my setting | act |
| Weight | Strip: Weight | Strokes, Strokes: Weight | range 0 to 100 |
| Width | Strip: Width | Strokes, Strokes: Width | range 0 to 100 |
| Contrast | Strip: Contrast | Strokes, Strokes: Contrast | range 0 to 100 |
| Serifs | Strip: Serifs | Serifs, Serifs: Serifs | range 0 to 100 |
| Shape | Strip: Shape | Curves, Curves: Shape | range 0 to 100 |
| Smooth to square | Strip: Square | Curves, Curves: Smooth to square | range 0 to 100 |
| Corners | Strip: Corners | Curves, Curves: Corners | range 0 to 100 |
| Old print | - | Spacing, Spacing: Old print | range 0 to 100 |
| Spacing | Strip: Spacing | Spacing, Spacing: Spacing | range 0 to 100 |
| a, one or two storeys | - | Letters, a and g: Letter a | steps |
| g, one or two storeys | - | Letters, a and g: Letter g | steps |
| Serif thickness | - | Serifs, Serifs: Serif thickness | range 0 to 100 |
| Serif curve | - | Serifs, Serifs: Serif curve | range 0 to 100 |
| Aperture | - | Curves, Curves: Aperture | range 0 to 100 |
| End cut | - | Curves, Curves: End cut | range 0 to 100 |
| X-height | - | Heights, Heights: Small letters | range 0 to 100 |
| Ascenders | - | Heights, Heights: Ascenders | range 0 to 100 |
| Descenders | - | Heights, Heights: Descenders | range 0 to 100 |
| Capital height | - | Heights, Heights: Capitals | range 0 to 100 |
| Capital widths | - | Heights, Heights: Capital widths | range 0 to 100 |
| Ink traps | - | Strokes, Joins: Ink traps | range 0 to 100 |
| Sharp points | - | Strokes, Joins: Sharp points | range 0 to 100 |
| Ten boxes and the mix | - | Letters, Decorative: Change capitals | steps, any mix |
| Set serifs to 0 | - | Letters, Decorative: Set serifs to 0 | act |
| Letter by letter | - | Letters, One letter: Letter by letter | steps, any mix |
| All plain | - | Letters, One letter: All plain | act |
| As a page | Strip: View, Page | View Page | steps |
| Which letters are wrong? | - | Menu of the app name: Which letters are wrong? | steps, any mix |
| Copy | - | Menu of the app name: Copy your result | act |
| Save TTF | Export, on the strip | Export | act |

### grv

On the strip, in this order: View, Vibe, Tempo, Section, Feel, Tone, Pump, Grit.
Sections in Advanced: Drums, Bass, Synth, Layer 1, Layer 2, Chords, Song, Mix.

| Today | Simple | Advanced | Kind |
|---|---|---|---|
| Play | Main act | Main act | act |
| Drop | Second act | Second act | act |
| Record | Export, on the strip | Export: Record | switch; while it runs the Export button has the point, says Stop, and ends it |
| New jam | - | Menu of the app name: Songs | act |
| Songs: open, rename, new, delete | - | Menu of the app name: Songs | act |
| Vibe and all vibes | Strip: Vibe | Song, Vibe: Vibe | steps |
| Dice, previous, next vibe | - | Song, Vibe: Next vibe | act |
| Lane on or off | Tap the lane, hold opens it in Advanced; Strip: Lanes (tablet) | Tap the lane | switch |
| Song grid | Strip: View, Song | View Song | surface |
| Tempo | Strip: Tempo | Song, Tempo: Tempo | range 60 to 180 bpm |
| Morph | - | Mix, Morph: Morph | switch |
| Harmony pad | Strip: View, Harmony; Strip: Notes (tablet) | View Harmony | surface |
| Section A to D | Strip: Section | Song, Section: Section | steps |
| Section: rename, copy, add, delete | - | Song, Section: This section | act |
| Edit without playing | - | Song, Section: Edit without playing | switch |
| Take: save, share | Export, on the strip | Export | act |
| Beat | - | Drums, Beat: Beat | steps |
| Drum sound | - | Drums, Beat: Sound | steps |
| Punch (drums, simple) | - | Drums, Beat: Punch | range 0 to 100 |
| Hats (simple) | - | Drums, Beat: Hats | range 0 to 100 |
| Level (drums) | - | Drums, Beat: Level | range 0 to 100 |
| Swing | - | Song, Tempo: Swing | range 0 to 100 |
| Steps: voice | - | Drums, Steps: Voice | steps |
| Steps: view | - | Drums, Steps: View | steps |
| Steps: cells | - | Drums, Steps: Steps | steps, any mix |
| Steps: reset | - | Drums, Steps: Reset beat | act |
| Kick | - | Drums, Kick: Kick | range 0 to 100 |
| Length | - | Drums, Kick: Kick length | range 0 to 100 |
| Tune | - | Drums, Kick: Tune | range 0 to 100 |
| K drive | - | Drums, Kick: Kick drive | range 0 to 100 |
| Click | - | Drums, Kick: Click | range 0 to 100 |
| Root | - | Drums, Kick: Root | switch |
| Kick pad | - | Drums, Kick: Kick pad | surface |
| Clap | - | Drums, Hats: Clap | range 0 to 100 |
| C decay | - | Drums, Hats: Clap decay | range 0 to 100 |
| Hat | - | Drums, Hats: Hat | range 0 to 100 |
| H decay | - | Drums, Hats: Hat decay | range 0 to 100 |
| Open | - | Drums, Hats: Open | range 0 to 100 |
| O decay | - | Drums, Hats: Open decay | range 0 to 100 |
| Perc | - | Drums, Kit: Perc | range 0 to 100 |
| P decay | - | Drums, Kit: Perc decay | range 0 to 100 |
| P pitch | - | Drums, Kit: Perc pitch | range 0 to 100 |
| Shaker | - | Drums, Kit: Shaker | range 0 to 100 |
| S decay | - | Drums, Kit: Shaker decay | range 0 to 100 |
| Bass rhythm | - | Bass, Rhythm: Rhythm | steps |
| Bright (bass) | - | Bass, Rhythm: Bright | range 0 to 100 |
| Weight | - | Bass, Rhythm: Weight | range 0 to 100 |
| Punch (bass, simple) | - | Bass, Rhythm: Punch | range 0 to 100 |
| Level (bass) | - | Bass, Rhythm: Level | range 0 to 100 |
| Bass sound | - | Bass, Sound: Sound | steps |
| Env amt | - | Bass, Sound: Env amount | range 0 to 100 |
| Attack | - | Bass, Sound: Attack | range 0 to 100 |
| Decay | - | Bass, Sound: Decay | range 0 to 100 |
| Drive | - | Bass, Sound: Drive | range 0 to 100 |
| Sub | - | Bass, Sound: Sub | range 0 to 100 |
| Glide | - | Bass, Sound: Glide | range 0 to 100 |
| Synth rhythm | - | Synth, Rhythm: Rhythm | steps |
| Synth sound | - | Synth, Rhythm: Sound | steps |
| Bright (synth) | - | Synth, Rhythm: Bright | range 0 to 100 |
| Punch (synth, simple) | - | Synth, Sound: Punch | range 0 to 100 |
| Space (synth) | - | Synth, Rhythm: Space | range 0 to 100 |
| Level (synth) | - | Synth, Rhythm: Level | range 0 to 100 |
| Detune | - | Synth, Sound: Detune | range 0 to 100 |
| Attack s | - | Synth, Sound: Attack | range 0 to 100 |
| Decay (synth) | - | Synth, Sound: Decay | range 0 to 100 |
| Release s | - | Synth, Sound: Release | range 0 to 100 |
| Filt env | - | Synth, Sound: Filter env | range 0 to 100 |
| Drive (synth) | - | Synth, Sound: Drive | range 0 to 100 |
| Drums on or off | - | Drums, Beat: On | switch |
| Drums: two effect slots | - | Drums, Effects: Slot | steps |
| Drums: slot on | - | Drums, Effects: Slot on | switch |
| Drums: effect, twelve | - | Drums, Effects: Effect | steps |
| Drums: three knobs | - | Drums, Effects: Amount, Effect rate, Effect mix | range 0 to 100 |
| Drums: cutoff | - | Drums, Filter: Cutoff | range 0 to 100 |
| Drums: resonance | - | Drums, Filter: Resonance | range 0 to 100 |
| Drums: delay | - | Drums, Filter: Delay | range 0 to 100 |
| Drums: reverb | - | Drums, Filter: Reverb | range 0 to 100 |
| Drums level | - | Mix, Levels: Drums level | range 0 to 100 |
| Bass on or off | - | Bass, Rhythm: On | switch |
| Bass: two effect slots | - | Bass, Effects: Slot | steps |
| Bass: slot on | - | Bass, Effects: Slot on | switch |
| Bass: effect, twelve | - | Bass, Effects: Effect | steps |
| Bass: three knobs | - | Bass, Effects: Amount, Effect rate, Effect mix | range 0 to 100 |
| Bass: cutoff | - | Bass, Filter: Cutoff | range 0 to 100 |
| Bass: resonance | - | Bass, Filter: Resonance | range 0 to 100 |
| Bass: delay | - | Bass, Filter: Delay | range 0 to 100 |
| Bass: reverb | - | Bass, Filter: Reverb | range 0 to 100 |
| Bass level | - | Mix, Levels: Bass level | range 0 to 100 |
| Bass: Wave | - | Bass, Mod: Wave | steps |
| Bass: FM ratio | - | Bass, Mod: FM ratio | range 1 to 8 |
| Bass: FM depth | - | Bass, Mod: FM depth | range 0 to 100 |
| Bass: LFO rate | - | Bass, Mod: LFO rate | range 0 to 100 |
| Bass: LFO | - | Bass, Mod: LFO | range 0 to 100 |
| Bass: Drift | - | Bass, Mod: Drift | range 0 to 100 |
| Bass: Drift s | - | Bass, Mod: Drift time | range 1 to 60 s |
| Synth on or off | - | Synth, Rhythm: On | switch |
| Synth: two effect slots | - | Synth, Effects: Slot | steps |
| Synth: slot on | - | Synth, Effects: Slot on | switch |
| Synth: effect, twelve | - | Synth, Effects: Effect | steps |
| Synth: three knobs | - | Synth, Effects: Amount, Effect rate, Effect mix | range 0 to 100 |
| Synth: cutoff | - | Synth, Filter: Cutoff | range 0 to 100 |
| Synth: resonance | - | Synth, Filter: Resonance | range 0 to 100 |
| Synth: delay | - | Synth, Filter: Delay | range 0 to 100 |
| Synth: reverb | - | Synth, Filter: Reverb | range 0 to 100 |
| Synth level | - | Mix, Levels: Synth level | range 0 to 100 |
| Synth: Wave | - | Synth, Mod: Wave | steps |
| Synth: FM ratio | - | Synth, Mod: FM ratio | range 1 to 8 |
| Synth: FM depth | - | Synth, Mod: FM depth | range 0 to 100 |
| Synth: LFO rate | - | Synth, Mod: LFO rate | range 0 to 100 |
| Synth: LFO | - | Synth, Mod: LFO | range 0 to 100 |
| Synth: Drift | - | Synth, Mod: Drift | range 0 to 100 |
| Synth: Drift s | - | Synth, Mod: Drift time | range 1 to 60 s |
| Layer 1 on or off | - | Layer 1, Notes: On | switch |
| Layer 1: two effect slots | - | Layer 1, Effects: Slot | steps |
| Layer 1: slot on | - | Layer 1, Effects: Slot on | switch |
| Layer 1: effect, twelve | - | Layer 1, Effects: Effect | steps |
| Layer 1: three knobs | - | Layer 1, Effects: Amount, Effect rate, Effect mix | range 0 to 100 |
| Layer 1: cutoff | - | Layer 1, Filter: Cutoff | range 0 to 100 |
| Layer 1: resonance | - | Layer 1, Filter: Resonance | range 0 to 100 |
| Layer 1: delay | - | Layer 1, Filter: Delay | range 0 to 100 |
| Layer 1: reverb | - | Layer 1, Filter: Reverb | range 0 to 100 |
| Layer 1 level | - | Mix, Levels: Layer 1 level | range 0 to 100 |
| Layer 1: Wave | - | Layer 1, Mod: Wave | steps |
| Layer 1: FM ratio | - | Layer 1, Mod: FM ratio | range 1 to 8 |
| Layer 1: FM depth | - | Layer 1, Mod: FM depth | range 0 to 100 |
| Layer 1: LFO rate | - | Layer 1, Mod: LFO rate | range 0 to 100 |
| Layer 1: LFO | - | Layer 1, Mod: LFO | range 0 to 100 |
| Layer 1: Drift | - | Layer 1, Mod: Drift | range 0 to 100 |
| Layer 1: Drift s | - | Layer 1, Mod: Drift time | range 1 to 60 s |
| Layer 2 on or off | - | Layer 2, Notes: On | switch |
| Layer 2: two effect slots | - | Layer 2, Effects: Slot | steps |
| Layer 2: slot on | - | Layer 2, Effects: Slot on | switch |
| Layer 2: effect, twelve | - | Layer 2, Effects: Effect | steps |
| Layer 2: three knobs | - | Layer 2, Effects: Amount, Effect rate, Effect mix | range 0 to 100 |
| Layer 2: cutoff | - | Layer 2, Filter: Cutoff | range 0 to 100 |
| Layer 2: resonance | - | Layer 2, Filter: Resonance | range 0 to 100 |
| Layer 2: delay | - | Layer 2, Filter: Delay | range 0 to 100 |
| Layer 2: reverb | - | Layer 2, Filter: Reverb | range 0 to 100 |
| Layer 2 level | - | Mix, Levels: Layer 2 level | range 0 to 100 |
| Layer 2: Wave | - | Layer 2, Mod: Wave | steps |
| Layer 2: FM ratio | - | Layer 2, Mod: FM ratio | range 1 to 8 |
| Layer 2: FM depth | - | Layer 2, Mod: FM depth | range 0 to 100 |
| Layer 2: LFO rate | - | Layer 2, Mod: LFO rate | range 0 to 100 |
| Layer 2: LFO | - | Layer 2, Mod: LFO | range 0 to 100 |
| Layer 2: Drift | - | Layer 2, Mod: Drift | range 0 to 100 |
| Layer 2: Drift s | - | Layer 2, Mod: Drift time | range 1 to 60 s |
| Layer 1 mode | - | Layer 1, Notes: Mode | steps |
| Layer 1 new idea, back | - | Layer 1, Notes: New notes | act |
| Layer 1 lead style | - | Layer 1, Notes: Lead style | steps |
| Layer 1 Busy | - | Layer 1, Notes: Busy | range 0 to 100 |
| Layer 1 Evolve | - | Layer 1, Notes: Evolve | range 0 to 100 |
| Layer 1 Level | - | Layer 1, Notes: Level | range 0 to 100 |
| Layer 1 Bright | - | Layer 1, Sound: Bright | range 0 to 100 |
| Layer 1 Space | - | Layer 1, Sound: Space | range 0 to 100 |
| Layer 1 Lock | - | Layer 1, Lead: Lock | range 0 to 100 |
| Layer 1 Shape | - | Layer 1, Lead: Shape | range 0 to 5 |
| Layer 1 Range | - | Layer 1, Lead: Range | range 0 to 100 |
| Layer 1 Register | - | Layer 1, Lead: Register | range 0 to 100 |
| Layer 1 Tension | - | Layer 1, Lead: Tension | range 0 to 100 |
| Layer 1 Note length | - | Layer 1, Lead: Note length | range 0 to 100 |
| Layer 1 Phrase | - | Layer 1, Lead: Phrase | range 1 to 8 |
| Layer 1 Variation | - | Layer 1, Feel: Variation | range 0 to 100 |
| Layer 1 Repeats | - | Layer 1, Feel: Repeats | range 0 to 100 |
| Layer 1 Slide | - | Layer 1, Feel: Slide | range 0 to 100 |
| Layer 1 Accent | - | Layer 1, Feel: Accent | range 0 to 100 |
| Layer 1 Pulse hits | - | Layer 1, Feel: Pulse hits | range 1 to 16 |
| Layer 1 Rotate | - | Layer 1, Feel: Rotate | range 0 to 15 |
| Layer 1 Pulse length | - | Layer 1, Feel: Pulse length | range 2 to 16 |
| Layer 1 arp Direction | - | Layer 1, Arp: Direction | steps |
| Layer 1 arp Rate | - | Layer 1, Arp: Rate | steps |
| Layer 1 arp Octaves | - | Layer 1, Arp: Octaves | steps |
| Layer 1 arp Gate | - | Layer 1, Arp: Gate | range 0 to 100 |
| Layer 1 Voicing | - | Layer 1, Pad: Voicing | range 0 to 100 |
| Layer 1 Drone | - | Layer 1, Drone: Drone | steps |
| Layer 1 Attack | - | Layer 1, Sound: Attack | range 0 to 100 |
| Layer 1 Decay | - | Layer 1, Sound: Decay | range 0 to 100 |
| Layer 1 Sustain | - | Layer 1, Sound: Sustain | range 0 to 100 |
| Layer 1 Release | - | Layer 1, Sound: Release | range 0 to 100 |
| Layer 1 Drive | - | Layer 1, Sound: Drive | range 0 to 100 |
| Layer 2 mode | - | Layer 2, Notes: Mode | steps |
| Layer 2 new idea, back | - | Layer 2, Notes: New notes | act |
| Layer 2 lead style | - | Layer 2, Notes: Lead style | steps |
| Layer 2 Busy | - | Layer 2, Notes: Busy | range 0 to 100 |
| Layer 2 Evolve | - | Layer 2, Notes: Evolve | range 0 to 100 |
| Layer 2 Level | - | Layer 2, Notes: Level | range 0 to 100 |
| Layer 2 Bright | - | Layer 2, Sound: Bright | range 0 to 100 |
| Layer 2 Space | - | Layer 2, Sound: Space | range 0 to 100 |
| Layer 2 Lock | - | Layer 2, Lead: Lock | range 0 to 100 |
| Layer 2 Shape | - | Layer 2, Lead: Shape | range 0 to 5 |
| Layer 2 Range | - | Layer 2, Lead: Range | range 0 to 100 |
| Layer 2 Register | - | Layer 2, Lead: Register | range 0 to 100 |
| Layer 2 Tension | - | Layer 2, Lead: Tension | range 0 to 100 |
| Layer 2 Note length | - | Layer 2, Lead: Note length | range 0 to 100 |
| Layer 2 Phrase | - | Layer 2, Lead: Phrase | range 1 to 8 |
| Layer 2 Variation | - | Layer 2, Feel: Variation | range 0 to 100 |
| Layer 2 Repeats | - | Layer 2, Feel: Repeats | range 0 to 100 |
| Layer 2 Slide | - | Layer 2, Feel: Slide | range 0 to 100 |
| Layer 2 Accent | - | Layer 2, Feel: Accent | range 0 to 100 |
| Layer 2 Pulse hits | - | Layer 2, Feel: Pulse hits | range 1 to 16 |
| Layer 2 Rotate | - | Layer 2, Feel: Rotate | range 0 to 15 |
| Layer 2 Pulse length | - | Layer 2, Feel: Pulse length | range 2 to 16 |
| Layer 2 arp Direction | - | Layer 2, Arp: Direction | steps |
| Layer 2 arp Rate | - | Layer 2, Arp: Rate | steps |
| Layer 2 arp Octaves | - | Layer 2, Arp: Octaves | steps |
| Layer 2 arp Gate | - | Layer 2, Arp: Gate | range 0 to 100 |
| Layer 2 Voicing | - | Layer 2, Pad: Voicing | range 0 to 100 |
| Layer 2 Drone | - | Layer 2, Drone: Drone | steps |
| Layer 2 Attack | - | Layer 2, Sound: Attack | range 0 to 100 |
| Layer 2 Decay | - | Layer 2, Sound: Decay | range 0 to 100 |
| Layer 2 Sustain | - | Layer 2, Sound: Sustain | range 0 to 100 |
| Layer 2 Release | - | Layer 2, Sound: Release | range 0 to 100 |
| Layer 2 Drive | - | Layer 2, Sound: Drive | range 0 to 100 |
| Feel of the chords | Strip: Feel | Chords, Library: Feel | steps |
| Progression | - | Chords, Library: Progression | steps |
| Lower, higher | - | Chords, Library: Key step | steps |
| Seven chords | - | Chords, Steps: Add chord | act |
| Chord in the row | - | Chords, Steps: Selected | steps |
| Left, right, length, remove | - | Chords, Steps: Change it | act |
| Mood of the key | - | Chords, Key: Mood | steps |
| Key | - | Chords, Key: Key | steps |
| Colour of the harmony pad | - | Chords, Harmony pad: Colour | steps |
| Who follows | - | Chords, Harmony pad: Follow the pad | steps, any mix |
| Latch | - | Chords, Harmony pad: Latch | switch |
| Filter, Tone | Strip: Tone | Mix, Master: Tone | range 0 to 100 |
| Pump | Strip: Pump | Mix, Master: Pump | range 0 to 100 |
| Saturate, Grit | Strip: Grit | Mix, Master: Grit | range 0 to 100 |
| Six punch pads | - | Mix, Punch: Punch pads | act |
| Tail | - | Mix, Room: Tail | range 0 to 100 |
| Air | - | Mix, Room: Air | range 0 to 100 |
| Lo-fi | - | Mix, Room: Lo-fi | switch |
| Build | - | Mix, Drop: Build | steps |
| Cliffhanger | - | Mix, Drop: Cliffhanger | steps |
| Wind-down | - | Mix, Drop: Wind-down | steps |
| Width | - | Mix, Drop: Drop width | range 0 to 100 |
| Morph moves | - | Mix, Morph: Morph moves | steps, any mix |
| Morph speed | - | Mix, Morph: Morph speed | range 0 to 100 |
| Depth | - | Mix, Morph: Morph depth | range 0 to 100 |
| Audio | - | Menu of the app name: Audio | steps |
| Motion | - | Menu of the app name: Motion | steps |

### esc

On the strip, in this order: View, Mood (in Breathe: Breath), Sounds, Volume, Timer, Colour, Scene.
Sections in Advanced: Melody, Sounds, Look, Touch, Timer.

| Today | Simple | Advanced | Kind |
|---|---|---|---|
| Play | Main act | Main act | act |
| See | Second act | Second act | act |
| Listen, Play, Breathe | Strip: View | The row of views | steps |
| The pan, nine fields | Tap the pan; Strip: Fields (tablet) | Tap the pan | surface |
| Four breaths | Strip: Breath | Melody, Breath: Breath | steps |
| Stop and again | Tap the ring | Tap the ring | act |
| Mood | Strip: Mood | Melody, Mood: Mood | steps |
| Sounds, six | Strip: Sounds | Sounds, Sounds: Sounds, any mix | steps, any mix |
| Background | Strip: Volume | Sounds, Sounds: Background | range 0 to 100 |
| Pace of change | - | Melody, Mood: Pace of change | range 0 to 100 |
| Next pattern | - | Melody, Mood: Next pattern | act |
| Colour | Strip: Colour | Look, Colour: Colour | steps |
| Scene | Strip: Scene | Look, Scene: Scene | steps |
| Pad: tap, slide | - | Touch, Touch: Pad | steps |
| Haptics | - | Touch, Touch: Haptics | steps |
| Stop after | Strip: Timer | Timer, Timer: Stop after | steps |
| Play starts | - | Timer, Timer: Play starts | steps |
| Motion | - | Look, Scene: Motion | steps |
| Auto-hide in See | - | Look, Scene: Auto-hide in See | steps |

### video

New, and not a mirror of a real app: the list is of the first version in the suite.
On the strip, in this order: Motion, Amount, Pace, React, Who reacts, Sound, Length.
Sections in Advanced: Motion, Sound, Parts, Loop.

| Today | Simple | Advanced | Kind |
|---|---|---|---|
| Play | Main act | Main act | act |
| Shuffle | Second act | Second act | act |
| Keep | Last act | Last act | act |
| Motion | Strip: Motion | Motion, Motion: Motion | steps |
| Amount | Strip: Amount | Motion, Motion: Amount | range 0 to 100 |
| Pace | Strip: Pace | Motion, Motion: Pace | range 1 to 8 |
| React | Strip: React | Sound, Sound: React | range 0 to 100 |
| Who reacts | Strip: Who reacts | Sound, Sound: Who reacts | steps |
| Sound | Strip: Sound | Sound, Sound: Sound | steps |
| Length | Strip: Length | Loop, Length: Length | steps |
| Order | - | Motion, Order: Order | steps |
| Apart | - | Motion, Order: Apart | range 0 to 100 |
| Snap | - | Motion, Order: Snap | range 0 to 100 |
| Afterglow | - | Sound, Sound: Afterglow | range 0 to 100 |
| Title: moves | - | Parts, Title: Moves | steps |
| Title: hears | - | Parts, Title: Hears | steps |
| Title: how much | - | Parts, Title: How much | range 0 to 100 |
| Small text: moves | - | Parts, Small text: Moves | steps |
| Small text: hears | - | Parts, Small text: Hears | steps |
| Small text: how much | - | Parts, Small text: How much | range 0 to 100 |
| Shapes: moves | - | Parts, Shapes: Moves | steps |
| Shapes: hears | - | Parts, Shapes: Hears | steps |
| Shapes: how much | - | Parts, Shapes: How much | range 0 to 100 |
| Planes: moves | - | Parts, Planes: Moves | steps |
| Planes: hears | - | Parts, Planes: Hears | steps |
| Planes: how much | - | Parts, Planes: How much | range 0 to 100 |
| Poster | - | Loop, Poster: Poster | act |
| Follow rstr | - | Loop, Poster: Follow rstr | switch |
| Frames | Export | Export: Frames | steps |
| With sound | Export | Export: With sound | switch |
