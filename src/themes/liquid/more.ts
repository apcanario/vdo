// Scenes of Liquid that have a relative in another theme: Tunnel and Smoke of Phosphor, Waves of Swiss. Here each is what ink on water can do of it:
// flat, seen from above.
import type { Entry, Scene } from '../../engine/types.ts';
import { among, energy, roam, tide, wave } from '../../engine/life.ts';
import { luck, make, push } from './scenes.ts';
import { clamp, mix, scale, soft, type Act } from './water.ts';

const TAU = Math.PI * 2, { sin, cos, floor, min } = Math;
/** After so many rings or sheets the same ones come again: a loop moves by a whole number of them. */
const AGAIN = 12;

// ---- Tunnel: rings of ink that widen without end from an eye that wanders; the water bends them into lobes, and the lobes wind up ----
const Tunnel = make({
  id: 'ink-tunnel', name: 'Tunnel', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    const L = c.life, full = energy(L), feed = push(c), who = roam(L, 41, 9, c.v[0]), many = 3.1 * 2 ** ((c.density - .5) * 1.5) * among(L, [1, .7, 1.4, .85], 53, 19, 0, true) * (1 + .5 * soft(clamp(tide(L, 89, .62) * 2.6 - .8))), apart = .36 * soft(clamp(tide(L, 89, .62) * 2.6 - .8)), turn = TAU * L / 127 + c.v[2] * 3, wind = mix(.6, 2.6, tide(L, 67, .1)) * (c.v[2] < .5 ? 1 : -1), lobes = [3, 2, 4, 2, 5, 3][(who.i + floor(c.v[0] * 6)) % 6], bent = min(1.5 / lobes ** .55 * who.much * mix(.5, 1, full), many * .7 / Math.abs(wind));
    return { acts: [], thing: { kind: 3, n: [
      .27 * c.w * wave(L, 43, c.v[1]), .25 * c.h * wave(L, 59, c.v[3]), many, t / beats * AGAIN + L / 19 + .8 * feed,
      bent, lobes, wind, TAU * L / 47,
      .4 * wave(L, 31), TAU * L / 23, clamp(.3 * scale(c, 1.3) * 2 ** (.7 * wave(L, 71)) * (1 + feed), .1, .8), clamp(.86 * scale(c, .3) + .1 * wave(L, 37), .5, .97),
      Math.log(min(.26, .07 * scale(c, 1.2) * 2 ** (1.1 * wave(L, 83, -.2)) * (1 + .8 * feed))), 0, apart * cos(turn) * min(1, c.w), apart * sin(turn) * min(1.3, c.h)] }, warp: .015 + .035 * tide(L, 97) * full, fine: 3, round: t / beats * TAU };
  },
});

// ---- Waves: sheets of water that run up a beach one over the other, each with its own scalloped edge and lines of foam behind it ----
const Waves = make({
  id: 'surf', name: 'Waves', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    const L = c.life, full = energy(L), feed = push(c), way = (c.v[0] < .5 ? .5 : -.5) * Math.PI + (c.v[2] - .5) * .8 + among(L, [0, .5, -.4, .9, .2], 59, 23), many = 3.4 * 2 ** ((c.density - .5) * 1.5) * among(L, [1, .6, 1.45, .8], 67, 25, 0, true), a = t / beats * TAU * 2;
    return { acts: [], thing: { kind: 4, n: [
      cos(way) * many, sin(way) * many, -(t / beats * AGAIN / 2 + .16 * sin(a) + L / 29), mix(.62, 1.4, full) * (1 + .12 * feed),
      3.1 * 2 ** ((.5 - c.size) * 1.1) * among(L, [1, 1.6, .62, 1.25], 47, 17, 0, true), .3 + .25 * c.v[3], .5 * wave(L, 37), .7 * wave(L, 53),
      clamp(.085 * scale(c) * 2 ** wave(L, 61) * (1 + .5 * feed), .02, .2), mix(.16, .34, tide(L, 43)), .5 + .5 * wave(L, 109), 0,
      0, 0, 0, 0] }, warp: .02 + .03 * tide(L, 89), fine: 2.4, round: t / beats * TAU };
  },
});

// ---- Smoke: a thread of ink rises through water; eddies come up with it, in pairs and alone, and roll it up into heads and curls ----
const Smoke = make({
  id: 'ink-smoke', name: 'Smoke', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    const L = c.life, full = energy(L), feed = push(c), a = t / beats * TAU, lean = among(L, [0, .35, -.3, .6, -.15], 59, 25) + (c.v[0] - .5) * .4, S = sin(lean), C = cos(lean), threads = Math.max(1, Math.round(c.w * 1.1)), apart = c.w / threads * 1.25, tall = c.h * 1.5, n = threads > 1 ? 5 : 6, up = L / 9, acts: Act[] = [], size = scale(c, .9) * 2 ** (.6 * wave(L, 73));
    /** The thread stands at 0 in its own directions, and sways. */ const sway = (y: number) => .07 * sin(y * 3.1 - TAU * L / 23) + .03 * sin(sin(a) + y * 5);
    for (let k = 0; k < threads; k++) for (let j = 0; j < n; j++) {
      const own = up + k * .5, id = floor(own) - j, age = (own - floor(own) + j) / n, y = (age - .5) * tall, l = (q: number) => luck(c, id, k, q), side = l(1) < .5 ? 1 : -1, r = (.05 + .13 * age) * (.75 + .6 * l(2)) * size, roll = (2.2 + 4.6 * age) * soft(age * 5) * soft((1 - age) * 4) * mix(.7, 1.15, full) * (1 + .3 * feed), X = (k - (threads - 1) / 2) * apart + sway(y), both = l(3) < .5;
      for (const s of both ? [1, -1] : [side]) { const x = X + s * r * (both ? 1.05 : .8), Y = y + (both ? 0 : .3 * r); acts.push({ do: 'eddy', x: x * C - Y * S, y: x * S + Y * C, ring: 0, wide: r * .8, turn: s * roll * (both ? 1 : 1.25) }); }
    }
    return { acts, thing: { kind: 5, n: [
      C, S, apart, (threads % 2 ? 0 : .5),
      (.085 + .07 * full) * scale(c, 1.1) * (1 + .45 * feed), 3.4 * 2 ** ((c.density - .5) * 1.4) * among(L, [1, 1.5, .75, 1.25], 67, 25, 0, true), .5 + .45 * wave(L, 47), TAU * L / 23,
      .5 * sin(a), clamp(.34 * scale(c, .6) * 2 ** (.6 * wave(L, 61)), .12, .6), .16 + .2 * full, 0,
      0, 0, 0, 0] } };
  },
});

// ---- Cells: drops of ink so close that each has the sides of its neighbours; clear water is only a net between them, and rings run inwards in some ----
const Cells = make({
  id: 'ink-cells', name: 'Cells', beats: 12, states: ['one', 'dots'],
  at(t, c, beats) {
    const L = c.life, full = energy(L), feed = push(c), a = t / beats * TAU, way = TAU * L / 211 + c.v[2] * 3, many = 3.1 * 2 ** ((c.density - .5) * 1.5) * among(L, [1, 1.7, .62, 1.25], 57, 21, 0, true);
    return { acts: [], thing: { kind: 6, n: [
      many, 3 * c.v[0] + L / 31, 7 * c.v[1] + .8 * wave(L, 73), a,
      .18 + .2 * full, clamp(.075 * 2 ** ((.5 - c.size) * 2.6) * 2 ** (1.2 * wave(L, 47)) * (1 - .55 * feed), .012, .24), 5.2 * among(L, [1, .6, 1.5, .8], 43, 17, 0, true), t / beats * 3,
      cos(way), sin(way), 2 ** (.75 * wave(L, 89, c.v[3])), mix(.3, .95, tide(L, 67, .05)),
      .72 - .2 * wave(L, 109), mix(.35, .62, tide(L, 53)), TAU * L / 37, 0] }, warp: .02 + .05 * tide(L, 97) * full, fine: 2.6, round: a };
  },
});

export const MORE: Scene[] = [Tunnel, Waves, Smoke, Cells];
export const MORE_ENTRIES: Entry[] = [
  { scene: 'ink-tunnel', seed: 53, palette: 'magma', inks: 2, speed: 38, density: 50, size: 50, pool: ['ink-tunnel', 'contour', 'surf', 'drops'] },
  { scene: 'surf', seed: 66, palette: 'lagoon', inks: 2, speed: 35, density: 50, size: 50, pool: ['surf', 'eddies', 'comb', 'ink-smoke'] },
  { scene: 'ink-smoke', seed: 78, palette: 'petrol', inks: 2, speed: 32, density: 50, size: 50, pool: ['ink-smoke', 'drops', 'contour', 'surf'] },
  { scene: 'ink-cells', seed: 91, palette: 'syrup', inks: 2, speed: 35, density: 50, size: 50, pool: ['ink-cells', 'drops', 'contour', 'ink-tunnel'] },
];
/** Their part of the shader. It says how much ink is at the point p, and which one: `ink`, `hue`.
 *  3, rings: where the eye is, how many, how far they have come | lobes: how deep, how many, how wound up, turned | a sway, turned; how wide a thin one is and a broad one | the eye: radius; half the way between the two that it can part into
 *  4, sheets: direction and how many, how far; how deep their edges are | how fine, how sharp, two slow drifts | foam: how wide, how far behind, how much
 *  5, threads: direction, how far apart, 0 or half of it | how wide, how many lines beside it, the other ink in it, a drift | a sway, how wide a line is, how far the lines reach
 *  6, cells: how many, where, a round of their way | how far each goes on it, the net: how wide, rings: how many, how far they have come | direction and how much they are pulled long, how many have rings | how many have the first ink, how wide a ring is, a slow round */
export const MORE_SHADER = /* glsl */`if(l.x>2.5){vec4 A=L[6],B=L[7],C=L[8],D=L[9];
    if(l.x<3.5){float r=length(p-A.xy);vec2 e=p-A.xy*exp(-1.7*r);vec2 g=e+D.zw;e-=D.zw;float y=.25*log((dot(e,e)+1e-9)*(dot(g,g)+1e-9)),u=atan(e.y,e.x),v=atan(g.y,g.x),x=y*A.z-A.w+B.x*cos(ceil(B.y*.5)*u+floor(B.y*.5)*v+B.z*y+B.w)+C.x*cos(u-C.y),m=wide(x)+1e-5,id=mod(floor(x),12.),k=luck(id+.5);
      ink=cover(abs(fract(x)-.5)*2.,k>.45?C.w:C.z*(.6+k),m);hue=step(.72,luck(id+7.3));float R=(x+A.w)/A.z,i=clamp(.5-(R-D.x)/wide(R),0.,1.);ink=mix(ink,1.,i);hue=mix(hue,1.,i);}
    else if(l.x<4.5){float x=dot(p,A.xy)+A.z,u=dot(p,vec2(-A.y,A.x))/length(A.xy),m=wide(x)+.4*A.w*B.x*wide(u)+1e-5;ink=0.;
      for(int j=1;j>-2;j--){float k=floor(x)+float(j),id=mod(k,6.),z=mix(.6,1.5,luck(id+6.1)),a=u*B.x*z+luck(id+.3)*6.28+B.z*(luck(id+4.1)-.5)*4.,b=u*B.x*2.3*z+luck(id+9.7)*6.28+B.w*(luck(id+2.6)-.5)*5.,s=luck(id+8.8)<B.y?.7*sqrt(abs(sin(a))+1e-4)+.3*sqrt(abs(sin(b))+1e-4):.72*(.5-.5*cos(a*1.15))+.28*(.5-.5*cos(b*.85+a)),g=k+A.w*s*mix(.3,1.15,luck(id+5.4))-x,in_=clamp(.5+g/m,0.,1.);
        float q=mod(id,3.),I=q<.5?1.:q<1.5?0.:1.,H=q<1.5?0.:1.,f=max(cover(abs(g-C.y),C.x,m),cover(abs(g-C.y*2.1),C.x*.45,m)*step(.3,C.z));f=max(f,cover(abs(g),C.x*.6,m)*(1.-I));I=mix(I,1.-I,f);ink=mix(ink,I,in_);hue=mix(hue,H,in_);}}
    else if(l.x>5.5){vec2 q=vec2(dot(p,C.xy),dot(p,vec2(-C.y,C.x))*C.z)*A.x+A.yz,n=floor(q),f=q-n,g=vec2(0),near=vec2(0);float d=9.,sum=0.,m=max(wide(q.x),wide(q.y))*.8;
      #define SEAT(c) (vec2(.5)+B.x*sin(6.2832*vec2(luck(mod(c.x,64.)+mod(c.y,64.)*61.),luck(mod(c.x,64.)*67.+mod(c.y,64.)+.37))+vec2(A.w+D.z,A.w*2.-D.z)))
      for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 h=vec2(i,j),c=n+h,r=h+SEAT(c)-f;float e=dot(r,r);if(e<d){d=e;near=r;g=h;}}
      for(int j=-2;j<3;j++)for(int i=-2;i<3;i++){vec2 h=g+vec2(i,j),c=n+h,r=h+SEAT(c)-f,e=r-near;if(dot(e,e)>1e-5)sum+=exp(-22.*dot(.5*(near+r),normalize(e)));}
      // how far it is to the side of the cell, and round in its corners
      vec2 c=n+g;float s=-log(sum+1e-20)/22.-B.y,k=luck(mod(c.x,64.)*3.7+mod(c.y,64.)*41.3);ink=clamp(.5+s/m,0.,1.);ink*=cover(abs(fract(s*B.z*(.7+.6*k)-B.w*(k<.5?1.:2.)+k)-.5)*2.,mix(1.,D.y,smoothstep(0.,.08,C.w-fract(k*7.3))),m*B.z*1.6);hue=smoothstep(D.x-.03,D.x+.03,k);}
    else{vec2 q=vec2(p.x*A.x+p.y*A.y,p.y*A.x-p.x*A.y);float X=q.x/A.z+A.w,k=floor(X+.5),x=abs((X-k)*A.z-.07*sin(q.y*3.1-B.w)-.03*sin(C.x*2.+q.y*5.)),w=B.x*(1.+.35*sin(q.y*4.3-B.w*1.7+k)),v=(x-w)*B.y*4.,m=wide(v)+1e-5,f=floor(v),r=cover(abs(fract(v)-.5)*2.,C.y,m);
      ink=max(clamp(.5-v/m,0.,1.),v>0.&&x<w+C.z?r*step(f,2.5):0.);hue=clamp(.5+(B.z*w-x)*B.y*4./m,0.,1.);}
  }else `;
