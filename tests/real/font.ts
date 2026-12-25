// A font file as fnt makes it, for the way from fnt into rstr. `join` is named here so that it is loaded with the rest.
import { build } from '../../apps/fnt/src/font/build.ts';
import { outlines } from '../../apps/fnt/src/font/join.ts';
import { START } from '../../apps/fnt/src/engine/sliders.ts';
export const font = (name: string, set: object): Uint8Array => new Uint8Array(build({ ...START, ...set }, { clean: true, name, outlines }) as unknown as ArrayBuffer);
