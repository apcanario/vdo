// How the flat forms answer a hand: the sheet swells under the finger and is pulled along like cloth. To the right: more forms; up: heavier ones.
import type { Answer } from '../../engine/types.ts';
import { behind, WAYS } from '../../engine/feel.ts';
import { pack } from '../../play/hand.ts';
const mix = (a: number, b: number, k: number) => Math.max(0, Math.min(1, a + (b - a) * k));
/** Where it went: a row of flat discs that get smaller, in the ink on the ground and in the ground on the ink. The finger itself has a ring. */
const END = 'o=vec4(col,1);\n}';
const mark = (s: string) => { if (!s.endsWith(END)) throw new Error('the shader has another end'); return `${s.slice(0, -END.length)}if(F[0].w>.5){
    float z=min(res.x,res.y),k=0.;vec2 a=(gl_FragCoord.xy-corner-res*.5)/z;for(int i=0;i<${WAYS};i++){float r=.042*F[${2 + WAYS}+i/4][i%4];if(r>.001)k=max(k,clamp((r-length(a-F[2+i].xy))*z+.5,0.,1.));}
    float r=.075+.03*F[0].z,b=length(a-F[0].xy);k=max(k,clamp((.006*max(0.,F[0].z)-abs(b-r))*z+.5,0.,1.)*step(.02,F[0].z));vec3 one=L[5].xyz;col=mix(col,distance(col,one)<distance(col,ground)?ground:one,k);}
  ${END}`; };
export const ANSWER: Answer = {
  shade: s => mark(behind('vec2 p=(gl_FragCoord.xy-corner-res*.5)/px;')(s)),
  look: (l, t) => ({ density: mix(l.density, .22 + .56 * (t.x / t.w * .5 + .5), t.k), size: mix(l.size, .2 + .65 * (t.y / t.h * .5 + .5), t.k), trail: l.trail }),
  hand: (f, t) => { f.hand = pack(t, .66, 0, .3); return f; },
};
