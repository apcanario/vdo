// What the suite uses of the engine of fnt. The files are in apps/fnt/, as they are in its repo. The engine is TypeScript of the same kind as
// the suite, so its own types are used: there is no doors/fnt.d.ts to keep in step.
export { build, fontFile, place, type Kept } from '../apps/fnt/src/font/build.ts';
export { outlines } from '../apps/fnt/src/font/join.ts'; // `fontFile` loads it when it is needed; named here, it is in the one bundle
export { ALL, aOf, ends, gOf, inside, NAMES, shown, START, STOPS, values } from '../apps/fnt/src/engine/sliders.ts';
export { FAMILIES, formed, FORMS, NAME, type Deco, type Form } from '../apps/fnt/src/engine/deco.ts';
export { plan } from '../apps/fnt/src/engine/letters.ts';
export { GLYPHS } from '../apps/fnt/src/engine/glyphs.ts';
export { inside9 } from '../apps/fnt/src/engine/old-range.ts';
export { TEN, TESTS } from '../apps/fnt/src/engine/tests.ts';
export { missing } from '../apps/fnt/src/ui/live-font.ts';
export { Settings } from '../apps/fnt/src/ui/settings.ts';
export type { Contour, Setting, SliderKey } from '../apps/fnt/src/engine/types.ts';
