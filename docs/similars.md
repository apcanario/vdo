# Similars: a scene of one theme, and what another theme makes of it

The scenes are behind one switch, `SIMILARS` in `src/themes/similars.ts`. It is off until the owner has seen them. `VITE_SIMILARS=on npm run build` makes a build with them; for good, write `true` there.

![Each new scene at four moments, beside its relative](similars.jpg)

`node tools/similars.mjs` makes this picture again (after a build with the switch on).

## The table
**Bold**: new. A dash: stays empty, and why stands below.

| Idea | Swiss | Phosphor | Brutalist | Liquid |
|---|---|---|---|---|
| Tunnel | Corridor, Funnel | Tunnel, Hoops | Hall | **Tunnel** |
| Waves | Waves, Dot waves | Hills | **Waves** | **Waves**, Stream |
| Smoke | - | Smoke | - | **Smoke** |
| Sound bars | Stripes | Sound bars | **Sound bars** | - |
| Swarm | **Swarm** | Swarm | Rubble | - |
| Constellations | tried, out | Constellations | - | - |
| Rings | Rings | Hoops | tried, out | Tunnel, Ink drops |
| Galaxy | Swarm | Galaxy | - | Smoke has its curls |
| Ball, globe | Ball, Globe, Bulge | Sphere | Cut disc | - |
| Rain | - | Sign rain | - | Ink drops |
| Ribbon, knot | Swarm | Ribbon, Knot | - | Combed ink |
| Tiles, blocks | Tiles, Triangles, Cubes | - | Blocks, Letters, Towers | - |

- Liquid has no ball, no globe, no knot: they need a light side, and Liquid is flat.
- Brutalist has no smoke, galaxy, rain or ribbon: nothing there is light or soft. Hall is its tunnel.
- Swiss has no smoke and no rain: with flat forms they are dirt.
- Phosphor gets nothing new: it has the most scenes, and most ideas began there.

## The six
| Scene | What it is | What happens in five minutes |
|---|---|---|
| Liquid, Tunnel | rings of ink that widen without end | the eye wanders, becomes two and one again; rings bend into lobes that wind up; many and few |
| Liquid, Waves | sheets of water, one over the other, with lines of foam | long swells and crests, from another side after a while; steep and calm, fine and huge |
| Liquid, Smoke | a thread of ink that eddies roll up into heads and curls | it gets thick and thin, leans, its lines get many and few; no curl comes twice |
| Brutalist, Sound bars | columns that drop; the cap stands in the air and falls after them | they stand, hang, grow from the middle to both sides, lie down; cuts open in them. Bass is at the left, high notes at the right |
| Brutalist, Waves | walls one behind the other; the top of each is a wave in steps | long and short waves, high and low; gaps open between the slabs; the picture tips over by quarters |
| Swiss, Swarm | a band of dots that turns and folds in space; what is near is large | dots become dashes, the band twists, gets near, scatters a little and finds its places |

## Tried, and out
- **Constellations in Swiss**: first figures of stars with lines, then bodies that turn (cube, twenty faces). Two reviewers said out: a diagram, much of it empty.
- **Rings in Brutalist**: rings that turn as a lock, then rings that are thrown against each other. Weak for three of four reviewers: one idea for five minutes. The code is in the history of the branch, one commit before it went.

Each reviewer saw only the pictures and the words of the owner. Their last word: Tunnel, Waves (Liquid), Smoke, Swarm and Waves (Brutalist) good; Sound bars good, only just.

## When the switch goes on
- `tests/swiss.test.mjs` needs its new number: the shader of Swiss gets one more kind of layer. The numbers of the sixteen scenes of before do not change.
- With one more scene the walks of Swiss take another way, and three films in the tests then meet weak spots of scenes of today: 2.5 flashes in a second in the change of Triangles to Dot waves to Dots and in Cubes, and a full screen of .6 s from Half circles to Ball. With the switch off another seed finds the first kind too (`SEED=1000`). These doors have to be mended first; the limits stay.
